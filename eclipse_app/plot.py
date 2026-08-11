"""Trace le graphique : profil d'horizon (relief PVGIS) + trajectoire solaire du
12/08/2026 avec labels horaires + segment d'éclipse en couleur distincte.
"""

from __future__ import annotations

from datetime import timezone
from zoneinfo import ZoneInfo

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt

from .sunmoon import EclipseWindow, SkyState


def _to_local(dt_utc, tz: ZoneInfo):
    return dt_utc.replace(tzinfo=timezone.utc).astimezone(tz)


def make_figure(
    profile: list[tuple[float, float]],
    day_states: list[SkyState],
    eclipse: EclipseWindow,
    tz: ZoneInfo,
    lat: float,
    lon: float,
    out_path: str,
    az_margin_deg: float = 25.0,
) -> None:
    az_sorted = [p[0] for p in profile]
    elev_sorted = [p[1] for p in profile]

    visible_states = [s for s in day_states if s.sun_alt_deg > -12]
    az_list = [s.sun_az_deg for s in visible_states]
    alt_list = [s.sun_alt_deg for s in visible_states]

    fig, ax = plt.subplots(figsize=(12, 7))

    ax.fill_between(az_sorted, -12, elev_sorted, color="#6b4423", alpha=0.45, label="Relief (horizon PVGIS)", zorder=1)
    ax.plot(az_sorted, elev_sorted, color="#4a2f14", lw=1, zorder=2)

    ax.plot(az_list, alt_list, color="#e8a13a", lw=2.5, label="Trajectoire du Soleil (12/08/2026)", zorder=3)

    in_eclipse = eclipse.first_contact_utc is not None
    if in_eclipse:
        ecl_states = [
            s for s in visible_states
            if eclipse.first_contact_utc <= s.dt_utc <= eclipse.last_contact_utc
        ]
        if ecl_states:
            ax.plot(
                [s.sun_az_deg for s in ecl_states],
                [s.sun_alt_deg for s in ecl_states],
                color="#c81d3f",
                lw=4,
                label="Éclipse partielle (C1 → C4)",
                zorder=4,
            )
        ax.plot(
            eclipse.max_sun_az_deg,
            eclipse.max_sun_alt_deg,
            marker="*",
            markersize=20,
            color="#c81d3f",
            markeredgecolor="black",
            zorder=5,
            label=f"Maximum : {eclipse.max_obscuration * 100:.1f}% d'obscuration",
        )

    # labels horaires (heure locale, sur l'heure pile) le long de la trajectoire
    seen_hours = set()
    for s in visible_states:
        local_dt = _to_local(s.dt_utc, tz)
        if local_dt.minute == 0 and local_dt.hour not in seen_hours:
            seen_hours.add(local_dt.hour)
            ax.plot(s.sun_az_deg, s.sun_alt_deg, "o", color="black", markersize=4, zorder=6)
            ax.annotate(
                f"{local_dt.hour:02d}h",
                (s.sun_az_deg, s.sun_alt_deg),
                textcoords="offset points",
                xytext=(0, 8),
                ha="center",
                fontsize=8,
                zorder=6,
            )

    if in_eclipse:
        az_center = eclipse.max_sun_az_deg
        ax.set_xlim(az_center - az_margin_deg, az_center + az_margin_deg)
        y_top = max(alt_list, default=10) + 5
        ax.set_ylim(-5, max(20, y_top))
    else:
        ax.set_xlim(0, 360)
        ax.set_ylim(-12, 90)

    ax.set_xlabel("Azimut (°, 0=Nord, 90=Est, 180=Sud, 270=Ouest)")
    ax.set_ylabel("Élévation (°)")
    ax.axhline(0, color="black", lw=0.8)
    ax.grid(True, alpha=0.3)

    title = f"Course du Soleil — {lat:.4f}°N, {lon:.4f}°E — 12 août 2026"
    if in_eclipse:
        max_local = _to_local(eclipse.max_utc, tz)
        c1_local = _to_local(eclipse.first_contact_utc, tz)
        c4_local = _to_local(eclipse.last_contact_utc, tz)
        title += (
            f"\nÉclipse : {c1_local:%Hh%M} → max {max_local:%Hh%M} "
            f"({eclipse.max_obscuration * 100:.1f}%) → {c4_local:%Hh%M} (heure locale)"
        )
    ax.set_title(title, fontsize=11)
    ax.legend(loc="upper right", fontsize=9)

    fig.tight_layout()
    fig.savefig(out_path, dpi=150)
    plt.close(fig)
