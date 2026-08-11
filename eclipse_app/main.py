"""CLI : course du Soleil + éclipse du 12/08/2026 + meilleurs spots d'observation.

Exemple :
    python -m eclipse_app.main --lat 44.035 --lon 4.572
"""

from __future__ import annotations

import argparse
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

from . import pvgis, spots
from .sunmoon import day_sun_path, find_eclipse_window, make_observer, sky_state
from .plot import make_figure

ECLIPSE_DATE = datetime(2026, 8, 12)


def detect_timezone(lat: float, lon: float, override: str | None) -> ZoneInfo:
    if override:
        return ZoneInfo(override)
    try:
        from timezonefinder import TimezoneFinder

        tf = TimezoneFinder()
        tz_name = tf.timezone_at(lat=lat, lng=lon)
        if tz_name:
            return ZoneInfo(tz_name)
    except Exception:
        pass
    return ZoneInfo("Europe/Paris")


def main() -> None:
    parser = argparse.ArgumentParser(description="Course du Soleil, éclipse du 12/08/2026 et spots d'observation.")
    parser.add_argument("--lat", type=float, required=True, help="Latitude décimale (ex: 44.035)")
    parser.add_argument("--lon", type=float, required=True, help="Longitude décimale (ex: 4.572)")
    parser.add_argument("--elevation", type=float, default=0.0, help="Altitude du lieu en mètres (optionnel)")
    parser.add_argument("--radius-km", type=float, default=5.0, help="Rayon de recherche des spots (km)")
    parser.add_argument("--max-candidates", type=int, default=25, help="Nb max de parkings à évaluer via PVGIS")
    parser.add_argument("--tz", type=str, default=None, help="Fuseau horaire IANA (auto-détecté sinon)")
    parser.add_argument("--out", type=str, default="eclipse_2026-08-12.png", help="Fichier PNG de sortie")
    args = parser.parse_args()

    tz = detect_timezone(args.lat, args.lon, args.tz)
    print(f"Lieu : {args.lat}, {args.lon}  (fuseau détecté : {tz.key})")

    print("\n[1/4] Récupération du profil d'horizon PVGIS...")
    profile = pvgis.fetch_horizon(args.lat, args.lon)
    print(f"  -> {len(profile)} points d'azimut récupérés.")

    print("[2/4] Calcul de la trajectoire solaire et des circonstances de l'éclipse...")
    day_states = day_sun_path(args.lat, args.lon, ECLIPSE_DATE, args.elevation)
    eclipse = find_eclipse_window(args.lat, args.lon, ECLIPSE_DATE, args.elevation)

    if eclipse.first_contact_utc is None:
        print("  -> Aucune éclipse visible à cet endroit le 12/08/2026.")
    else:
        def local(dt):
            return dt.replace(tzinfo=timezone.utc).astimezone(tz)

        horizon_at_max = pvgis.horizon_elevation_at(profile, eclipse.max_sun_az_deg)
        visible = eclipse.max_sun_alt_deg > horizon_at_max
        print(f"  -> Premier contact : {local(eclipse.first_contact_utc):%H:%M:%S} (heure locale)")
        print(f"  -> Maximum          : {local(eclipse.max_utc):%H:%M:%S}  -> {eclipse.max_obscuration*100:.1f}% du disque solaire masqué")
        print(f"  -> Dernier contact  : {local(eclipse.last_contact_utc):%H:%M:%S}")
        print(f"  -> Soleil au maximum : azimut {eclipse.max_sun_az_deg:.1f}°, élévation {eclipse.max_sun_alt_deg:.1f}°")
        print(f"  -> Horizon (relief) à cet azimut : {horizon_at_max:.1f}°")
        print(f"  -> Soleil {'VISIBLE' if visible else 'MASQUÉ PAR LE RELIEF'} à ce point précis au maximum.")

    print(f"\n[3/4] Génération du graphique -> {args.out}")
    make_figure(profile, day_states, eclipse, tz, args.lat, args.lon, args.out)

    print(f"\n[4/4] Recherche de spots avec parking (>= 2 voitures) dans un rayon de {args.radius_km} km...")
    if eclipse.first_contact_utc is None:
        print("  -> Pas d'éclipse ici, recherche de spots ignorée.")
        return

    obs = make_observer(args.lat, args.lon, args.elevation)
    c1_state = sky_state(obs, eclipse.first_contact_utc)
    c4_state = sky_state(obs, eclipse.last_contact_utc)
    max_state = sky_state(obs, eclipse.max_utc)

    sun_samples = [
        spots.SunSample("C1 (début)", c1_state.sun_az_deg, c1_state.sun_alt_deg),
        spots.SunSample("Maximum", max_state.sun_az_deg, max_state.sun_alt_deg),
        spots.SunSample("C4 (fin)", c4_state.sun_az_deg, c4_state.sun_alt_deg),
    ]

    try:
        candidates = spots.fetch_parking_candidates(args.lat, args.lon, args.radius_km)
    except Exception as exc:
        print(f"  -> Erreur Overpass API : {exc}")
        return

    print(f"  -> {len(candidates)} parkings trouvés (capacité >= 2 ou non renseignée). Évaluation du dégagement...")
    ranked = spots.rank_spots_by_visibility(candidates, sun_samples, max_candidates=args.max_candidates)

    print("\nMeilleurs spots (triés par dégagement d'horizon décroissant) :")
    for i, r in enumerate(ranked[:10], start=1):
        c = r.candidate
        name = c.name or "(sans nom)"
        cap = f"{c.capacity} places" if c.capacity else "capacité non renseignée"
        vis = ", ".join(r.visible_labels) if r.visible_labels else "aucun instant dégagé"
        print(
            f"  {i}. {name} — {c.distance_km*1000:.0f} m — {cap}\n"
            f"     https://www.openstreetmap.org/?mlat={c.lat:.6f}&mlon={c.lon:.6f}#map=18/{c.lat:.6f}/{c.lon:.6f}\n"
            f"     Soleil dégagé à : {vis}  (marge min. {r.min_margin_deg:+.1f}°)"
        )


if __name__ == "__main__":
    main()
