from __future__ import annotations

import json

from app.config import get_settings
from app.services.openai_analysis import analyze_shipment, openai_ready
from app.services.risk import calculate_risk


SCENARIO_IMPACT = {
    "weather": 1.35,
    "traffic": 1.22,
    "customs": 1.28,
    "route": 1.3,
    "port": 1.25,
    "warehouse": 1.18,
}


def simulate(shipments: list[dict], scenario_type: str, severity: int, shipment_id: str | None, description: str) -> dict:
    if openai_ready():
        return _openai_simulate(shipments, scenario_type, severity, shipment_id, description)

    selected = [item for item in shipments if not shipment_id or item["id"] == shipment_id]
    key = scenario_type.lower()
    multiplier = SCENARIO_IMPACT.get(key, 1.16) + max(0, severity - 3) * 0.08
    impacted = []
    for shipment in selected[:8]:
        risk = calculate_risk(shipment)
        new_probability = min(98, round(risk["delay_probability"] * multiplier))
        impacted.append(
            {
                "shipment_id": shipment["id"],
                "current_delay_probability": risk["delay_probability"],
                "simulated_delay_probability": new_probability,
                "estimated_delay_hours": round(new_probability / 9 + severity * 1.8, 1),
                "recommended_action": shipment["recommended_action"],
            }
        )
    return {
        "scenario": scenario_type,
        "description": description or f"Simulated {scenario_type} disruption at severity {severity}.",
        "downstream_impact": impacted,
        "executive_summary": (
            f"{scenario_type.title()} disruption raises average delay exposure across "
            f"{len(impacted)} shipment(s). Prioritize rerouting, exception monitoring, and proactive customer updates."
        ),
    }


def _client():
    from openai import OpenAI

    settings = get_settings()
    return OpenAI(api_key=settings.openai_api_key)


def _openai_simulate(shipments: list[dict], scenario_type: str, severity: int, shipment_id: str | None, description: str) -> dict:
    settings = get_settings()
    selected = [item for item in shipments if not shipment_id or item["id"] == shipment_id][:8]
    analyzed = [{**item, **analyze_shipment(item)} for item in selected]
    completion = _client().chat.completions.create(
        model=settings.openai_model,
        messages=[
            {
                "role": "system",
                "content": (
                    "You are a logistics scenario simulation analyst. Use only supplied shipment telemetry and "
                    "analysis. Return JSON with scenario, description, downstream_impact, and executive_summary. "
                    "Each downstream_impact item must include shipment_id, current_delay_probability, "
                    "simulated_delay_probability, estimated_delay_hours, and recommended_action."
                ),
            },
            {
                "role": "user",
                "content": json.dumps(
                    {
                        "scenario_type": scenario_type,
                        "severity": severity,
                        "description": description,
                        "shipments": analyzed,
                    },
                    ensure_ascii=True,
                ),
            },
        ],
        response_format={"type": "json_object"},
        temperature=0.25,
    )
    return json.loads(completion.choices[0].message.content or "{}")
