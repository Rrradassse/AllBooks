"""Positions Soleil/Lune et géométrie de l'éclipse via éphémérides réelles (pyephem).

Aucune dépendance à un site tiers d'éclipse : on calcule directement la position
apparente (topocentrique) du Soleil et de la Lune pour dériver le taux
d'obscuration (fraction de la surface du disque solaire couverte par la Lune)
à n'importe quelle date/heure/coordonnées.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from datetime import datetime, timedelta

import ephem


@dataclass
class SkyState:
    dt_utc: datetime
    sun_az_deg: float
    sun_alt_deg: float
    obscuration: float  # 0.0 à 1.0


def make_observer(lat: float, lon: float, elevation_m: float = 0.0) -> ephem.Observer:
    obs = ephem.Observer()
    obs.lat = str(lat)
    obs.lon = str(lon)
    obs.elevation = elevation_m
    obs.pressure = 0  # pas de correction de réfraction : cohérent avec le calcul du profil PVGIS
    return obs


def _disk_overlap_fraction(sep_deg: float, r_sun_deg: float, r_moon_deg: float) -> float:
    """Fraction de l'aire du disque solaire couverte par le disque lunaire."""
    d, r1, r2 = sep_deg, r_sun_deg, r_moon_deg
    if d >= r1 + r2:
        return 0.0
    if d <= abs(r1 - r2):
        return 1.0 if r2 >= r1 else (r2 / r1) ** 2

    r1_2, r2_2 = r1 * r1, r2 * r2
    d1 = (d * d - r2_2 + r1_2) / (2 * d)
    d2 = d - d1
    area1 = r1_2 * math.acos(max(-1.0, min(1.0, d1 / r1))) - d1 * math.sqrt(max(0.0, r1_2 - d1 * d1))
    area2 = r2_2 * math.acos(max(-1.0, min(1.0, d2 / r2))) - d2 * math.sqrt(max(0.0, r2_2 - d2 * d2))
    return (area1 + area2) / (math.pi * r1_2)


def sky_state(obs: ephem.Observer, dt_utc: datetime) -> SkyState:
    obs.date = dt_utc
    sun = ephem.Sun(obs)
    moon = ephem.Moon(obs)
    sun.compute(obs)
    moon.compute(obs)

    sep_deg = math.degrees(ephem.separation((sun.az, sun.alt), (moon.az, moon.alt)))
    frac = _disk_overlap_fraction(sep_deg, math.degrees(sun.radius), math.degrees(moon.radius))

    return SkyState(
        dt_utc=dt_utc,
        sun_az_deg=math.degrees(sun.az),
        sun_alt_deg=math.degrees(sun.alt),
        obscuration=frac,
    )


def day_sun_path(
    lat: float,
    lon: float,
    date_utc: datetime,
    elevation_m: float = 0.0,
    step_minutes: float = 2.0,
) -> list[SkyState]:
    """Trajectoire du Soleil sur toute la journée (00:00-23:59 UTC du jour donné)."""
    obs = make_observer(lat, lon, elevation_m)
    start = datetime(date_utc.year, date_utc.month, date_utc.day)
    n_steps = int(24 * 60 / step_minutes)
    return [sky_state(obs, start + timedelta(minutes=i * step_minutes)) for i in range(n_steps + 1)]


@dataclass
class EclipseWindow:
    first_contact_utc: datetime | None
    max_utc: datetime | None
    last_contact_utc: datetime | None
    max_obscuration: float
    max_sun_alt_deg: float
    max_sun_az_deg: float


def find_eclipse_window(
    lat: float,
    lon: float,
    date_utc: datetime,
    elevation_m: float = 0.0,
    coarse_step_s: int = 30,
    refine_step_s: float = 1.0,
) -> EclipseWindow:
    """Balaie la journée pour trouver C1 (premier contact), le maximum et C4 (dernier contact)."""
    obs = make_observer(lat, lon, elevation_m)
    start = datetime(date_utc.year, date_utc.month, date_utc.day)
    n_steps = int(24 * 3600 / coarse_step_s)

    states = [sky_state(obs, start + timedelta(seconds=i * coarse_step_s)) for i in range(n_steps + 1)]
    max_state = max(states, key=lambda s: s.obscuration)

    if max_state.obscuration <= 0.0:
        return EclipseWindow(None, None, None, 0.0, max_state.sun_alt_deg, max_state.sun_az_deg)

    def refine_transition(lo: datetime, hi: datetime, rising: bool) -> datetime:
        """Recherche binaire du point où obscuration passe de 0 à >0 (rising) ou l'inverse."""
        while (hi - lo).total_seconds() > refine_step_s:
            mid = lo + (hi - lo) / 2
            frac = sky_state(obs, mid).obscuration
            positive = frac > 0.0
            if positive == rising:
                hi = mid
            else:
                lo = mid
        return hi if rising else lo

    max_idx = states.index(max_state)

    first_contact = None
    for i in range(max_idx, 0, -1):
        if states[i - 1].obscuration <= 0.0 < states[i].obscuration:
            first_contact = refine_transition(states[i - 1].dt_utc, states[i].dt_utc, rising=True)
            break

    last_contact = None
    for i in range(max_idx, len(states) - 1):
        if states[i].obscuration > 0.0 >= states[i + 1].obscuration:
            last_contact = refine_transition(states[i].dt_utc, states[i + 1].dt_utc, rising=False)
            break

    # affine l'instant du maximum avec un pas plus fin autour du pic grossier
    window_lo = max_state.dt_utc - timedelta(seconds=coarse_step_s)
    window_hi = max_state.dt_utc + timedelta(seconds=coarse_step_s)
    fine_states = []
    t = window_lo
    while t <= window_hi:
        fine_states.append(sky_state(obs, t))
        t += timedelta(seconds=refine_step_s * 5)
    best = max(fine_states, key=lambda s: s.obscuration) if fine_states else max_state

    return EclipseWindow(
        first_contact_utc=first_contact,
        max_utc=best.dt_utc,
        last_contact_utc=last_contact,
        max_obscuration=best.obscuration,
        max_sun_alt_deg=best.sun_alt_deg,
        max_sun_az_deg=best.sun_az_deg,
    )
