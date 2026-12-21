import dados from "./atividade.json";

/**
 * Contribuições públicas do GitHub, coletadas em BUILD por
 * `scripts/atividade.mjs` e versionadas no repositório: o build nunca
 * depende de rede. Se a coleta falha, fica o último JSON commitado.
 */
export interface DiaAtividade {
  /** Data ISO (AAAA-MM-DD). */
  d: string;
  /** Contribuições no dia. */
  n: number;
  /** Nível 0–4, o mesmo que o GitHub usa para a cor do quadrado. */
  l: 0 | 1 | 2 | 3 | 4;
}

export interface Atividade {
  usuario: string;
  /** Data ISO da última coleta que mudou os dados; `null` enquanto nunca coletou. */
  coletadoEm: string | null;
  total: number;
  dias: DiaAtividade[];
}

function validar(bruto: unknown): Atividade {
  const a = bruto as Atividade;
  if (typeof a?.usuario !== "string" || !Array.isArray(a.dias)) {
    throw new Error("conteudo/atividade.json fora do formato esperado");
  }
  for (const d of a.dias) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.d) || d.n < 0 || d.l < 0 || d.l > 4) {
      throw new Error(`Dia inválido em atividade.json: ${JSON.stringify(d)}`);
    }
  }
  return a;
}

export const atividade: Atividade = validar(dados);

/** Agrupa os dias em semanas (colunas), começando no domingo, como o GitHub. */
export function semanas(dias: DiaAtividade[]): (DiaAtividade | null)[][] {
  if (dias.length === 0) return [];
  const out: (DiaAtividade | null)[][] = [];
  const primeiro = new Date(`${dias[0].d}T00:00:00Z`).getUTCDay();
  let atual: (DiaAtividade | null)[] = Array(primeiro).fill(null);
  for (const d of dias) {
    atual.push(d);
    if (atual.length === 7) {
      out.push(atual);
      atual = [];
    }
  }
  if (atual.length) out.push([...atual, ...Array(7 - atual.length).fill(null)]);
  return out;
}
