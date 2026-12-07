"""API contract tests for the behaviours the frontend relies on."""

from backend.data_layer.blood_banks import list_nearby_banks, clear_cache


def test_status_exposes_mode_and_supported_locations(client):
    r = client.get("/api/system/status")
    assert r.status_code == 200
    body = r.json()
    assert body["notification_mode"] == "sandbox"
    assert body["notification_delivery"] == "simulated"
    assert "Sonipat" in body["supported_locations"]
    assert body["donor_data"] == "test_data"


def test_banks_are_labelled_with_source_and_distance_method(client):
    r = client.get("/api/banks", params={"location": "Sonipat"})
    body = r.json()
    assert body["supported"] is True
    assert body["count"] > 0
    for bank in body["banks"]:
        assert bank["source"] in ("data.gov.in", "built_in_directory")
        assert bank["distance_method"] in ("driving", "straight_line")
        assert bank["distance_km"] is not None
    distances = [b["distance_km"] for b in body["banks"]]
    assert distances == sorted(distances)


def test_unknown_city_never_gets_invented_distances():
    clear_cache()
    result = list_nearby_banks("Chennai")
    assert result["supported"] is False
    assert result["banks"] == []


def test_donor_statuses_are_lowercase_and_include_reliability(client):
    r = client.get("/api/donors", params={"location": "sonipat", "blood_group": "o-"})
    donors = r.json()["donors"]
    assert donors, "seeded O- donors in Sonipat expected"
    for d in donors:
        assert d["blood_group"] == "O-"
        assert d["availability_status"] in ("available", "recently_donated", "unavailable")
        assert 0 <= d["reliability_rate"] <= 1


def test_toggle_sets_explicit_status(client):
    r = client.post("/api/donors/toggle", json={"donor_id": "donor_sonipat_003", "status": "unavailable"})
    assert r.status_code == 200
    assert r.json()["new_status"] == "unavailable"
    donors = client.get("/api/donors", params={"location": "Sonipat", "blood_group": "O+"}).json()["donors"]
    assert {d["donor_id"]: d["availability_status"] for d in donors}["donor_sonipat_003"] == "unavailable"


def test_toggle_rejects_unknown_donor_and_bad_status(client):
    assert client.post("/api/donors/toggle", json={"donor_id": "nobody", "status": "available"}).status_code == 404
    assert client.post("/api/donors/toggle", json={"donor_id": "donor_sonipat_001", "status": "recently_donated"}).status_code == 422


def test_dispatch_is_simulated_and_masked(client):
    r = client.post("/api/notify", json={
        "recipient_type": "donor", "recipient_id": "donor_sonipat_001",
        "recipient_name": "Donor 001", "blood_group": "O-", "location": "Sonipat",
        "bank_info": {"name": "Red Cross Blood Bank - Sonipat", "contact": "0130-2456789"},
    })
    assert r.status_code == 200
    entry = r.json()["audit_entry"]
    assert entry["status"] == "sent_sandbox"
    assert entry["mode"] == "sandbox"
    assert entry["phone_display"].startswith("***-***-")
    assert len(entry["phone_hash"]) == 64


def test_dispatch_validates_input(client):
    bad_type = {"recipient_type": "everyone", "recipient_id": "x", "recipient_name": "x"}
    assert client.post("/api/notify", json=bad_type).status_code == 422
    bad_phone = {"recipient_type": "donor", "recipient_id": "x", "recipient_name": "x", "phone_last_4": "98765"}
    assert client.post("/api/notify", json=bad_phone).status_code == 422


def test_bank_alert_does_not_claim_donors_were_notified(client):
    r = client.post("/api/notify", json={
        "recipient_type": "bank", "recipient_id": "bank_002", "recipient_name": "Red Cross Blood Bank - Sonipat",
        "blood_group": "O-", "location": "Sonipat", "bank_info": {"contact": "0130-2456789"},
    })
    assert "notified" not in r.json()["audit_entry"]["message_preview"].lower()


def test_query_uses_form_defaults_and_returns_sources(client):
    r = client.post("/api/query", json={
        "query": "Need blood urgently for surgery", "location": "Panipat", "blood_group": "A+",
    })
    assert r.status_code == 200
    body = r.json()
    assert body["parsed_request"]["location"] == "Panipat"
    assert body["parsed_request"]["blood_group"] == "A+"
    assert body["engine"] == "rules"  # Gemini disabled in tests
    assert isinstance(body["sources"], list) and body["sources"]
    assert {"rule_id", "text", "source"} <= set(body["sources"][0])


def test_query_text_overrides_form_defaults(client):
    body = client.post("/api/query", json={
        "query": "I need O- blood in Sonipat", "location": "Panipat", "blood_group": "A+",
    }).json()
    assert body["parsed_request"]["location"] == "Sonipat"
    assert body["parsed_request"]["blood_group"] == "O-"


def test_query_rejects_empty_text(client):
    assert client.post("/api/query", json={"query": "   "}).status_code == 422


def test_reliability_is_consistent_under_concurrent_requests(client):
    """Handlers run in a thread pool; the shared memory DB must not return defaults under load."""
    from concurrent.futures import ThreadPoolExecutor

    def fetch(_):
        donors = client.get("/api/donors", params={"location": "Sonipat"}).json()["donors"]
        return {d["donor_id"]: d["response_count"] for d in donors}

    with ThreadPoolExecutor(max_workers=8) as pool:
        results = list(pool.map(fetch, range(24)))
    counts = {r["donor_sonipat_001"] for r in results}
    assert len(counts) == 1 and counts.pop() > 0


def test_cached_banks_echo_the_callers_location_spelling():
    clear_cache()
    list_nearby_banks("sonipat")
    assert list_nearby_banks("Sonipat")["location"] == "Sonipat"
