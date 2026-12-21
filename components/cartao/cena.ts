/**
 * A cena da imagem de compartilhamento (Open Graph / Twitter): o jardim de
 * servidores à noite e o Orquestrador com a lanterna, em SVG puro — o mesmo
 * sprite do site (`buildGuide`), ampliado sem suavizar. Roda no build (rota
 * `opengraph-image`), sem rede: nada aqui busca fonte nem imagem de fora.
 */
import { C, buildGuide, hash, recordPix, visorGrid } from "@/components/jardim/droides";

export const LARGURA = 1200;
export const ALTURA = 630;

/** Onde o Orquestrador fica e em que escala (px por pixel lógico). */
const GUIA = { x: 905, y: 282, k: 7 };
const PISO = 498;

const r = (x: number, y: number, w: number, h: number, cor: string, a = 1) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${cor}"${a < 1 ? ` fill-opacity="${a.toFixed(3)}"` : ""}/>`;

/** Racks ao fundo: painéis escuros com LEDs raros, frios e baixos (pouca saturação). */
function racks(): string {
  const out: string[] = [];
  const cols = [
    { x: 598, w: 86, topo: 214 },
    { x: 700, w: 92, topo: 176 },
    { x: 808, w: 92, topo: 150 },
    { x: 1004, w: 92, topo: 164 },
    { x: 1112, w: 86, topo: 204 },
  ];
  cols.forEach((c, i) => {
    out.push(r(c.x, c.topo, c.w, PISO - c.topo, "#0f171f"));
    out.push(`<rect x="${c.x + 0.5}" y="${c.topo + 0.5}" width="${c.w - 1}" height="${PISO - c.topo - 1}" fill="none" stroke="#1d2935"/>`);
    for (let y = c.topo + 12, u = 0; y < PISO - 12; y += 18, u++) {
      out.push(r(c.x + 8, y + 15, c.w - 16, 1, "#16212b"));
      const h = hash(i * 31 + u * 7.3);
      const cor = h > 0.9 ? C.work : h > 0.8 ? C.ok : C.pens;
      const a = h > 0.8 ? 0.55 : 0.18 + 0.25 * hash(i * 13 + u);
      out.push(r(c.x + c.w - 18, y + 6, 3, 3, cor, a));
      if (hash(i * 5 + u * 2.1) > 0.55) out.push(r(c.x + c.w - 26, y + 6, 3, 3, C.pens, 0.14));
    }
  });
  return out.join("");
}

/** O Orquestrador: lanterna erguida, visor pensando, voltado para o nome. */
function orquestrador(): { svg: string; lanterna: [number, number]; visor: [number, number] } {
  const face = -1;
  const spr = buildGuide({ x: 0, y: 0, arm: 0.55, vp: visorGrid("pens", 1.4, 0), state: "pens", t: 1.4, spd: 0.35, crest: 1 });
  const pix = recordPix(spr, 0.6, face);
  const { k } = GUIA;
  const svg = pix.map((p) => r(GUIA.x + p.x * k, GUIA.y + p.y * k, k, k, p.c)).join("");
  // âncora da lanterna no sprite (sem inclinação relevante na altura dela)
  const [lx, ly] = spr.A.lantern;
  const [vx, vy] = spr.A.visor;
  return {
    svg,
    lanterna: [GUIA.x + face * lx * k + k / 2, GUIA.y + ly * k],
    visor: [GUIA.x + face * vx * k + k / 2, GUIA.y + vy * k + k / 2],
  };
}

/** Rastro de dados: bits que caem do propulsor e se apagam. */
function rastro(): string {
  const { x, y, k } = GUIA;
  const out: string[] = [];
  for (let i = 0; i < 30; i++) {
    // denso perto do bocal, abrindo e apagando para baixo
    const q = Math.pow(i / 30, 1.6);
    const px = x + Math.round((hash(i * 3.1) - 0.5) * 4 * (1 + q * 4)) * k * 0.5 + k * 0.5;
    const py = y + (15.5 + q * 20 + hash(i * 7.7) * 1.5) * k;
    const cor = q < 0.3 ? "#f6c27a" : q < 0.65 ? "#d08448" : "#8a5632";
    out.push(r(Math.round(px), Math.round(py), k * 0.6, k * 0.6, cor, 0.85 - q * 0.6));
  }
  return out.join("");
}

/** SVG da cena inteira (sem texto: o texto vem por cima, no ImageResponse). */
export function cenaSvg(): string {
  const g = orquestrador();
  const [lx, ly] = g.lanterna;
  const corpo = racks();
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${LARGURA}" height="${ALTURA}" viewBox="0 0 ${LARGURA} ${ALTURA}">
<defs>
  <linearGradient id="ceu" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#0c131b"/><stop offset="1" stop-color="#090d13"/>
  </linearGradient>
  <linearGradient id="veu" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#0a0f15" stop-opacity="1"/>
    <stop offset="0.42" stop-color="#0a0f15" stop-opacity="0.92"/>
    <stop offset="0.6" stop-color="#0a0f15" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="reflexo" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#000" stop-opacity="0.78"/>
    <stop offset="0.5" stop-color="#000" stop-opacity="1"/>
  </linearGradient>
  <radialGradient id="luz" cx="${lx}" cy="${ly}" r="300" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="rgb(255,196,112)" stop-opacity="0.4"/>
    <stop offset="0.25" stop-color="rgb(255,196,112)" stop-opacity="0.12"/>
    <stop offset="1" stop-color="rgb(255,196,112)" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="poca" cx="${lx}" cy="${PISO + 6}" r="220" gradientUnits="userSpaceOnUse" gradientTransform="translate(0 ${PISO + 6}) scale(1 0.22) translate(0 ${-(PISO + 6)})">
    <stop offset="0" stop-color="rgb(255,196,112)" stop-opacity="0.3"/>
    <stop offset="1" stop-color="rgb(255,196,112)" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="visor" cx="${g.visor[0]}" cy="${g.visor[1]}" r="46" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="rgb(143,196,220)" stop-opacity="0.32"/>
    <stop offset="1" stop-color="rgb(143,196,220)" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="nucleo" cx="${lx}" cy="${ly}" r="34" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="rgb(255,236,190)" stop-opacity="0.55"/>
    <stop offset="1" stop-color="rgb(255,196,112)" stop-opacity="0"/>
  </radialGradient>
</defs>
<rect width="${LARGURA}" height="${ALTURA}" fill="url(#ceu)"/>
${corpo}
<g transform="translate(0 ${2 * PISO}) scale(1 -1)" opacity="0.16">${corpo}</g>
<rect x="0" y="${PISO}" width="${LARGURA}" height="${ALTURA - PISO}" fill="url(#reflexo)" opacity="0.55"/>
${r(0, PISO, LARGURA, 1, "#1f2b37")}
<rect width="${LARGURA}" height="${ALTURA}" fill="url(#veu)"/>
<rect width="${LARGURA}" height="${ALTURA}" fill="url(#luz)"/>
<rect x="0" y="${PISO - 60}" width="${LARGURA}" height="140" fill="url(#poca)"/>
${rastro()}
${g.svg}
<rect width="${LARGURA}" height="${ALTURA}" fill="url(#nucleo)"/>
<rect width="${LARGURA}" height="${ALTURA}" fill="url(#visor)"/>
</svg>`;
}
