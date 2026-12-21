import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

import { ALTURA, LARGURA, cenaSvg } from "@/components/cartao/cena";
import { IDIOMAS, ehIdioma, obterConteudo } from "@/conteudo";

/**
 * O alt é bilíngue de propósito: o arquivo de convenção exporta um alt fixo, e
 * os dois títulos juntos servem às duas versões.
 *
 * Imagem de compartilhamento (1200×630) por idioma, gerada no build: o jardim
 * à noite, o nome, o título e o Orquestrador com a lanterna. Fontes: as mesmas
 * do site — a Italiana (serifa de exibição) no nome e no título, a Geist (corpo)
 * na linha pequena —, lidas de `assets/fontes` no build (nada é buscado na rede).
 */
export const alt = "Juliano Andrade — Analista de IA · AI Analyst";
export const size = { width: LARGURA, height: ALTURA };
export const contentType = "image/png";
export const dynamic = "force-static";
/** Só pt e en: outro idioma é 404, como a página. */
export const dynamicParams = false;

export function generateStaticParams() {
  return IDIOMAS.map((idioma) => ({ idioma }));
}

export default async function Imagem({ params }: { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params;
  const { perfil } = obterConteudo(ehIdioma(idioma) ? idioma : "pt");
  const [nome, ...sobrenome] = perfil.nome.split(" ");
  const cena = `data:image/svg+xml;base64,${Buffer.from(cenaSvg()).toString("base64")}`;
  const [italiana, geist] = await Promise.all(
    ["Italiana-Regular.ttf", "Geist-Regular.ttf"].map((f) => readFile(join(process.cwd(), "assets", "fontes", f))),
  );

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#0a0f15" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse não usa next/image */}
        <img src={cena} width={LARGURA} height={ALTURA} alt="" style={{ position: "absolute", left: 0, top: 0 }} />
        <div
          style={{
            position: "absolute",
            left: 84,
            top: 150,
            display: "flex",
            flexDirection: "column",
            color: "#e8e1d1",
            fontFamily: "Italiana",
          }}
        >
          <div style={{ fontSize: 116, lineHeight: 1, letterSpacing: -0.5 }}>{nome}</div>
          <div style={{ fontSize: 116, lineHeight: 1.04, letterSpacing: -0.5 }}>{sobrenome.join(" ")}</div>
          <div style={{ width: 72, height: 3, background: "#c9a45c", marginTop: 40, marginBottom: 28 }} />
          <div style={{ fontSize: 52, color: "#ecd093" }}>{perfil.titulo}</div>
          <div style={{ fontFamily: "Geist", fontSize: 28, color: "#8a949e", marginTop: 26 }}>julianoandrade.is-a.dev</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Italiana", data: italiana, weight: 400, style: "normal" },
        { name: "Geist", data: geist, weight: 400, style: "normal" },
      ],
    },
  );
}
