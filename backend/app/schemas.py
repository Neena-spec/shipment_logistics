from pydantic import BaseModel


class ChatRequest(BaseModel):
    message: str
    shipment_id: str | None = None
    history: list[dict[str, str]] = []


class RiskRequest(BaseModel):
    shipment_id: str


class DelayRequest(BaseModel):
    shipment_id: str


class RecommendationRequest(BaseModel):
    shipment_id: str
    disruption: str | None = None


class SimulationRequest(BaseModel):
    scenario_type: str
    severity: int = 3
    shipment_id: str | None = None
    description: str = ""


class StatusUpdate(BaseModel):
    status: str
