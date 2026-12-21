#!/usr/bin/env node
/**
 * Coleta as contribuições públicas do GitHub e grava `conteudo/atividade.json`.
 *
 * Roda antes do build (`prebuild`), mas o build NUNCA depende dele: se a rede
 * falhar, o HTML vier em outro formato ou os dados parecerem errados, o
 * script avisa e sai com código 0 mantendo o último JSON commitado.
 *
 * Fonte: a página pública do perfil (`/users/<usuário>/contributions`), a
 * mesma que desenha o mural no github.com — sem token, sem API paga.
 * O arquivo só é reescrito quando os dias mudam, para o build não sujar o
 * repositório à toa.
 *
 * Uso: node scripts/atividade.mjs [--forcar]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const ARQUIVO = join(RAIZ, "conteudo", "atividade.json");
const USUARIO = "jullianoandrade";
const TEMPO_LIMITE_MS = 10_000;

function avisar(msg) {
  console.warn(`[atividade] ${msg} — mantendo o JSON atual.`);
  process.exit(0);
}

/** Extrai os dias do HTML do mural. Exportado para teste manual. */
export function extrairDias(html) {
  const dias = new Map(); // id -> {d, l}
  for (const m of html.matchAll(/<td[^>]*?data-date="(\d{4}-\d{2}-\d{2})"[^>]*?>/g)) {
    const tag = m[0];
    const id = /id="([^"]+)"/.exec(tag)?.[1];
    const nivel = /data-level="(\d)"/.exec(tag)?.[1];
    if (!id || nivel === undefined) continue;
    dias.set(id, { d: m[1], l: Number(nivel) });
  }
  const contagem = new Map(); // id -> n
  for (const m of html.matchAll(/<tool-tip[^>]*?for="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
    const texto = m[2].trim();
    const n = /^No contributions/i.test(texto) ? 0 : Number((/^([\d,]+) contributions?/i.exec(texto)?.[1] ?? "").replace(/,/g, ""));
    if (Number.isFinite(n)) contagem.set(m[1], n);
  }
  const saida = [];
  for (const [id, dia] of dias) {
    const n = contagem.get(id);
    if (n === undefined) return null; // formato mudou: melhor não gravar nada
    saida.push({ d: dia.d, n, l: Math.min(4, Math.max(0, dia.l)) });
  }
  saida.sort((a, b) => a.d.localeCompare(b.d));
  return saida;
}

async function principal() {
  const forcar = process.argv.includes("--forcar");
  let html;
  try {
    const resp = await fetch(`https://github.com/users/${USUARIO}/contributions`, {
      headers: { "User-Agent": "portfolio-build (atividade.mjs)", Accept: "text/html" },
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    });
    if (!resp.ok) return avisar(`GitHub respondeu ${resp.status}`);
    html = await resp.text();
  } catch (e) {
    return avisar(`sem rede ou tempo esgotado (${e?.name ?? e})`);
  }

  const dias = extrairDias(html);
  if (!dias || dias.length < 300 || dias.length > 380) {
    return avisar(`formato inesperado (${dias ? dias.length : "nenhum"} dias)`);
  }

  let atual = null;
  try {
    atual = JSON.parse(readFileSync(ARQUIVO, "utf8"));
  } catch {
    /* primeira coleta */
  }
  if (!forcar && atual && JSON.stringify(atual.dias) === JSON.stringify(dias)) {
    console.log("[atividade] sem mudança desde a última coleta.");
    return;
  }

  const total = dias.reduce((s, d) => s + d.n, 0);
  const dados = {
    usuario: USUARIO,
    coletadoEm: new Date().toISOString().slice(0, 10),
    total,
    dias,
  };
  writeFileSync(ARQUIVO, JSON.stringify(dados) + "\n");
  console.log(`[atividade] ${dias.length} dias, ${total} contribuições gravadas em conteudo/atividade.json.`);
}

principal().catch((e) => avisar(`erro inesperado: ${e?.message ?? e}`));
