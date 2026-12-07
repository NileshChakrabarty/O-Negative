#!/usr/bin/env python3
"""
Blood Bank Data Layer

Fetches blood bank data from data.gov.in and enriches with
Google Maps Distance Matrix for real distance calculations.
Falls back to a curated local directory when APIs are unavailable.
"""

import requests

from backend.config import (
    DATA_GOV_IN_API_KEY,
    DATA_GOV_API_BASE,
    BLOOD_BANK_DATASET_ID,
    GOOGLE_MAPS_API_KEY,
    GOOGLE_DISTANCE_API_BASE,
)

import copy
import time
import math

KNOWN_COORDINATES = {
    "sonipat": (28.9931, 77.0151),
    "panipat": (29.3909, 76.9635),
    "delhi": (28.6139, 77.2090),
    "new delhi": (28.6139, 77.2090),
    "gurgaon": (28.4595, 77.0266),
    "gurugram": (28.4595, 77.0266),
    "noida": (28.5355, 77.3910),
    "faridabad": (28.4089, 77.3178),
    "haryana": (28.9931, 77.0151),
}


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate the great-circle distance between two points in kilometers."""
    R = 6371.0  # Earth radius in kilometers
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat / 2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(R * c, 1)


# ============================================================================
# Built-in fallback directory (hand-curated; used when data.gov.in is unavailable)
# ============================================================================

DEFAULT_BANKS = [
    {
        "bank_id": "bank_001",
        "bank_name": "Apollo Blood Bank - Sonipat",
        "address": "Near Civil Hospital, Sonipat, Haryana 131001",
        "geo": {"lat": 29.0145, "lng": 77.0144},
        "contact": "0130-2241000",
        "distance_km": 2.3
    },
    {
        "bank_id": "bank_002",
        "bank_name": "Red Cross Blood Bank - Sonipat",
        "address": "Sangat Vihar, Sonipat, Haryana 131001",
        "geo": {"lat": 29.0100, "lng": 77.0200},
        "contact": "0130-2456789",
        "distance_km": 4.5
    },
    {
        "bank_id": "bank_003",
        "bank_name": "Fortis Blood Bank - Panipat",
        "address": "Fortis Hospital, Panipat, Haryana 132103",
        "geo": {"lat": 29.3881, "lng": 76.9670},
        "contact": "0180-4040404",
        "distance_km": 21.0
    },
    {
        "bank_id": "bank_004",
        "bank_name": "Civil Hospital Blood Bank - Panipat",
        "address": "GT Road, Panipat, Haryana 132103",
        "geo": {"lat": 29.3950, "lng": 76.9720},
        "contact": "0180-2640100",
        "distance_km": 22.5
    },
    {
        "bank_id": "bank_005",
        "bank_name": "AIIMS Blood Bank - New Delhi",
        "address": "Ansari Nagar, New Delhi 110029",
        "geo": {"lat": 28.5672, "lng": 77.2100},
        "contact": "011-26588500",
        "distance_km": 45.0
    },
    {
        "bank_id": "bank_006",
        "bank_name": "Indian Red Cross Society - Delhi",
        "address": "1 Red Cross Road, New Delhi 110001",
        "geo": {"lat": 28.6219, "lng": 77.2089},
        "contact": "011-23716441",
        "distance_km": 42.0
    }
]




# Where each bank record came from. Shown to users so they know how far to trust it.
SOURCE_DATA_GOV = "data.gov.in"
SOURCE_BUILT_IN = "built_in_directory"

# How a distance was worked out.
DISTANCE_DRIVING = "driving"            # Google Maps Distance Matrix
DISTANCE_STRAIGHT_LINE = "straight_line"  # haversine from known city centre

# Cities we can locate without an external geocoder. Exposed to the frontend so the
# city picker only offers places where distances are real, never invented.
SUPPORTED_LOCATIONS = ["Sonipat", "Panipat", "New Delhi", "Gurugram", "Noida", "Faridabad"]

_CACHE_TTL_SECONDS = 300
_cache: dict = {}

# After data.gov.in fails, skip it for a minute so every request does not wait on a timeout.
_DATA_GOV_COOLDOWN_SECONDS = 60
_data_gov_failed_at = 0.0


def resolve_location(location: str):
    """Return (lat, lng) for a known city name, or None."""
    norm = (location or "").lower().strip()
    if not norm:
        return None
    if norm in KNOWN_COORDINATES:
        return KNOWN_COORDINATES[norm]
    for key, coord in KNOWN_COORDINATES.items():
        if key in norm or norm in key:
            return coord
    return None


def is_supported_location(location: str) -> bool:
    return resolve_location(location) is not None


def _built_in_banks() -> list:
    banks = copy.deepcopy(DEFAULT_BANKS)
    for b in banks:
        b["source"] = SOURCE_BUILT_IN
    return banks


# ============================================================================
# data.gov.in Integration
# ============================================================================

def get_nearby_banks_from_data_gov(location: str, radius_km: float = 10) -> list:
    """
    Fetch blood banks from data.gov.in, falling back to the built-in directory.

    Every returned bank carries a ``source`` field so the UI can say where it came from.
    """
    global _data_gov_failed_at
    if not DATA_GOV_IN_API_KEY:
        return _built_in_banks()
    if time.time() - _data_gov_failed_at < _DATA_GOV_COOLDOWN_SECONDS:
        return _built_in_banks()

    try:
        params = {
            "api-key": DATA_GOV_IN_API_KEY,
            "format": "json",
            "limit": 100,
            "filters[location]": location
        }
        url = f"{DATA_GOV_API_BASE}/{BLOOD_BANK_DATASET_ID}"
        response = requests.get(url, params=params, timeout=5.0)
        response.raise_for_status()
        records = response.json().get("records", [])
        if not records:
            return _built_in_banks()

        banks = []
        for record in records:
            try:
                lat = float(record.get("latitude") or 0)
                lng = float(record.get("longitude") or 0)
            except (TypeError, ValueError):
                lat, lng = 0.0, 0.0
            banks.append({
                "bank_id": str(record.get("id", record.get("bank_id", ""))),
                "bank_name": record.get("name", record.get("bank_name", "")),
                "address": record.get("address", ""),
                "geo": {"lat": lat, "lng": lng},
                "contact": record.get("phone", record.get("contact", "")),
                "distance_km": None,
                "source": SOURCE_DATA_GOV,
            })
        return banks

    except Exception as e:
        print(f"⚠️ data.gov.in API unavailable ({e}), using built-in bank directory")
        _data_gov_failed_at = time.time()
        return _built_in_banks()


# ============================================================================
# Distance enrichment: Google Maps, then straight-line fallback. Never invented.
# ============================================================================

def calculate_distances(banks: list, origin_location: str) -> list:
    """
    Set ``distance_km`` and ``distance_method`` on each bank and sort nearest first.

    Order of preference: Google Maps driving distance, then straight-line distance from a
    known city centre. If neither is possible the distance is left as ``None``; it is never
    guessed. Banks without a distance sort last.
    """
    if not banks:
        return []

    banks = copy.deepcopy(banks)
    for b in banks:
        b["distance_km"] = None
        b["distance_method"] = None

    has_geo = [b for b in banks if b.get("geo") and b["geo"].get("lat") and b["geo"].get("lng")]

    if GOOGLE_MAPS_API_KEY and has_geo and is_supported_location(origin_location):
        try:
            params = {
                "origins": f"{origin_location}, India",
                "destinations": "|".join(f"{b['geo']['lat']},{b['geo']['lng']}" for b in has_geo),
                "key": GOOGLE_MAPS_API_KEY,
                "units": "metric",
            }
            response = requests.get(GOOGLE_DISTANCE_API_BASE, params=params, timeout=5)
            response.raise_for_status()
            data = response.json()
            if data.get("status") == "OK" and data.get("rows"):
                elements = data["rows"][0].get("elements", [])
                for bank, el in zip(has_geo, elements):
                    if el.get("status") == "OK":
                        bank["distance_km"] = round(el["distance"]["value"] / 1000.0, 1)
                        bank["distance_method"] = DISTANCE_DRIVING
            elif data.get("status") == "REQUEST_DENIED":
                print("⚠️ Google Maps API: REQUEST_DENIED — using straight-line distances")
        except Exception as e:
            print(f"⚠️ Google Maps distance error: {e} — using straight-line distances")

    origin = resolve_location(origin_location)
    if origin:
        o_lat, o_lng = origin
        for bank in has_geo:
            if bank["distance_km"] is None:
                bank["distance_km"] = haversine_km(o_lat, o_lng, bank["geo"]["lat"], bank["geo"]["lng"])
                bank["distance_method"] = DISTANCE_STRAIGHT_LINE

    banks.sort(key=lambda b: (b["distance_km"] is None, b["distance_km"] or 0.0))
    return banks


# ============================================================================
# Public API
# ============================================================================

def list_nearby_banks(location: str, radius_km: float = 25) -> dict:
    """
    Get blood banks within ``radius_km`` of a supported city.

    Returns:
        {
            "location": str,
            "radius_km": float,
            "supported": bool,       # False when we cannot locate the city
            "source": str,           # "data.gov.in" or "built_in_directory"
            "count": int,
            "banks": list,           # each with distance_km, distance_method, source
        }

    For an unsupported city the list is empty rather than filled with far-away banks.
    If nothing is inside the radius, the three nearest banks are returned and each is
    still labelled with its true distance, so the UI can say they are further away.
    """
    key = (location.lower().strip(), float(radius_km))
    cached = _cache.get(key)
    if cached and time.time() - cached[0] < _CACHE_TTL_SECONDS:
        result = copy.deepcopy(cached[1])
        result["location"] = location  # echo the caller's spelling, not the first caller's
        return result

    supported = is_supported_location(location)
    if not supported:
        result = {
            "location": location,
            "radius_km": radius_km,
            "supported": False,
            "source": None,
            "count": 0,
            "banks": [],
        }
        return result

    banks = get_nearby_banks_from_data_gov(location, radius_km)
    banks = calculate_distances(banks, location)
    in_range = [b for b in banks if b["distance_km"] is not None and b["distance_km"] <= radius_km]
    if not in_range:
        in_range = [b for b in banks if b["distance_km"] is not None][:3]

    result = {
        "location": location,
        "radius_km": radius_km,
        "supported": True,
        "source": in_range[0]["source"] if in_range else None,
        "count": len(in_range),
        "banks": in_range,
    }
    _cache[key] = (time.time(), copy.deepcopy(result))
    return result


def clear_cache() -> None:
    global _data_gov_failed_at
    _cache.clear()
    _data_gov_failed_at = 0.0
