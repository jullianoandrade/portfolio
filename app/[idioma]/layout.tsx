import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Italiana } from "next/font/google";
import { notFound } from "next/navigation";

import { IDIOMAS, ehIdioma, obterConteudo } from "@/conteudo";
import "../globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"], weight: ["300", "400", "500"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
// A serifa fina de luxo do mundo aprovado (modelo-escuro): só para títulos.
const italiana = Italiana({ variable: "--font-italiana", subsets: ["latin"], weight: "400" });

/**
 * Layout raiz (não existe `app/layout.tsx`): é o padrão de i18n do Next —
 * só assim o `lang` do <html> reflete o idioma da rota.
 */
export async function generateStaticParams() {
  return IDIOMAS.map((idioma) => ({ idioma }));
}

/** Endereço público do site (base das URLs absolutas das imagens de compartilhamento). */
const SITE = "https://julianoandrade.is-a.dev";

export const viewport: Viewport = {
  themeColor: "#0a0f15",
  colorScheme: "dark",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ idioma: string }>;
}): Promise<Metadata> {
  const { idioma } = await params;
  if (!ehIdioma(idioma)) return {};
  const { perfil, interface: ui } = obterConteudo(idioma);
  const titulo = `${perfil.nome} — ${perfil.titulo}`;
  return {
    // as imagens de compartilhamento (opengraph-image/twitter-image) saem com URL absoluta
    metadataBase: new URL(SITE),
    title: titulo,
    description: ui.hero.frase,
    openGraph: {
      title: titulo,
      description: ui.hero.frase,
      url: `/${idioma}`,
      siteName: perfil.nome,
      locale: idioma === "pt" ? "pt_BR" : "en_US",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: titulo,
      description: ui.hero.frase,
    },
  };
}

/**
 * Roda antes da primeira pintura e liga `espera`: a tela escura com o
 * Orquestrador (SPEC §19). Só na home (sem âncora: quem chega por um link
 * para uma seção quer a seção), só para quem chega pela primeira vez na
 * sessão e não pediu movimento reduzido. Sem JavaScript a classe não existe e
 * a página é a versão final, completa e acesa. Rede de segurança: se o motor
 * do jardim não subir em 4 s (bundle bloqueado, erro), a classe sai e a
 * página fica final — nunca uma tela escura morta. Se o sessionStorage
 * falhar, também cai na final.
 */
const ANTES_DA_PINTURA = `(function(){var d=document.documentElement;try{if(["/pt","/pt/","/en","/en/"].indexOf(location.pathname)>-1&&!location.hash&&!matchMedia("(prefers-reduced-motion: reduce)").matches&&!sessionStorage.getItem("jardim-visto")){d.classList.add("espera");setTimeout(function(){if(!window.__jardim)d.classList.remove("espera")},4000)}}catch(e){}})()`;

export default async function LayoutRaiz({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ idioma: string }>;
}) {
  const { idioma } = await params;
  if (!ehIdioma(idioma)) notFound();

  return (
    <html
      lang={idioma === "pt" ? "pt-BR" : "en"}
      className={`${geistSans.variable} ${geistMono.variable} ${italiana.variable}`}
      suppressHydrationWarning
      // o Next desliga a rolagem suave durante a troca de rota: entrar num caso abre direto no topo, sem rolar de baixo para cima
      data-scroll-behavior="smooth"
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: ANTES_DA_PINTURA }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
