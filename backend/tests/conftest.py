"""Shared pytest setup.

Tests run offline and deterministically: no Gemini, data.gov.in, Google Maps or
Supabase calls. Environment is set before ``backend.config`` is imported (load_dotenv
does not override variables that already exist).
"""

import os
import sys

os.environ["USE_SQLITE"] = "true"
os.environ["GEMINI_API_KEY"] = ""
os.environ["DATA_GOV_IN_API_KEY"] = ""
os.environ["GOOGLE_MAPS_API_KEY"] = ""
os.environ["NOTIFICATION_MODE"] = "sandbox"

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

import pytest  # noqa: E402


@pytest.fixture
def donor_db(tmp_path, monkeypatch):
    """A freshly seeded donor database in a temp dir, so tests never touch data/."""
    path = str(tmp_path / "donors.db")
    import backend.data_layer.seed_data as seed_data
    import backend.data_layer.donor_registry as donor_registry
    import backend.api.routes_donors as routes_donors

    monkeypatch.setattr(seed_data, "DONOR_DB_PATH", path)
    monkeypatch.setattr(donor_registry, "DONOR_DB_PATH", path)
    monkeypatch.setattr(routes_donors, "DONOR_DB_PATH", path)
    seed_data.seed_donor_availability()
    return path


@pytest.fixture
def client(donor_db):
    from fastapi.testclient import TestClient
    from backend.main import app
    from backend.data_layer.blood_banks import clear_cache

    clear_cache()
    with TestClient(app) as c:
        yield c
