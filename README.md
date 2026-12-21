# Portfólio — Juliano Andrade, Analista de IA

Site bilíngue (pt/en) em [julianoandrade.is-a.dev](https://julianoandrade.is-a.dev).

O cenário é um jardim de servidores à noite: um time de droides em pixel art
(um orquestrador com lanterna e operadores de ferramenta) liga o jardim, monta
a primeira tela e trabalha o conteúdo enquanto se lê. Todo o conteúdo é
renderizado no servidor e fica completo sem JavaScript; a animação só decora.

Os casos de empresa estão sob confidencialidade: descrevem arquitetura e
decisões, sem código proprietário, credenciais, clientes ou dados de operação.

## Stack

Next.js 16 (App Router, páginas estáticas), React, TypeScript, Canvas 2D e SVG.
Nenhuma variável de ambiente e nenhuma dependência de runtime além de Next/React.

## Rodando

```bash
npm install
npm run dev          # http://localhost:3000 → /pt
npm run build        # antes, scripts/atividade.mjs atualiza o mural do GitHub
npx tsc --noEmit && npm run lint
```

## Estrutura

| Onde | O quê |
|---|---|
| `conteudo/` | Textos em pt e en, tipados: pt e en divergentes quebram o build. Casos em problema → decisão → resultado. |
| `app/[idioma]/` | Home, páginas de caso (`casos/[slug]`) e a imagem de compartilhamento, geradas no build. |
| `components/jardim/` | O mundo (racks, LEDs, cabos), os droides, o motor de animação e as matrizes de LED interativas. |
| `components/cartao/` | Cena da imagem de compartilhamento, com o mesmo sprite do Orquestrador. |
| `scripts/atividade.mjs` | Coleta as contribuições públicas do GitHub no `prebuild`; sem rede, mantém o JSON commitado. |
| `vercel.json`, `app/api/atualizar-atividade` | Cron diário da Vercel que dispara um Deploy Hook, para o mural se atualizar sem commit. Variáveis no painel: `CRON_SECRET`, `DEPLOY_HOOK_URL`. |
| `scripts/curriculo-*.py`, `scripts/icone*.{py,mjs}` | Geram os currículos em PDF e os ícones a partir do sprite. |
| `assets/fontes/` | Italiana e Geist (SIL OFL 1.1, licenças junto) para a imagem de compartilhamento. |

## Princípios

- **Conteúdo nunca espera animação:** estados "por fazer" continuam legíveis e
  rolar rápido encerra a animação no estado final.
- **Acessível:** sem JS a página é completa; com movimento reduzido, tudo
  aparece no estado final, sem laços de animação.
- **Os droides nunca atrapalham:** o canvas não intercepta cliques e cada
  personagem fica dentro da tela, do celular em pé ao desktop.
