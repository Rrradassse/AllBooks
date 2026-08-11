"""Recherche de spots d'observation dans un rayon donné : parkings OpenStreetMap
(via Overpass API) croisés avec le dégagement d'horizon réel (PVGIS) en direction
du Soleil pendant l'éclipse.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field

import requests

from . import pvgis

OVERPASS_ENDPOINTS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]


@dataclass
class ParkingCandidate:
    lat: float
    lon: float
    distance_km: float
    name: str | None
    capacity: int | None
    tags: dict = field(default_factory=dict)


@dataclass
class SunSample:
    label: str
    az_deg: float
    alt_deg: float


@dataclass
class RankedSpot:
    candidate: ParkingCandidate
    margins_deg: dict[str, float]  # label -> (alt_soleil - alt_horizon), positif = visible
    visible_labels: list[str]
    min_margin_deg: float


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlmb = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dlmb / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def fetch_parking_candidates(lat: float, lon: float, radius_km: float, timeout: float = 30.0) -> list[ParkingCandidate]:
    radius_m = int(radius_km * 1000)
    query = f"""
    [out:json][timeout:25];
    (
      node["amenity"="parking"](around:{radius_m},{lat},{lon});
      way["amenity"="parking"](around:{radius_m},{lat},{lon});
    );
    out center tags;
    """

    last_error: Exception | None = None
    for url in OVERPASS_ENDPOINTS:
        try:
            resp = requests.post(url, data={"data": query}, timeout=timeout)
            resp.raise_for_status()
            data = resp.json()
            break
        except Exception as exc:  # noqa: BLE001
            last_error = exc
            data = None
            continue
    if data is None:
        raise RuntimeError(f"Impossible d'interroger Overpass API : {last_error}")

    candidates: list[ParkingCandidate] = []
    for el in data.get("elements", []):
        if el["type"] == "node":
            p_lat, p_lon = el["lat"], el["lon"]
        elif el["type"] == "way" and "center" in el:
            p_lat, p_lon = el["center"]["lat"], el["center"]["lon"]
        else:
            continue

        tags = el.get("tags", {})
        capacity = None
        if "capacity" in tags:
            try:
                capacity = int(tags["capacity"])
            except ValueError:
                capacity = None

        candidates.append(
            ParkingCandidate(
                lat=p_lat,
                lon=p_lon,
                distance_km=haversine_km(lat, lon, p_lat, p_lon),
                name=tags.get("name"),
                capacity=capacity,
                tags=tags,
            )
        )

    # exclut les parkings avec une capacité renseignée < 2 ; garde ceux non renseignés
    candidates = [c for c in candidates if c.capacity is None or c.capacity >= 2]
    candidates.sort(key=lambda c: c.distance_km)
    return candidates


def rank_spots_by_visibility(
    candidates: list[ParkingCandidate],
    sun_samples: list[SunSample],
    max_candidates: int = 30,
) -> list[RankedSpot]:
    """Pour chaque candidat, récupère son profil d'horizon PVGIS et évalue si le Soleil
    est dégagé aux instants clés de l'éclipse (premier contact, maximum, dernier contact).
    """
    ranked: list[RankedSpot] = []
    for cand in candidates[:max_candidates]:
        try:
            profile = pvgis.fetch_horizon(cand.lat, cand.lon)
        except Exception:
            continue

        margins: dict[str, float] = {}
        visible_labels: list[str] = []
        for sample in sun_samples:
            horizon_elev = pvgis.horizon_elevation_at(profile, sample.az_deg)
            margin = sample.alt_deg - horizon_elev
            margins[sample.label] = margin
            if margin > 0:
                visible_labels.append(sample.label)

        min_margin = min(margins.values()) if margins else float("-inf")
        ranked.append(
            RankedSpot(
                candidate=cand,
                margins_deg=margins,
                visible_labels=visible_labels,
                min_margin_deg=min_margin,
            )
        )

    ranked.sort(key=lambda r: (-len(r.visible_labels), -r.min_margin_deg, r.candidate.distance_km))
    return ranked
