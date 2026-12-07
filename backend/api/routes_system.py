"""System & health check routes."""

from fastapi import APIRouter
from backend.agent.orchestrator import gemini_client
from backend.config import GEMINI_MODEL
from backend.api.routes_notifications import _get_service
from backend.data_layer.blood_banks import SUPPORTED_LOCATIONS

router = APIRouter()


@router.get("/health")
def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "O-Negative API", "version": "1.0.0"}


@router.get("/api/system/status")
def system_status():
    """Return health and telemetry across all system layers."""
    from backend.memory.memory_db import get_memory_db
    
    memory_db = get_memory_db()
    notification_service = _get_service()
    
    return {
        "status": "ready",
        "llm_engine": f"{GEMINI_MODEL}" if gemini_client else "Deterministic Clinical Rules",
        "llm_active": gemini_client is not None,
        "rag_status": "Active (ChromaDB Vector Store)",
        "memory_backend": memory_db.backend if memory_db else "sqlite",
        "notification_mode": notification_service.mode.value,
        "notification_count": len(notification_service.get_audit_log()),
        # Real mode does not yet hand messages to a carrier; the UI must not imply delivery.
        "notification_delivery": "simulated" if notification_service.mode.value == "sandbox" else "not_connected",
        "supported_locations": SUPPORTED_LOCATIONS,
        # Donor records and reliability history are seeded test data in this prototype.
        "donor_data": "test_data",
    }

