"""Query route — runs the AI agent pipeline."""

from typing import List, Dict, Any, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from backend.agent.orchestrator import run_agent

router = APIRouter()


class BloodRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=2000)
    location: str = "Sonipat"
    blood_group: Optional[str] = "O-"
    user_type: str = "patient"
    user_phone_last_4: Optional[str] = None


class AgentResponse(BaseModel):
    recommendation: str
    confidence: float
    reasoning_trail: List[Dict[str, Any]]
    parsed_request: Dict[str, Any]
    eligible_donors: Optional[List[Dict[str, Any]]] = []
    eligible_banks: Optional[List[Dict[str, Any]]] = []
    # Guideline rules retrieved by RAG, so the UI can show what the answer is based on.
    sources: List[Dict[str, Any]] = []
    # "gemini" when the model wrote the answer, "rules" for the deterministic fallback.
    engine: str = "rules"


@router.post("/api/query", response_model=AgentResponse)
def query_agent(request: BloodRequest):
    """Run blood coordination agent through 5-step clinical reasoning.

    Declared sync so FastAPI runs it in a worker thread: a slow model call must not
    block the health, bank and donor endpoints the UI shows in the meantime.
    The form's location and blood group are used when the text doesn't name them.
    """
    if not request.query.strip():
        raise HTTPException(status_code=422, detail="Please describe what you need.")
    blood_group = request.blood_group.strip().upper() if request.blood_group else None
    if blood_group in ("", "ALL", "UNKNOWN"):
        blood_group = None
    try:
        result = run_agent(request.query, default_location=request.location, default_blood_group=blood_group)
        return AgentResponse(
            recommendation=result["recommendation"],
            confidence=result["confidence"],
            reasoning_trail=result["reasoning_trail"],
            parsed_request=result["parsed_request"],
            eligible_donors=result.get("eligible_donors", []),
            eligible_banks=result.get("eligible_banks", []),
            sources=result.get("sources", []),
            engine=result.get("engine", "rules"),
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Agent error: {str(e)}")
