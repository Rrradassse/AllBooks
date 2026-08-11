# Éclipse du 12 août 2026 — trajectoire solaire, visibilité et spots d'observation

Outil en ligne de commande qui, pour des coordonnées GPS données :

1. récupère le **profil d'horizon (relief)** du lieu via l'API [PVGIS](https://re.jrc.ec.europa.eu/pvg_tools/fr/) (Commission européenne) ;
2. calcule la **trajectoire du Soleil** du 12 août 2026 et les **circonstances locales de l'éclipse** (heures de début/maximum/fin, % d'obscuration) à partir des positions réelles du Soleil et de la Lune (éphémérides `pyephem` — aucune dépendance à un site tiers) ;
3. trace un **graphique** azimut/élévation avec le relief, la trajectoire solaire, les repères horaires, et la portion "éclipse" en couleur distincte ;
4. cherche dans **OpenStreetMap (Overpass API)** les parkings dans un rayon de 5 km (paramétrable) pouvant accueillir au moins 2 voitures, et les classe selon le **dégagement réel de l'horizon** en direction du Soleil pendant l'éclipse (calculé via PVGIS pour chaque spot).

## Pourquoi ce croisement de données est important

À l'endroit testé (Ardèche, ~44.035°N, 4.572°E), l'éclipse du 12/08/2026 atteint ~95-96 % d'obscuration mais avec un **Soleil très bas sur l'horizon ouest (~4°) vers 20h20-20h25 heure locale**. Un simple obstacle (colline, forêt, bâtiment) peut donc totalement masquer le phénomène : d'où l'intérêt de croiser trajectoire solaire réelle et profil de relief, et de proposer des spots alternatifs proches avec un horizon ouest dégagé.

## Installation

```bash
pip install -r requirements.txt
```

## Utilisation

```bash
python -m eclipse_app.main --lat 44.035 --lon 4.572
```

Options :

| Option | Défaut | Description |
|---|---|---|
| `--lat`, `--lon` | (obligatoire) | Coordonnées GPS décimales du lieu |
| `--elevation` | 0 | Altitude du lieu en mètres (affine légèrement le calcul) |
| `--radius-km` | 5 | Rayon de recherche des spots/parkings |
| `--max-candidates` | 25 | Nombre max de parkings évalués via PVGIS (limite les appels API) |
| `--tz` | auto-détecté | Fuseau horaire IANA (ex: `Europe/Paris`) si l'auto-détection échoue |
| `--out` | `eclipse_2026-08-12.png` | Fichier image de sortie |

Le programme affiche dans la console : les heures de contact (locales), le % d'obscuration maximal, si le Soleil est visible ou masqué par le relief à l'endroit précis donné, puis la liste des meilleurs spots de repli triés par dégagement d'horizon.

## ⚠️ Prérequis réseau

Ce script appelle en direct :
- `re.jrc.ec.europa.eu` (PVGIS)
- `overpass-api.de` / `overpass.kumi.systems` (OpenStreetMap Overpass)

Il doit donc être exécuté depuis un environnement avec un accès internet normal (poste personnel, CI classique, etc.). Il **ne fonctionnera pas** dans un environnement dont la politique réseau bloque ces domaines.

## Structure du code

```
eclipse_app/
  pvgis.py    # récupération + interpolation du profil d'horizon PVGIS
  sunmoon.py  # position Soleil/Lune (pyephem), calcul d'obscuration, C1/max/C4
  spots.py    # recherche de parkings OSM (Overpass) + classement par dégagement
  plot.py     # génération du graphique matplotlib
  main.py     # CLI qui orchestre le tout
```

## Notes sur la précision

- Le calcul d'obscuration (fraction de la surface du disque solaire couverte par la Lune) a été validé par rapport aux valeurs publiées pour l'Ardèche : le script donne ~96,0 % à ~20h24 heure locale (Soleil à ~3,7° d'élévation), contre 95,0 % à 20h23 (Soleil à ~4°) selon les sources astronomiques publiées — écart de l'ordre de 1 point, attendu compte tenu des approximations (pas de correction de réfraction atmosphérique, obscurcissement du bord solaire non modélisé).
- Le profil PVGIS reflète le relief naturel (topographie), pas le bâti ni la végétation : sur site, vérifiez aussi les arbres/constructions proches.
- Les tags `capacity` d'OpenStreetMap sont rarement renseignés de façon fiable : les parkings sans capacité indiquée sont conservés par défaut (à vérifier sur place plutôt que fait confiance aveuglément).
