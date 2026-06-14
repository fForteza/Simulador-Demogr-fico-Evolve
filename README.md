# Simulador Demográfico

Explorador de tendencias demográficas (1700–hoy) con una **vista actuarial** pensada para
seguros (riesgo de longevidad, envejecimiento, rentas vitalicias y pensiones).

Datos: [Our World in Data](https://ourworldindata.org/) (~237 países, CC-BY) y
[INE](https://www.ine.es/jaxiT3/Tabla.htm?t=1485) (esperanza de vida por provincia y sexo
de España, 52 provincias, 1975–2024).

## Arrancar

```bash
npm install
npm run dev      # abre http://localhost:5173
```

Para compilar a estático:

```bash
npm run build
npm run preview
```

## Pestañas

- **Explorador histórico** — esperanza de vida, fecundidad, mortalidad infantil y población
  por país y año, desde 1700/1770 hasta 2023. Verás la *transición demográfica*: primero cae
  la mortalidad, luego la fecundidad.
- **Vista actuarial (seguros)** — esperanza de vida, edad mediana, tasa de dependencia de la
  vejez, % de población 65+, estructura por edad y su evolución. Orientada a dimensionar
  riesgo de longevidad vs. mortalidad entre mercados.
- **Calculadora actuarial** — construye una tabla de mortalidad paramétrica (Makeham +
  Gompertz + sobre-mortalidad infantil) **calibrada** a la esperanza de vida real de OWID, y
  calcula rentas vitalicias (äₓ), seguros de vida entera (Aₓ), seguros temporales y primas
  netas. Incluye curva de supervivencia. Verifica la identidad `äₓ·d + Aₓ = 1`.

## Datos

El JSON `src/data/demographics.json` se genera a partir de CSV crudos de OWID:

```bash
bash scripts/fetch-data.sh      # descarga CSV de OWID + JSON del INE (no se versionan)
npm run data                    # -> src/data/demographics.json + src/data/provinces.json
```

Se incluyen **todos los países** con código ISO de OWID (~237) y, para España, las **52
provincias** del INE (esperanza de vida al nacimiento por sexo). En la calculadora, al elegir
España aparece un selector de provincia y de sexo. Series < 1950 muestreadas por década;
≥ 1950 anuales.

## Limitaciones

La calculadora usa una tabla de mortalidad **modelada y calibrada** a la esperanza de vida
de OWID, no tablas empíricas oficiales (INE / HMD / PER-2020) ni por sexo. Las primas son
**netas** (sin gastos, recargos ni márgenes). No sirve para tarificación real; sirve para
entender la mecánica y comparar riesgo relativo entre mercados. Para producción, sustituir
el modelo de `src/data/actuarial.js` por qₓ empíricas por edad y sexo.
