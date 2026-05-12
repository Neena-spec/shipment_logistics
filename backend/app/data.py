import json
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
DATASET_DIR = ROOT / "datasets"


def load_json(name: str) -> list[dict[str, Any]]:
    path = DATASET_DIR / name
    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def load_shipments() -> list[dict[str, Any]]:
    return load_json("shipments.json")


def load_events() -> list[dict[str, Any]]:
    return load_json("events.json")


def load_incidents() -> list[dict[str, Any]]:
    return load_json("incidents.json")
