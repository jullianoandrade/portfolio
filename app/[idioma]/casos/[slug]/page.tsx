import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DiagramaArquitetura } from "@/components/DiagramaArquitetura";
import { ALTURA, LARGURA } from "@/components/cartao/cena";
import { CasoLink } from "@/components/CasoLink";
import { Topo } from "@/components/Topo";
import { VoltarLink } from "@/components/VoltarLink";
import { Jardim } from "@/components/jardim/Jardim";
import { IDIOMAS, ehIdioma, obterConteudo, outroIdioma } from "@/conteudo";
import { SLUGS, casoPorSlug, formaDoPapel } from "@/conteudo/tipos";

type Parametros = { params: Promise<{ idioma: string; slug: string }> };

/**
 * Só existem os parâmetros gerados em build: slug inexistente responde 404
 * de verdade (sem isto, o `notFound()` rodaria depois de um 200).
 */
export const dynamicParams = false;

export async function generateStaticParams() {
  return IDIOMAS.flatMap((idioma) => SLUGS.map((slug) => ({ idioma, slug })));
}

export async function generateMetadata({ params }: Parametros): Promise<Metadata> {
  const { idioma, slug } = await params;
  if (!ehIdioma(idioma)) return {};
  const caso = casoPorSlug(obterConteudo(idioma), slug);
  if (!caso) return {};
  const { perfil } = obterConteudo(idioma);
  const titulo = `${caso.titulo} — ${perfil.nome}`;
  // openGraph próprio substitui o do layout inteiro: a imagem do idioma vai junto
  const imagem = { url: `/${idioma}/opengraph-image`, width: LARGURA, height: ALTURA, alt: `${perfil.nome} — ${perfil.titulo}` };
  // o cartão de compartilhamento aponta para o próprio caso (não herda o da home)
  return {
    title: titulo,
    description: caso.resumo,
    openGraph: {
      title: titulo,
      description: caso.resumo,
      url: `/${idioma}/casos/${slug}`,
      siteName: perfil.nome,
      locale: idioma === "pt" ? "pt_BR" : "en_US",
      type: "article",
      images: [imagem],
    },
    twitter: { card: "summary_large_image", title: titulo, description: caso.resumo, images: [imagem] },
  };
}

function Parte({
  n,
  titulo,
  id,
  children,
}: {
  n: string;
  titulo: string;
  id: string;
  children: React.ReactNode;
}) {
  return (
    <section className="parte" aria-labelledby={id} data-secao>
      <p className="parte-n" aria-hidden="true">
        {n}
      </p>
      <h2 id={id} data-titulo>
        {titulo}
      </h2>
      {children}
    </section>
  );
}

export default async function PaginaCaso({ params }: Parametros) {
  const { idioma, slug } = await params;
  if (!ehIdioma(idioma)) notFound();
  const conteudo = obterConteudo(idioma);
  const caso = casoPorSlug(conteudo, slug);
  if (!caso) notFound();

  const { perfil, interface: ui } = conteudo;
  const r = ui.caso.rotulos;
  const outros = SLUGS.filter((s) => s !== caso.slug).map((s) => conteudo.casos[s]);
  // os dois "Voltar ao portfólio" (topo e fim) vão para o mesmo lugar: o cartão de origem
  const destinoVolta = `/${idioma}#${ui.casos.cartoes.some((c) => c.slug === caso.slug) ? `caso-${caso.slug}` : "construi"}`;

  return (
    <>
      <a className="pular-link" href="#conteudo">
        {ui.pularParaConteudo}
      </a>
      <Topo idioma={idioma} destino={outroIdioma(idioma)} ui={ui} perfil={perfil} home={false} />

      <main id="conteudo" tabIndex={-1} className="caso-pagina">
        <header className="caso-topo" data-momento="caso">
          {/* O mesmo jardim da home: racks, cabos, piso espelhado. Sem JS fica o
              fundo em CSS de `.caso-pagina::before`; o canvas só acrescenta. */}
          <div className="caso-mundo mundo" aria-hidden="true" data-palco>
            <canvas data-mundo />
          </div>
          <VoltarLink className="voltar" href={destinoVolta}>
            <span aria-hidden="true">← </span>
            {ui.caso.voltar}
          </VoltarLink>
          {/* a etiqueta da caixa do caso: um operador a traz e solta no lugar
              (pousa e a fita abre). Por entregar, continua legível. */}
          <p className="caso-meta">
            <span className="caso-etiqueta" data-caso-caixa>
              <span className="caixa-tampa" aria-hidden="true" />
              <span>{caso.padrao}</span>
              {/* campo vazio não deixa "·" solto */}
              {[caso.dominio, caso.periodo]
                .filter((v) => v?.trim())
                .map((v) => ` · ${v}`)
                .join("")}
            </span>
          </p>
          <h1>{caso.titulo}</h1>
          <p className="caso-resumo">{caso.resumo}</p>
          <div className="caso-papel">
            <p className="caso-papel-forma">
              {r.papel} · {formaDoPapel(caso.papel, ui)}
            </p>
            <p>{caso.papel.descricao}</p>
          </div>
          {caso.confidencial && <p className="caso-sigilo">{ui.caso.notaConfidencialidade}</p>}
        </header>

        <Parte n="01" titulo={r.problema} id="t-problema">
          <p className="parte-lead">{caso.problema.texto}</p>
          {caso.problema.restricoes.length > 0 && (
            <>
              <h3 className="parte-sub">{r.restricoes}</h3>
              <ul className="pontos">
                {caso.problema.restricoes.map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ul>
            </>
          )}
        </Parte>

        <Parte n="02" titulo={r.decisao} id="t-decisao">
          <p className="parte-lead">{caso.decisao.texto}</p>
          {caso.decisao.arquitetura && (
            <>
              <h3 className="parte-sub">{r.arquitetura}</h3>
              <DiagramaArquitetura
                diagramaId={caso.decisao.arquitetura.diagramaId}
                nos={caso.decisao.arquitetura.nos}
                legenda={caso.decisao.arquitetura.legenda}
                titulo={`${r.arquitetura} — ${caso.titulo}`}
              />
            </>
          )}
          {caso.decisao.detalhes.length > 0 && (
            <>
              <h3 className="parte-sub">{r.decisoes}</h3>
              <div className="decisoes">
                {caso.decisao.detalhes.map((d) => (
                  <article key={d.titulo} className="decisao">
                    <h4>{d.titulo}</h4>
                    <dl>
                      <dt>{r.escolha}</dt>
                      <dd>{d.escolha}</dd>
                      <dt>{r.descartado}</dt>
                      <dd>{d.descartado}</dd>
                      <dt>{r.custo}</dt>
                      <dd>{d.custo}</dd>
                    </dl>
                  </article>
                ))}
              </div>
            </>
          )}
        </Parte>

        <Parte n="03" titulo={r.resultado} id="t-resultado">
          <p className="parte-lead forte">{caso.resultado.texto}</p>
          {caso.resultado.metricas.length > 0 && (
            <dl className="metricas">
              {caso.resultado.metricas.map((m) => (
                <div key={m.rotulo}>
                  <dt>{m.valor}</dt>
                  <dd>
                    {m.rotulo}
                    <span>
                      {[m.periodo, m.base].filter((v) => v?.trim()).join(" · ")}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          )}
          <ul className="pontos">
            {caso.resultado.itens.map((x, i) => (
              <li key={i}>{x}</li>
            ))}
          </ul>
          {caso.links && caso.links.length > 0 && (
            <p className="caso-links">
              {caso.links.map((l) => (
                <a key={l.url} href={l.url} target="_blank" rel="noreferrer">
                  {l.rotulo} <span aria-hidden="true">↗</span>
                </a>
              ))}
            </p>
          )}
        </Parte>

        {caso.aprendizado && (
          <section className="parte" aria-labelledby="t-aprendizado" data-secao>
            <h2 id="t-aprendizado" data-titulo>
              {r.aprendizado}
            </h2>
            <blockquote className="aprendizado">{caso.aprendizado}</blockquote>
          </section>
        )}

        {caso.stack.length > 0 && (
          <section className="parte" aria-labelledby="t-stack">
            <h2 id="t-stack">{r.stack}</h2>
            <ul className="stack">
              {caso.stack.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </section>
        )}

        <nav className="parte outros" aria-labelledby="t-outros">
          <h2 id="t-outros">{ui.caso.outros}</h2>
          <ul>
            {outros.map((o) => (
              <li key={o.slug}>
                <CasoLink href={`/${idioma}/casos/${o.slug}`}>{o.titulo}</CasoLink>
                <span>{o.padrao}</span>
              </li>
            ))}
          </ul>
        </nav>
      </main>

      <footer className="rodape">
        <span>
          {perfil.nome} · {perfil.titulo}
        </span>
        <VoltarLink href={destinoVolta}>{ui.caso.voltar}</VoltarLink>
      </footer>

      <Jardim />
    </>
  );
}
