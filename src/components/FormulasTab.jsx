import React from 'react';
import { BASE, MAX_AGE } from '../data/actuarial.js';

// Componente de ayuda para una fracción apilada (numerador / denominador).
function Frac({ num, den }) {
  return (
    <span className="frac">
      <span className="num">{num}</span>
      <span className="den">{den}</span>
    </span>
  );
}

export default function FormulasTab() {
  return (
    <>
      <div className="panel">
        <h2>Fórmulas de la calculadora actuarial</h2>
        <p className="sub">
          Estas son las expresiones exactas que utiliza la pestaña <strong>03 - Calculadora actuarial</strong>.
          El modelo construye una tabla de mortalidad paramétrica, la calibra a la esperanza de vida real
          y a partir de ella obtiene los factores actuariales, rentas y primas.
        </p>
      </div>

      <div className="panel">
        <h2>1. Fuerza de mortalidad μ(x)</h2>
        <p className="sub">
          Riesgo instantáneo de muerte a la edad <em>x</em>. Combina tres componentes clásicos:
          Makeham (riesgo de fondo), Gompertz (senescencia) y sobre-mortalidad infantil.
        </p>
        <div className="formula">
          <div className="eq">
            μ(<em>x</em>) = <em>A</em> + <em>B</em>·<em>c</em><sup>x</sup> + <em>I</em>·e<sup>−x/s</sup>
          </div>
          <div className="where">
            <b>A</b> = {BASE.A} — componente de Makeham (accidentes, riesgo no dependiente de la edad)<br />
            <b>B·c<sup>x</sup></b> con <b>B</b> = {BASE.B}, <b>c</b> = {BASE.c} — término de Gompertz, crece exponencialmente con la edad<br />
            <b>I·e<sup>−x/s</sup></b> con <b>I</b> = {BASE.I}, <b>s</b> = {BASE.s} — exceso de mortalidad en los primeros años de vida
          </div>
        </div>
      </div>

      <div className="panel">
        <h2>2. Calibración a la esperanza de vida real</h2>
        <p className="sub">
          Se escala toda la fuerza de mortalidad por un factor <em>k</em> y se busca por bisección
          el valor que hace coincidir la esperanza de vida al nacer del modelo con la cifra real
          (OWID/INE). Subir <em>k</em> baja la esperanza de vida, de forma monótona.
        </p>
        <div className="formula">
          <div className="eq">μ<sub>k</sub>(<em>x</em>) = <em>k</em> · μ(<em>x</em>)</div>
          <div className="where">
            Se itera <em>k</em> hasta que | e<sub>0</sub>(<em>k</em>) − e<sub>0</sub><sup>objetivo</sup> | &lt; 0,01 años.
          </div>
        </div>
      </div>

      <div className="panel">
        <h2>3. Tabla de mortalidad</h2>
        <p className="sub">
          A partir de μ<sub>k</sub> se obtiene la probabilidad de morir en cada año y se construye
          la cohorte de supervivientes l<sub>x</sub> partiendo de 100.000 nacidos.
        </p>
        <div className="formula">
          <div className="eq">
            <em>q</em><sub>x</sub> = 1 − e<sup>−μ<sub>k</sub>(x)</sup>
          </div>
        </div>
        <div className="formula">
          <div className="eq">
            <em>d</em><sub>x</sub> = <em>l</em><sub>x</sub> · <em>q</em><sub>x</sub>
            &nbsp;&nbsp;&nbsp;
            <em>l</em><sub>x+1</sub> = <em>l</em><sub>x</sub> − <em>d</em><sub>x</sub>
          </div>
          <div className="where">
            <b>l<sub>0</sub></b> = 100.000 (raíz de la tabla). En la edad máxima <b>{MAX_AGE}</b> se fuerza <em>q</em><sub>x</sub> = 1 para cerrar la tabla.
          </div>
        </div>
      </div>

      <div className="panel">
        <h2>4. Esperanza de vida residual eₓ</h2>
        <p className="sub">
          Años que, en promedio, le quedan por vivir a una persona de edad <em>x</em>. Se aproxima
          el tiempo vivido en cada año (L<sub>x</sub>) por la media de supervivientes de sus extremos.
        </p>
        <div className="formula">
          <div className="eq">
            <em>e</em><sub>x</sub> =
            <Frac
              num={<><span className="sum">∑</span><sub>t≥0</sub> ½ ( <em>l</em><sub>x+t</sub> + <em>l</em><sub>x+t+1</sub> )</>}
              den={<><em>l</em><sub>x</sub></>}
            />
          </div>
        </div>
      </div>

      <div className="panel">
        <h2>5. Probabilidad de supervivencia ₜpₓ</h2>
        <p className="sub">Probabilidad de que una persona de edad <em>x</em> siga viva <em>t</em> años después.</p>
        <div className="formula">
          <div className="eq">
            <sub>t</sub><em>p</em><sub>x</sub> =
            <Frac num={<><em>l</em><sub>x+t</sub></>} den={<><em>l</em><sub>x</sub></>} />
          </div>
        </div>
      </div>

      <div className="panel">
        <h2>6. Factor de descuento financiero</h2>
        <p className="sub">
          Convierte un euro futuro en euros de hoy con el tipo de interés técnico <em>i</em>
          (regulable en la calculadora).
        </p>
        <div className="formula">
          <div className="eq">
            <em>v</em> = <Frac num={<>1</>} den={<>1 + <em>i</em></>} />
          </div>
        </div>
      </div>

      <div className="panel">
        <h2>7. Renta vitalicia anticipada äₓ</h2>
        <p className="sub">
          Valor actual de pagar 1 € al principio de cada año mientras la persona viva. Es el factor
          que reparte un capital entre los años esperados de pago.
        </p>
        <div className="formula">
          <div className="eq">
            ä<sub>x</sub> = <span className="sum">∑</span><sub>t≥0</sub>&nbsp; <em>v</em><sup>t</sup> · <sub>t</sub><em>p</em><sub>x</sub>
          </div>
        </div>
      </div>

      <div className="panel">
        <h2>8. Seguro de vida entera Aₓ</h2>
        <p className="sub">
          Valor actual de pagar 1 € al final del año en que se produce el fallecimiento, cubriendo
          toda la vida.
        </p>
        <div className="formula">
          <div className="eq">
            <em>A</em><sub>x</sub> = <span className="sum">∑</span><sub>t≥0</sub>&nbsp; <em>v</em><sup>t+1</sup> · <sub>t</sub><em>p</em><sub>x</sub> · <em>q</em><sub>x+t</sub>
          </div>
        </div>
      </div>

      <div className="panel">
        <h2>9. Seguro temporal a n años ₙAₓ</h2>
        <p className="sub">
          Igual que el anterior, pero la cobertura solo dura <em>n</em> años (seguro <em>term life</em>).
        </p>
        <div className="formula">
          <div className="eq">
            <sub>n</sub><em>A</em><sub>x</sub> = <span className="sum">∑</span><sub>t=0</sub><sup>n−1</sup>&nbsp; <em>v</em><sup>t+1</sup> · <sub>t</sub><em>p</em><sub>x</sub> · <em>q</em><sub>x+t</sub>
          </div>
        </div>
      </div>

      <div className="panel">
        <h2>10. Rentas y primas a partir del capital</h2>
        <p className="sub">
          Con un capital o prima única <em>C</em> y los factores anteriores, la calculadora obtiene:
        </p>
        <div className="formula">
          <div className="eq">
            Renta anual vitalicia = <Frac num={<><em>C</em></>} den={<>ä<sub>x</sub></>} />
            &nbsp;&nbsp;&nbsp;
            Renta mensual = <Frac num={<><em>C</em></>} den={<>12 · ä<sub>x</sub></>} />
          </div>
        </div>
        <div className="formula">
          <div className="eq">
            Prima vida entera (anual) = <em>C</em> · <Frac num={<><em>A</em><sub>x</sub></>} den={<>ä<sub>x</sub></>} />
            &nbsp;&nbsp;&nbsp;
            Prima temporal (anual) = <em>C</em> · <Frac num={<><sub>n</sub><em>A</em><sub>x</sub></>} den={<>ä<sub>x</sub></>} />
          </div>
          <div className="where">
            La prima nivelada anual se obtiene dividiendo el valor actual del seguro (un pago)
            entre la renta anticipada ä<sub>x</sub> (la corriente de primas), de modo que ambos
            flujos tengan el mismo valor actual: el <b>principio de equivalencia actuarial</b>.
          </div>
        </div>
      </div>

      <div className="panel">
        <h2>Notación</h2>
        <table className="cmp">
          <thead>
            <tr><th>Símbolo</th><th>Significado</th></tr>
          </thead>
          <tbody>
            <tr><td className="region">μ(x)</td><td>Fuerza de mortalidad (riesgo instantáneo) a la edad x</td></tr>
            <tr><td className="region">q<sub>x</sub></td><td>Probabilidad de morir entre la edad x y x+1</td></tr>
            <tr><td className="region">l<sub>x</sub></td><td>Supervivientes a la edad x (de una cohorte inicial de 100.000)</td></tr>
            <tr><td className="region">d<sub>x</sub></td><td>Fallecidos entre x y x+1</td></tr>
            <tr><td className="region">e<sub>x</sub></td><td>Esperanza de vida residual a la edad x</td></tr>
            <tr><td className="region"><sub>t</sub>p<sub>x</sub></td><td>Probabilidad de sobrevivir t años desde la edad x</td></tr>
            <tr><td className="region">i</td><td>Tipo de interés técnico anual</td></tr>
            <tr><td className="region">v</td><td>Factor de descuento, v = 1/(1+i)</td></tr>
            <tr><td className="region">ä<sub>x</sub></td><td>Renta vitalicia anticipada unitaria</td></tr>
            <tr><td className="region">A<sub>x</sub></td><td>Seguro de vida entera unitario</td></tr>
            <tr><td className="region"><sub>n</sub>A<sub>x</sub></td><td>Seguro temporal a n años unitario</td></tr>
          </tbody>
        </table>
      </div>

    </>
  );
}
