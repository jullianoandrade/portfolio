import { ALTURA, LARGURA } from "@/components/cartao/cena";

import Imagem from "./opengraph-image";

/** A mesma imagem do Open Graph, para o cartão grande do X/Twitter. */
export const alt = "Juliano Andrade — Analista de IA · AI Analyst";
export const size = { width: LARGURA, height: ALTURA };
export const contentType = "image/png";
export const dynamic = "force-static";
export const dynamicParams = false;

export { generateStaticParams } from "./opengraph-image";
export default Imagem;
