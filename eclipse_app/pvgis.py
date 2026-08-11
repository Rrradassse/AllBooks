"""Récupération du profil d'horizon (relief) via l'API PVGIS de la Commission européenne.

Documentation : https://joint-research-centre.ec.europa.eu/photovoltaic-geographical-information-system-pvgis/getting-started-pvgis/api-non-interactive-service_en
Endpoint utilisé : printhorizon (profil d'horizon dû au relief local, indépendant du bâti).
"""

from __future__ import annotations

import requests

PVGIS_ENDPOINTS = [
    "https://re.jrc.ec.europa.eu/api/v5_3/printhorizon",
    "https://re.jrc.ec.europa.eu/api/printhorizon",
]


class PVGISError(RuntimeError):
    pass


def fetch_horizon(lat: float, lon: float, timeout: float = 20.0) -> list[tuple[float, float]]:
    """Retourne le profil d'horizon au point (lat, lon).

    Résultat : liste de tuples (azimut_deg, elevation_horizon_deg) triée par azimut,
    azimut mesuré depuis le nord, sens horaire (0=N, 90=E, 180=S, 270=O).
    """
    params = {"lat": lat, "lon": lon, "outputformat": "json"}
    last_error: Exception | None = None

    for url in PVGIS_ENDPOINTS:
        try:
            resp = requests.get(url, params=params, timeout=timeout)
            resp.raise_for_status()
            data = resp.json()
            profile = data["outputs"]["horizon_profile"]
            points = [(float(p["A"]), float(p["H_hor"])) for p in profile]
            points.sort(key=lambda p: p[0])
            if not points:
                raise PVGISError("Profil d'horizon vide renvoyé par PVGIS.")
            return points
        except Exception as exc:  # noqa: BLE001 - on essaie l'endpoint suivant
            last_error = exc
            continue

    raise PVGISError(
        f"Impossible de récupérer le profil d'horizon PVGIS pour ({lat}, {lon}): {last_error}"
    )


def horizon_elevation_at(profile: list[tuple[float, float]], azimuth_deg: float) -> float:
    """Interpole linéairement l'élévation du relief à un azimut donné (0-360, circulaire)."""
    az = azimuth_deg % 360.0
    azimuths = [p[0] for p in profile]
    n = len(profile)

    # trouve l'intervalle encadrant az (le profil boucle sur 360°)
    for i in range(n):
        a0, e0 = profile[i]
        a1, e1 = profile[(i + 1) % n]
        upper = a1 if a1 > a0 else a1 + 360.0
        target = az if az >= a0 else az + 360.0
        if a0 <= target <= upper:
            span = upper - a0
            if span == 0:
                return e0
            t = (target - a0) / span
            return e0 + t * (e1 - e0)

    return profile[0][1]
