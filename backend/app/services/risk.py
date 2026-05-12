from __future__ import annotations

from statistics import mean

WEIGHTS = {
    "weather": 0.24,
    "traffic": 0.18,
    "customs": 0.18,
    "route": 0.16,
    "carrier": 0.12,
    "history": 0.12,
}


def calculate_risk(shipment: dict) -> dict:
    factors = shipment["risk_factors"]
    weighted = sum(factors[key] * weight for key, weight in WEIGHTS.items())
    delay_probability = min(96, max(4, round(weighted * 100)))
    confidence = min(0.94, 0.62 + abs(delay_probability - 50) / 150)
    level = "Critical" if delay_probability >= 78 else "High" if delay_probability >= 60 else "Medium" if delay_probability >= 35 else "Low"
    reasons = sorted(factors.items(), key=lambda item: item[1], reverse=True)[:3]

    return {
        "shipment_id": shipment["id"],
        "risk_score": delay_probability,
        "risk_level": level,
        "delay_probability": delay_probability,
        "confidence": round(confidence, 2),
        "factor_breakdown": [
            {
                "factor": name,
                "score": round(score * 100),
                "importance": round(WEIGHTS[name] * 100),
            }
            for name, score in factors.items()
        ],
        "reasoning": (
            f"Shipment {shipment['id']} has a {delay_probability}% delay probability. "
            f"The main drivers are {reasons[0][0]}, {reasons[1][0]}, and {reasons[2][0]}."
        ),
    }


def predict_delay(shipment: dict) -> dict:
    risk = calculate_risk(shipment)
    base_delay = shipment.get("historical_delay_hours", 2)
    factor_avg = mean(shipment["risk_factors"].values())
    impact_hours = round(base_delay + factor_avg * 14 + risk["delay_probability"] / 14, 1)
    return {
        "shipment_id": shipment["id"],
        "delay_probability": risk["delay_probability"],
        "estimated_delay_hours": impact_hours,
        "weather_impact_score": round(shipment["risk_factors"]["weather"] * 100),
        "congestion_probability": round(shipment["risk_factors"]["traffic"] * 100),
        "route_efficiency_score": max(12, 100 - round(shipment["risk_factors"]["route"] * 100)),
        "confidence": risk["confidence"],
    }


def detect_anomalies(shipments: list[dict]) -> list[dict]:
    anomalies = []
    for shipment in shipments:
        risk = calculate_risk(shipment)
        location_deviation = shipment.get("location_deviation_km", 0)
        missing_checkpoints = shipment.get("missing_checkpoints", 0)
        if risk["risk_score"] > 72 or location_deviation > 35 or missing_checkpoints > 1:
            anomalies.append(
                {
                    "shipment_id": shipment["id"],
                    "type": "Operational anomaly",
                    "severity": "High" if risk["risk_score"] > 72 else "Medium",
                    "explanation": (
                        f"Detected elevated risk ({risk['risk_score']}%), "
                        f"{location_deviation} km route deviation, and {missing_checkpoints} missing checkpoints."
                    ),
                }
            )
    return anomalies
