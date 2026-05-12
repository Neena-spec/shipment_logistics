from __future__ import annotations

from datetime import datetime
from itertools import cycle

AGENTS = [
    "Shipment Monitoring Agent",
    "Risk Analysis Agent",
    "Retrieval Agent",
    "Recommendation Agent",
    "Analytics Agent",
    "Conversational Assistant Agent",
]

_seed_logs = [
    ("🚚", "Shipment Monitoring Agent", "Tracking shipment S-104 near Mumbai port corridor"),
    ("⚠️", "Risk Analysis Agent", "Severe weather and customs backlog increased delay probability"),
    ("🔍", "Retrieval Agent", "Retrieved similar monsoon disruption incident from historical logs"),
    ("🤖", "Recommendation Agent", "Generated alternate road-air transfer mitigation playbook"),
    ("📊", "Analytics Agent", "Updated network-level risk summary and KPI forecast"),
]
_log_cycle = cycle(_seed_logs)
_logs: list[dict] = []


def append_log(agent: str, message: str, icon: str = "🤖") -> dict:
    entry = {
        "timestamp": datetime.now().strftime("%H:%M:%S"),
        "agent": agent,
        "message": message,
        "icon": icon,
    }
    _logs.insert(0, entry)
    del _logs[40:]
    return entry


def get_logs() -> dict:
    if len(_logs) < 8:
        for _ in range(8 - len(_logs)):
            icon, agent, message = next(_log_cycle)
            append_log(agent, message, icon)
    else:
        icon, agent, message = next(_log_cycle)
        append_log(agent, message, icon)
    return {"active_agents": AGENTS, "logs": _logs[:18]}


def run_workflow(shipment: dict) -> list[dict]:
    append_log("Shipment Monitoring Agent", f"Checked live status for {shipment['id']}", "🚚")
    append_log("Risk Analysis Agent", f"Calculated risk score for {shipment['id']}", "⚠️")
    append_log("Recommendation Agent", f"Prepared mitigation options for {shipment['id']}", "🤖")
    return _logs[:3]
