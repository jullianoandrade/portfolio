/**
 * Deploy diário para atualizar a Atividade (o mural do GitHub é coletado no
 * build, em `scripts/atividade.mjs`). Chamada só pelo cron da Vercel
 * (`vercel.json`), que envia `Authorization: Bearer <CRON_SECRET>`; a rota
 * dispara o Deploy Hook do projeto. Variáveis (no painel da Vercel, nunca no
 * repositório): CRON_SECRET e DEPLOY_HOOK_URL. Falta alguma → não faz nada.
 */
import { timingSafeEqual } from "node:crypto";

export const dynamic = "force-dynamic";

function autorizado(cabecalho: string | null, segredo: string): boolean {
  const esperado = Buffer.from(`Bearer ${segredo}`);
  const recebido = Buffer.from(cabecalho ?? "");
  return recebido.length === esperado.length && timingSafeEqual(recebido, esperado);
}

export async function GET(req: Request) {
  const segredo = process.env.CRON_SECRET;
  const gancho = process.env.DEPLOY_HOOK_URL;
  if (!segredo || !gancho) return Response.json({ ok: false, erro: "não configurado" }, { status: 500 });
  if (!autorizado(req.headers.get("authorization"), segredo)) return Response.json({ ok: false }, { status: 401 });

  const resp = await fetch(gancho, { method: "POST", cache: "no-store" });
  return Response.json({ ok: resp.ok }, { status: resp.ok ? 200 : 502 });
}
