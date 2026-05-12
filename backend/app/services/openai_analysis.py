from __future__ import annotations

import json
from functools import lru_cache

from pydantic import BaseModel, Field

from app.config import get_settings
from app.services.risk import calculate_risk, predict_delay


class FactorBreakdown(BaseModel):
    factor: str
    score: int = Field(ge=0, le=100)
    importance: int = Field(ge=0, le=100)


class RiskAnalysis(BaseModel):
    shipment_id: str
    risk_score: int = Field(ge=0, le=100)
    risk_level: str
    delay_probability: int = Field(ge=0, le=100)
    confidence: float = Field(ge=0, le=1)
    factor_breakdown: list[FactorBreakdown]
    reasoning: str


class DelayPrediction(BaseModel):
    shipment_id: str
    delay_probability: int = Field(ge=0, le=100)
    estimated_delay_hours: float = Field(ge=0)
    weather_impact_score: int = Field(ge=0, le=100)
    congestion_probability: int = Field(ge=0, le=100)
    route_efficiency_score: int = Field(ge=0, le=100)
    confidence: float = Field(ge=0, le=1)


class ShipmentAnalysis(BaseModel):
    risk: RiskAnalysis
    prediction: DelayPrediction
    recommended_action: str


def openai_ready() -> bool:
    settings = get_settings()
    return bool(settings.enable_openai and settings.openai_api_key)


def _client():
    from openai import OpenAI

    settings = get_settings()
    return OpenAI(api_key=settings.openai_api_key)


def _fallback_analysis(shipment: dict) -> dict:
    return {
        "risk": calculate_risk(shipment),
        "prediction": predict_delay(shipment),
        "recommended_action": shipment["recommended_action"],
    }


def analyze_shipment(shipment: dict) -> dict:
    if not openai_ready():
        return _fallback_analysis(shipment)

    cache_key = json.dumps(shipment, sort_keys=True)
    return _analyze_shipment_cached(cache_key)


@lru_cache(maxsize=128)
def _analyze_shipment_cached(cache_key: str) -> dict:
    shipment = json.loads(cache_key)
    baseline = _fallback_analysis(shipment)
    settings = get_settings()
    completion = _client().chat.completions.parse(
        model=settings.openai_model,
        messages=[
            {
                "role": "system",
                "content": (
                    "You are an AI logistics risk analyst. Produce shipment delay-risk analysis as JSON matching "
                    "the provided schema. Use only the supplied shipment telemetry and baseline calculations; do "
                    "not claim access to live weather, traffic, customs, GPS, or carrier systems. Keep factor names "
                    "unchanged, make scores practical for logistics operations, and write concise operational reasoning."
                ),
            },
            {
                "role": "user",
                "content": json.dumps(
                    {
                        "shipment": shipment,
                        "baseline": baseline,
                        "instructions": (
                            "Refine the risk assessment, delay prediction, and recommended_action for dashboard display. "
                            "Return analysis for this shipment only."
                        ),
                    },
                    ensure_ascii=True,
                ),
            },
        ],
        response_format=ShipmentAnalysis,
        temperature=0.2,
    )
    parsed = completion.choices[0].message.parsed
    if parsed is None:
        raise ValueError("OpenAI returned no parsed shipment analysis")
    return parsed.model_dump()


def enrich_shipment(shipment: dict) -> dict:
    analysis = analyze_shipment(shipment)
    return {
        **shipment,
        "recommended_action": analysis["recommended_action"],
        "risk": analysis["risk"],
        "prediction": analysis["prediction"],
        "analysis_source": "openai" if openai_ready() else "local",
    }


def analyze_shipments(shipments: list[dict]) -> list[dict]:
    return [enrich_shipment(shipment) for shipment in shipments]
