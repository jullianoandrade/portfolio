import { notFound } from "next/navigation";

import { CasoLink } from "@/components/CasoLink";
import { Historia } from "@/components/Historia";
import { Topo } from "@/components/Topo";
import { Led } from "@/components/jardim/Led";
import { Mural } from "@/components/jardim/Mural";
import { Jardim } from "@/components/jardim/Jardim";
import { ehIdioma, obterConteudo, outroIdioma } from "@/conteudo";

/**
 * A home: seções 0 (Entrada) a 9 (Contato) do CONTEUDO.md.
 *
 * Tudo é renderizado no servidor e está completo sem JavaScript. O motor do
 * jardim (`<Jardim/>`, cliente) só acrescenta: o mundo animado, o guia e os
 * quatro momentos do time. Os estados "por fazer" das cenas nunca escondem
 * texto — apagado, o conteúdo continua legível.
 */
export default async function Home({ params }: { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params;
  if (!ehIdioma(idioma)) notFound();

  const { perfil, interface: ui } = obterConteudo(idioma);
  const palavrasNome = perfil.nome.split(" ");

  return (
    <>
      <a className="pular-link" href="#conteudo">
        {ui.pularParaConteudo}
      </a>
      <Topo idioma={idioma} destino={outroIdioma(idioma)} ui={ui} perfil={perfil} home />

      <main id="principal">
        {/* 0 — Entrada · 1 — Hero: o mesmo palco. Na espera, só o Orquestrador no
            centro, a assinatura e o "ir direto"; o clique nele liga os racks e o
            time monta esta mesma tela (letras, retrato, provas, menu). Sem JS ou
            com movimento reduzido, a classe `espera` não existe: tudo aceso. */}
        <section className="palco" id="inicio" aria-labelledby="letreiro" data-palco="entrada">
          <div className="mundo" aria-hidden="true">
            <canvas data-mundo />
          </div>
          <p className="sr-only">{ui.entrada.descricaoMundo}</p>

          <div className="entrada so-espera" data-entrada>
            <p className="assinatura">{`${perfil.nome} · ${perfil.titulo}`}</p>
            <button className="orquestrador" type="button" aria-label={ui.entrada.iniciar} data-orquestrador />
            <p className="dica" aria-hidden="true" data-dica>
              {ui.entrada.dica}
            </p>
            <a className="direto" href="#conteudo" data-direto>
              {ui.entrada.direto}
            </a>
          </div>

          <div className="palco-texto">
            <h1 className="letreiro" id="letreiro" data-letreiro>
              <span className="sr-only">{perfil.nome}</span>
              <span className="letreiro-luz" aria-hidden="true">
                {palavrasNome.map((palavra, p) => (
                  <span key={p}>
                    {p > 0 && " "}
                    <span className="palavra" data-palavra>
                      {[...palavra].map((letra, i) => (
                        <span className="letra" key={i} data-letra>
                          {letra}
                        </span>
                      ))}
                    </span>
                  </span>
                ))}
              </span>
            </h1>
            <div className="palco-corpo" id="conteudo" tabIndex={-1} data-corpo>
              <p className="papel">{perfil.titulo}</p>
              <p className="frase">{ui.hero.frase}</p>
              <p className="sub">{ui.hero.subLinha}</p>
              <a className="selo" href={ui.hero.selo.url} target="_blank" rel="noreferrer">
                <span className="selo-marca" aria-hidden="true" />
                <span>{ui.hero.selo.texto}</span>
                <span className="sr-only"> — {ui.hero.selo.rotuloLink}</span>
                <span aria-hidden="true" className="seta">↗</span>
              </a>

              <div className="acoes">
                <a className="btn" href="#casos">
                  {ui.hero.verCasos}
                </a>
                <a className="lnk" href="#contato">
                  {ui.hero.contato}
                </a>
              </div>
            </div>

            <ul className="provas" data-provas>
              {ui.hero.provas.map((p) => (
                <li className="prova" key={p.valor} data-prova>
                  <b>{p.valor}</b>
                  <span>{p.rotulo}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* o prego fica parado; o quadro (com o arame) é que chega e balança nele */}
          <figure className="retrato" data-retrato>
            <span className="gancho" aria-hidden="true" />
            <div className="quadro">
              <div className="janela">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/personagem/retrato.webp" alt={ui.hero.retratoAlt} width={720} height={720} />
              </div>
            </div>
          </figure>
        </section>

        {/* 2 — Onde comecei */}
        <section className="secao" id="comecei" aria-labelledby="t-comecei" data-secao>
          <h2 id="t-comecei" data-titulo>{ui.comecei.titulo}</h2>
          <ol className="comecei">
            {ui.comecei.linhas.map((l, i) => (
              <li key={i}>
                <span className="indice" aria-hidden="true">0{i + 1}</span>
                <p>{l}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* 3 — Casos em destaque (momento 2 do time) */}
        <section className="secao" id="casos" aria-labelledby="t-casos" data-secao data-momento="casos">
          <h2 id="t-casos" data-titulo>{ui.casos.titulo}</h2>
          <p className="intro">{ui.casos.intro}</p>
          <div className="caixas">
            {ui.casos.cartoes.map((c) => (
              <article className="caixa" id={`caso-${c.slug}`} key={c.slug} data-caixa data-item>
                <span className="caixa-tampa" aria-hidden="true" />
                <div className="caixa-ficha">
                  <span className="caixa-rotulo">{ui.casos.rotulos.cliente}</span>
                  <span className="tarja" role="img" aria-label={ui.casos.rotulos.sigilo} data-tarja>
                    <i className="tarja-tinta" />
                    <i className="tarja-pingo" style={{ left: "31%" }} />
                    <i className="tarja-pingo" style={{ left: "74%" }} />
                  </span>
                </div>
                <h3>{c.titulo}</h3>
                <dl>
                  <dt>{ui.casos.rotulos.problema}</dt>
                  <dd>{c.problema}</dd>
                  <dt>{ui.casos.rotulos.decisao}</dt>
                  <dd>{c.decisao}</dd>
                  <dt>{ui.casos.rotulos.resultado}</dt>
                  <dd className="forte">{c.resultado}</dd>
                </dl>
                <CasoLink className="caixa-link" href={`/${idioma}/casos/${c.slug}`}>
                  {ui.casos.lerCaso}
                  <span aria-hidden="true"> →</span>
                </CasoLink>
              </article>
            ))}
          </div>
        </section>

        {/* 4 — Números (momento 3 do time) */}
        <section className="secao" id="numeros" aria-labelledby="t-numeros" data-secao data-momento="numeros">
          <h2 id="t-numeros" data-titulo>{ui.numeros.titulo}</h2>
          <p className="intro">{ui.numeros.intro}</p>
          <ul className="numeros">
            {ui.numeros.itens.map((n) => (
              <li className="numero" key={n.valor} data-item>
                <div className="painel-led">
                  <Led texto={n.led} />
                </div>
                <p>
                  <strong>{n.valor}</strong> {n.rotulo}
                </p>
                <p className="periodo">{n.periodo}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* 5 — Também construí */}
        <section className="secao" id="construi" aria-labelledby="t-construi" data-secao>
          <h2 id="t-construi" data-titulo>{ui.construi.titulo}</h2>
          <ul className="construi">
            {ui.construi.itens.map((it) => (
              <li key={it.titulo}>
                <h3>{it.titulo}</h3>
                <p>{it.texto}</p>
                {(it.caso || it.link) && (
                  <p className="links">
                    {it.caso && (
                      <CasoLink href={`/${idioma}/casos/${it.caso}`}>
                        {ui.construi.lerCaso}
                        <span className="sr-only">: {it.titulo}</span>
                      </CasoLink>
                    )}
                    {it.link && (
                      <a href={it.link.url} target="_blank" rel="noreferrer">
                        {it.link.rotulo} <span aria-hidden="true">↗</span>
                      </a>
                    )}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>

        {/* 6 — Atividade (momento 4 do time) */}
        <section className="secao" id="atividade" aria-labelledby="t-atividade" data-secao data-momento="atividade">
          <h2 id="t-atividade" data-titulo>{ui.atividade.titulo}</h2>
          <p className="intro">{ui.atividade.intro}</p>
          <Mural idioma={idioma} ui={ui.atividade} />
        </section>

        {/* 7 — Trajetória */}
        <section className="secao" id="trajetoria" aria-labelledby="t-trajetoria" data-secao>
          <h2 id="t-trajetoria" data-titulo>{ui.trajetoria.titulo}</h2>
          <ol className="trajetoria">
            {ui.trajetoria.marcos.map((m) => (
              <li key={m.titulo}>
                {/* sem data conhecida: a coluna fica vazia (nunca um "·" solto) */}
                <span className="quando">{m.quando?.trim() || null}</span>
                <div>
                  <h3>{m.titulo}</h3>
                  <p>
                    {m.texto}
                    {m.link && (
                      <>
                        {" "}
                        <a href={m.link.url} target="_blank" rel="noreferrer">
                          {m.link.rotulo} <span aria-hidden="true">↗</span>
                        </a>
                      </>
                    )}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* 8 — Ferramentas */}
        <section className="secao" id="ferramentas" aria-labelledby="t-ferramentas" data-secao>
          <h2 id="t-ferramentas" data-titulo>{ui.ferramentas.titulo}</h2>
          <dl className="ferramentas">
            {ui.ferramentas.grupos.map((g) => (
              <div key={g.grupo}>
                <dt>{g.grupo}</dt>
                <dd>{g.itens.join(" · ")}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* 9 — Contato: o guia leva a mensagem ao tubo */}
        <section className="secao" id="contato" aria-labelledby="t-contato" data-secao data-momento="contato">
          <div className="contato">
            <div>
              <h2 id="t-contato" data-titulo>{ui.contato.titulo}</h2>
              <p className="intro">{ui.contato.texto}</p>
            </div>
            <ul className="canais">
              <li>
                <span>{ui.contato.rotulos.email}</span>
                <a href={`mailto:${perfil.email}`}>{perfil.email}</a>
              </li>
              <li>
                <span>{ui.contato.rotulos.linkedin}</span>
                <a href={perfil.linkedin} target="_blank" rel="noreferrer">
                  linkedin.com/in/jullianoandrade
                </a>
              </li>
              <li>
                <span>{ui.contato.rotulos.github}</span>
                <a href={perfil.github} target="_blank" rel="noreferrer">
                  github.com/jullianoandrade
                </a>
              </li>
              <li>
                <span>{ui.contato.rotulos.curriculo}</span>
                <a href={perfil.curriculo} download={perfil.arquivoCurriculo}>
                  {perfil.arquivoCurriculo}
                </a>
              </li>
              <li>
                <span>{ui.contato.rotulos.local}</span>
                <span className="valor">{perfil.localizacao}</span>
              </li>
            </ul>
            <div className="tubo" aria-hidden="true" data-tubo>
              <span className="tubo-boca" />
            </div>
          </div>
        </section>
      </main>

      <footer className="rodape">
        <span>
          {perfil.nome} · {perfil.titulo}
        </span>
        <Historia pergunta={ui.historia.pergunta} texto={ui.historia.texto} />
      </footer>

      <Jardim />
    </>
  );
}
