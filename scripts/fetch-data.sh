#!/usr/bin/env bash
# Descarga los CSV crudos de Our World in Data usados por la app.
# Uso: bash scripts/fetch-data.sh && node scripts/build-data.mjs
set -e
UA="Mozilla/5.0"
base="https://ourworldindata.org/grapher"
declare -A slugs=(
  [life-expectancy]=life-expectancy
  [children-born-per-woman]=children-born-per-woman
  [child-mortality]=child-mortality
  [population]=population
  [age-dependency-ratio-old]=age-dependency-ratio-old
  [median-age]=median-age
  [population-by-broad-age-group]=population-by-broad-age-group
)
for f in "${!slugs[@]}"; do
  echo "Descargando $f.csv ..."
  curl -s -L -H "User-Agent: $UA" "$base/${slugs[$f]}.csv" -o "$f.csv"
done

# Provincias de España: esperanza de vida al nacimiento por provincia y sexo (INE, tabla 1485).
echo "Descargando provincias INE (tabla 1485) ..."
curl -s -L --max-time 90 "https://servicios.ine.es/wstempus/js/ES/DATOS_TABLA/1485" -o ine_le_prov_full.json

# Natalidad: tasas de fecundidad por edad de la madre, España (INE, tabla 1406).
echo "Descargando natalidad INE (tabla 1406) ..."
curl -s -L --max-time 120 "https://servicios.ine.es/wstempus/js/ES/DATOS_TABLA/1406" -o ine_fec_full.json

echo "Listo. Ahora: node scripts/build-data.mjs"
