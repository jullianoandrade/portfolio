import { colunasLed, LINHAS_LED } from "./fonteLed";

const PASSO = 8;

/**
 * Matriz de LED que forma um número. Renderizada no servidor como SVG: sem
 * JavaScript ela já aparece acesa e completa. No momento 3 do time, o motor
 * marca a matriz como `apagada` e o operador acende ponto a ponto (`.acesa`
 * em cada <circle>), uma batida da ferramenta por ponto — apagado, o número
 * continua legível. Completo, o painel zumbe (`.zumbe`).
 */
export function Led({ texto }: { texto: string }) {
  const colunas = colunasLed(texto);
  const largura = colunas.length * PASSO;
  return (
    <svg
      className="led"
      viewBox={`0 0 ${largura} ${LINHAS_LED * PASSO}`}
      width={largura}
      height={LINHAS_LED * PASSO}
      aria-hidden="true"
      focusable="false"
      data-led
    >
      {colunas.map((col, c) => (
        <g key={c} data-c={c}>
          {col.map((on, l) => (
            <circle
              key={l}
              className={on ? "on" : undefined}
              cx={c * PASSO + PASSO / 2}
              cy={l * PASSO + PASSO / 2}
              r={on ? 2.9 : 1.6}
            />
          ))}
        </g>
      ))}
    </svg>
  );
}
