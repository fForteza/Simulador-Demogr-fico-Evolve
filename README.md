# Simulador Demográfico Evolve

Explorador de tendencias demográficas (1700–hoy) con una **vista actuarial** pensada para
seguros: riesgo de longevidad, envejecimiento, rentas vitalicias y primas de seguro de vida.

Datos: [Our World in Data](https://ourworldindata.org/) (~237 países, CC-BY) y
[INE](https://www.ine.es/jaxiT3/Tabla.htm?t=1485) (esperanza de vida por provincia y sexo de
España, 52 provincias, 1975–2024). **Los datos ya vienen incluidos en el repositorio**
(`src/data/*.json`): no hace falta base de datos, claves ni cuentas.

## Requisitos previos

- **Node.js 18+** (recomendado 20 o superior), que incluye `npm`. Descarga la versión **LTS**
  desde [nodejs.org](https://nodejs.org).
  - Comprobar que está instalado: `node -v` y `npm -v`
- **Git**, para clonar el repositorio: `git --version`
- Un navegador moderno (Chrome, Edge, Firefox…).

## Arrancar

```bash
# 1. Clonar el repositorio (sustituye <URL> por la del repo)
git clone <URL-del-repositorio>
cd simulador-demografico

# 2. Instalar dependencias
npm install

# 3. Arrancar en modo desarrollo
npm run dev
```

La terminal mostrará una línea como:

```
➜  Local:   http://localhost:5173/
```

Abre esa URL en el navegador y la app estará funcionando.

### Otros comandos

```bash
npm run build     # compila la versión de producción en dist/
npm run preview   # sirve la versión compilada para probarla
```

> **Windows:** si tras instalar Node.js la terminal dice que `npm` "no se reconoce", cierra y
> vuelve a abrirla. Si persiste, añade Node.js al PATH de la sesión antes de los comandos:
> `$env:Path = "C:\Program Files\nodejs;" + $env:Path`

## Pestañas

La app abre en una **pantalla de bienvenida** con tarjetas que enlazan a cada sección. Las
cinco pestañas son:

- **00 - Portada** — punto de entrada; describe y enlaza cada sección. Accesible en cualquier
  momento para volver al inicio.
- **01 - Tendencias Demográficas** — evolución histórica de población, esperanza de vida,
  fecundidad y mortalidad infantil de 200+ países, con selector de indicador, países y
  **rango de años** ajustable. Incluye mortalidad por edad (qₓ del modelo) y natalidad por
  edad de la madre en España, con slider de año. Se aprecia la *transición demográfica*:
  primero cae la mortalidad, luego la fecundidad.
- **02 - Vista Actuarial** — indicadores de envejecimiento y riesgo de longevidad por país
  (dependencia de la vejez, edad mediana, % de población 65+ y estructura por edades), con
  gráficas desplegables. Orientada a dimensionar riesgo de longevidad vs. mortalidad entre
  mercados.
- **03 - Calculadora Actuarial** — construye una tabla de mortalidad paramétrica (Makeham +
  Gompertz + sobre-mortalidad infantil) **calibrada** a la esperanza de vida real, y calcula
  rentas vitalicias (äₓ), seguros de vida entera (Aₓ), seguros temporales y primas netas.
  Permite comparar **provincias españolas por sexo** (agrupadas por comunidad autónoma) y
  muestra la curva de supervivencia, indicando las provincias con mayor y menor supervivencia.
- **04 - Fórmulas** — todas las expresiones actuariales que emplea la calculadora, explicadas
  paso a paso.

> En todos los controles deslizantes se puede **arrastrar o teclear el valor exacto** en la
> casilla numérica contigua.

## Datos

Los JSON de `src/data/` se generan a partir de fuentes crudas. Normalmente **no hace falta
regenerarlos** (ya están versionados). Solo si quieres volver a descargarlos:

```bash
bash scripts/fetch-data.sh      # descarga CSV de OWID + JSON del INE
npm run data                    # regenera src/data/*.json
```

> `fetch-data.sh` es un script de bash; en Windows requiere Git Bash o WSL. En macOS/Linux
> funciona directamente.

Se incluyen **todos los países** con código ISO de OWID (~237, mostrados en español) y, para
España, las **52 provincias** del INE (esperanza de vida al nacimiento por sexo). Series
< 1950 muestreadas por década; ≥ 1950 anuales.

## Limitaciones

La calculadora usa una tabla de mortalidad **modelada y calibrada** a la esperanza de vida de
OWID, no tablas empíricas oficiales (INE / HMD / PER-2020) ni qₓ por sexo. Las primas son
**netas** (sin gastos, recargos ni márgenes de seguridad). Como el INE no publica un total
nacional por sexo en esta tabla, la referencia "España" por sexo se aproxima con la **media
provincial**. No sirve para tarificación real: sirve para entender la mecánica y comparar
riesgo relativo. Para producción, sustituir el modelo de `src/data/actuarial.js` por qₓ
empíricas por edad y sexo.

## Stack

[React 18](https://react.dev/) + [Vite 5](https://vite.dev/). Gráficas en SVG propio
(`src/components/LineChart.jsx`), sin dependencias de visualización externas.
