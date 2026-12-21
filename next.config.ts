import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Sem cacheComponents: este site não tem dado dinâmico, e o recurso é
  // incompatível com `dynamicParams = false` — que é o que faz slug
  // inexistente responder 404 de verdade em vez de 200 com cara de erro.

  // A raiz não tem conteúdo próprio: o idioma é sempre o primeiro segmento.
  // Redirect em config em vez de middleware — não custa runtime por requisição.
  async redirects() {
    return [
      { source: "/", destination: "/pt", permanent: false },
      // nomes antigos dos currículos (links já compartilhados continuam funcionando)
      { source: "/Juliano-Andrade-Engenheiro-de-IA.pdf", destination: "/Juliano-Andrade-Analista-de-IA.pdf", permanent: true },
      { source: "/Juliano-Andrade-Curriculo.pdf", destination: "/Juliano-Andrade-Analista-de-IA.pdf", permanent: true },
      { source: "/Juliano-Andrade-AI-Engineer.pdf", destination: "/Juliano-Andrade-AI-Analyst.pdf", permanent: true },
      { source: "/Juliano-Andrade-Resume.pdf", destination: "/Juliano-Andrade-AI-Analyst.pdf", permanent: true },
    ];
  },

  // aberto direto (sem o atributo download), o PDF sugere o mesmo nome ao salvar
  async headers() {
    return [
      {
        source: "/Juliano-Andrade-Analista-de-IA.pdf",
        headers: [{ key: "Content-Disposition", value: 'inline; filename="Juliano Andrade - Analista de IA.pdf"' }],
      },
      {
        source: "/Juliano-Andrade-AI-Analyst.pdf",
        headers: [{ key: "Content-Disposition", value: 'inline; filename="Juliano Andrade - AI Analyst.pdf"' }],
      },
    ];
  },

  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
