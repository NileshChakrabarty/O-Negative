"""Donor routes — roster, toggle availability, reliability enrichment."""

import sqlite3
from typing import Optional, Dict, Any
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from backend.config import DONOR_DB_PATH
from backend.memory.memory_db import get_memory_db

router = APIRouter()


class DonorToggleRequest(BaseModel):
    donor_id: str
    status: Optional[str] = None  # 'available' or 'unavailable'


@router.get("/api/donors")
def get_donors(blood_group: Optional[str] = None, location: str = "Sonipat"):
    """Get active donor roster with historical reliability scores."""
    try:
        conn = sqlite3.connect(DONOR_DB_PATH)
        conn.row_factory = sqlite3.Row
        cur = conn.cursor()
        
        norm_bg = blood_group.strip().upper() if blood_group and blood_group.strip().upper() != "ALL" else None
        
        if norm_bg:
            cur.execute("""
                SELECT donor_id, blood_group, approx_location, availability_status, last_status_update
                FROM donor_availability
                WHERE LOWER(approx_location) = LOWER(?) AND blood_group = ?
                ORDER BY availability_status ASC, last_status_update DESC
            """, (location, norm_bg))
        else:
            cur.execute("""
                SELECT donor_id, blood_group, approx_location, availability_status, last_status_update
                FROM donor_availability
                WHERE LOWER(approx_location) = LOWER(?)
                ORDER BY availability_status ASC, last_status_update DESC
            """, (location,))
            
        rows = [dict(r) for r in cur.fetchall()]
        conn.close()
        
        # Enrich with memory reliability
        memory_db = get_memory_db()
        if memory_db:
            for d in rows:
                rel = memory_db.get_donor_reliability(d["donor_id"])
                d["reliability_rate"] = rel["reliability_rate"]
                d["response_count"] = rel["response_count"]
                d["avg_response_time"] = rel["avg_response_time_minutes"]
                
        return {"count": len(rows), "donors": rows}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Donor query error: {str(e)}")


SETTABLE_STATUSES = {"available", "unavailable"}


@router.post("/api/donors/toggle")
def toggle_donor_status(req: DonorToggleRequest):
    """Set (or toggle) a donor's availability. Donors may only choose available/unavailable;
    'recently_donated' is set by the system, not by a toggle."""
    if req.status is not None and req.status not in SETTABLE_STATUSES:
        raise HTTPException(status_code=422, detail="status must be 'available' or 'unavailable'")
    try:
        conn = sqlite3.connect(DONOR_DB_PATH)
        cur = conn.cursor()
        cur.execute("SELECT availability_status FROM donor_availability WHERE donor_id = ?", (req.donor_id,))
        row = cur.fetchone()
        if row is None:
            conn.close()
            raise HTTPException(status_code=404, detail="Donor not found")

        if req.status:
            new_status = req.status
        else:
            new_status = "unavailable" if row[0] == "available" else "available"

        cur.execute("""
            UPDATE donor_availability 
            SET availability_status = ?, last_status_update = CURRENT_TIMESTAMP
            WHERE donor_id = ?
        """, (new_status, req.donor_id))
        conn.commit()
        conn.close()
        
        return {"donor_id": req.donor_id, "new_status": new_status, "success": True}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to toggle donor: {str(e)}")
