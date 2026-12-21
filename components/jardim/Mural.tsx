import { atividade, semanas } from "@/conteudo/atividade";
import type { Idioma, Interface } from "@/conteudo/tipos";

function formatarData(iso: string, idioma: Idioma, estilo: "long" | "medium") {
  return new Intl.DateTimeFormat(idioma === "pt" ? "pt-BR" : "en-US", {
    dateStyle: estilo,
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}

/**
 * O mural de commits, com os dados reais do GitHub coletados no build.
 * Renderizado no servidor (completo sem JS). No momento 4 do time, o motor
 * marca o mural como `apagado` e o operador acende os dias com contribuição
 * em ordem cronológica (`.acesa` em cada dia), parando nos dias mais fortes.
 */
export function Mural({ idioma, ui }: { idioma: Idioma; ui: Interface["atividade"] }) {
  const cols = semanas(atividade.dias);
  if (cols.length === 0 || !atividade.coletadoEm) {
    return <p className="nota">{ui.semDados}</p>;
  }
  const numero = new Intl.NumberFormat(idioma === "pt" ? "pt-BR" : "en-US");
  const legenda = ui.legenda
    .replace("{n}", numero.format(atividade.total))
    .replace("{data}", formatarData(atividade.coletadoEm, idioma, "long"));

  return (
    <figure className="mural-fig">
      {/* o que o mural conta, dito antes dele: só o que é público no GitHub */}
      <p className="mural-rotulo">{ui.rotulo}</p>
      <div className="mural-rolo">
        <div className="mural" role="img" aria-label={`${ui.rotuloGrafico}. ${legenda}`} data-mural>
          {cols.map((sem, i) => (
            <div className="sem" key={i} data-s={i}>
              {sem.map((d, j) =>
                d ? (
                  <span
                    key={j}
                    className={`d l${d.l}`}
                    title={(d.n === 1 ? ui.diaUm : ui.dia).replace("{n}", String(d.n)).replace("{data}", formatarData(d.d, idioma, "medium"))}
                  />
                ) : (
                  <span key={j} className="d vazio" />
                ),
              )}
            </div>
          ))}
        </div>
      </div>
      <figcaption>
        <span className="escala" aria-hidden="true">
          {ui.menos}
          {[0, 1, 2, 3, 4].map((l) => (
            <span key={l} className={`d l${l}`} />
          ))}
          {ui.mais}
        </span>
        <span className="legenda">{legenda}</span>
        <span className="ressalva">{ui.ressalva}</span>
      </figcaption>
    </figure>
  );
}
