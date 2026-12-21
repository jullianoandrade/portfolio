/**
 * O mundo: jardim de servidores à noite, portado de
 * `prototipos/modelo-escuro` (`buildBG` + lâmpadas dos racks). Os elementos
 * que eram de personagens reprovados (arquivo da Fonte, posto do Guarda,
 * portão da Banca) ficaram de fora; o tubo pneumático ficou.
 *
 * Coordenadas em pixels lógicos; o canvas é ampliado por CSS com
 * `image-rendering: pixelated`.
 */

export function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

interface Lampada {
  x: number;
  y: number;
  c: string;
  ph: number;
  r: number;
  a: number;
  /** Fração horizontal do rack dono (0–1): é ela que decide quando a lâmpada liga na cascata. */
  fx: number;
  /** Ordem em que acende dentro do próprio rack (0–1). */
  ord: number;
  /** Uma das raras luzes de standby, que piscam com tudo desligado. */
  standby: boolean;
}
interface Rack {
  cx: number;
  x: number;
  y: number;
  w: number;
  fx: number;
}

/**
 * Energia dos racks (SPEC §19): desligados na espera, ligados em cascata
 * rack a rack quando o feixe da lanterna passa, ligados no resto do tempo.
 * Compartilhada entre o mundo do palco e o motor do time (mesmo relógio:
 * `performance.now()` em segundos).
 */
export interface Energia {
  estado: "off" | "cascata" | "on";
  /** Instante em que a cascata chega à borda esquerda. */
  t0: number;
  /** Tempo da cascata atravessar o palco. */
  dur: number;
  /** Ping do Orquestrador (clique): origem em px da tela e instante (mesmo relógio). */
  ping?: { x: number; y: number; t0: number };
}
/** Potência (0–1) de quem está na fração horizontal `fx` do palco, no instante `T`. */
export function potencia(e: Energia, fx: number, T: number): number {
  if (e.estado === "on") return 1;
  if (e.estado === "off") return 0;
  const u = Math.max(0, Math.min(1, (T - (e.t0 + Math.max(0, Math.min(1, fx)) * e.dur)) / 0.32));
  return u * u * (3 - 2 * u);
}

export interface Mundo {
  W: number;
  H: number;
  fy: number;
  fundo: HTMLCanvasElement;
  lampadas: Lampada[];
  /** Topo dos racks próximos, para quem quiser pousar algo neles. */
  topos: [number, number][];
  racks: Rack[];
  /**
   * Celular: o piso sobe para dentro da primeira tela e a cascata é mais
   * marcada (frente de luz, clarão e luz no piso mais fortes), senão a tela
   * estreita e alta não mostra os racks ligando.
   */
  forte: boolean;
}

const TEAL = "95,179,176";
const AMBAR = "214,162,78";
const VERMELHO = "224,102,74";

export function construirMundo(W: number, H: number, alturaPiso: number, pisoMax?: number): Mundo {
  const forte = pisoMax !== undefined;
  const fy = Math.round(Math.min(H - alturaPiso, pisoMax ?? H));
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const R = rng(7);
  const lampadas: Lampada[] = [];

  const ceu = g.createLinearGradient(0, 0, 0, fy);
  ceu.addColorStop(0, "#070b10");
  ceu.addColorStop(1, "#0d141c");
  g.fillStyle = ceu;
  g.fillRect(0, 0, W, H);
  // vigas do teto
  g.fillStyle = "#0b1118";
  for (let x = -20; x < W; x += 72) g.fillRect(x, 0, 3, Math.max(0, fy - 90));
  g.fillStyle = "#0f161e";
  g.fillRect(0, 10, W, 2);

  // fileira distante de racks
  let x = -6;
  while (x < W) {
    const w = 16 + ((R() * 10) | 0);
    const h = Math.round(fy * (0.32 + R() * 0.2));
    const y = fy - h;
    g.fillStyle = "#0a1017";
    g.fillRect(x, y, w, h);
    g.fillStyle = "#0d141c";
    g.fillRect(x, y, 1, h);
    for (let j = y + 4; j < fy - 2; j += 5)
      if (R() < 0.35)
        lampadas.push({
          x: x + w - 3 - ((R() * 4) | 0),
          y: j,
          c: R() < 0.75 ? TEAL : AMBAR,
          ph: R() * 6.28,
          r: 0.5 + R() * 2,
          a: 0.35,
          fx: (x + w / 2) / W,
          ord: R(),
          standby: false,
        });
    x += w + 2 + ((R() * 8) | 0);
  }

  // racks próximos
  x = -10;
  const topos: [number, number][] = [];
  const racks: Rack[] = [];
  while (x < W) {
    const w = 24 + ((R() * 12) | 0);
    const h = Math.round(fy * (forte ? 0.5 + R() * 0.28 : 0.42 + R() * 0.3));
    const y = fy - h;
    g.fillStyle = "#0e161f";
    g.fillRect(x, y, w, h);
    g.fillStyle = "#16212c";
    g.fillRect(x, y, w, 1);
    g.fillRect(x, y, 1, h);
    g.fillStyle = "#0a1118";
    g.fillRect(x + w - 1, y, 1, h);
    g.fillStyle = "#121b25";
    g.fillRect(x + 3, y + 4, w - 6, h - 6);
    for (let j = y + 6; j < fy - 4; j += 3) {
      g.fillStyle = j % 9 === 0 ? "#0c131a" : "#101820";
      g.fillRect(x + 3, j, w - 6, 1);
    }
    const fx = (x + w / 2) / W;
    for (let j = y + 7; j < fy - 6; j += 6) {
      if (R() < 0.6)
        lampadas.push({
          x: x + w - 6,
          y: j,
          c: R() < 0.7 ? TEAL : R() < 0.8 ? AMBAR : VERMELHO,
          ph: R() * 6.28,
          r: 0.4 + R() * 3,
          a: 0.9,
          fx,
          ord: R(),
          // standby raro: uma luz âmbar em poucos racks
          standby: R() < 0.07,
        });
      if (R() < 0.3) lampadas.push({ x: x + w - 9, y: j, c: TEAL, ph: R() * 6.28, r: 1 + R() * 4, a: 0.7, fx, ord: R(), standby: false });
    }
    topos.push([x + w / 2, y]);
    racks.push({ cx: x + w / 2, x, y, w, fx });
    // no celular, racks mais juntos: três ou quatro cabem na tela
    x += w + (forte ? 6 + ((R() * 12) | 0) : 14 + ((R() * 30) | 0));
  }

  // cabos pendurados entre racks e do teto
  for (let i = 0; i < topos.length - 1; i++) {
    const [x0, y0] = topos[i];
    const [x1, y1] = topos[i + 1];
    const sag = 12 + R() * 20;
    g.fillStyle = "#16202a";
    for (let k = 0; k <= 40; k++) {
      const t = k / 40;
      g.fillRect(Math.round(lerp(x0, x1, t)), Math.round(lerp(y0, y1, t) + Math.sin(Math.PI * t) * sag), 1, 1);
    }
  }
  for (let i = 0; i < topos.length; i += 2) {
    const [x0, y0] = topos[i];
    const sag = 10 + R() * 20;
    g.fillStyle = "#121a23";
    for (let k = 0; k <= 30; k++) {
      const t = k / 30;
      g.fillRect(Math.round(lerp(x0 - 20, x0 + 6, t)), Math.round(lerp(0, y0, t) + Math.sin(Math.PI * t) * sag * 0.4), 1, 1);
    }
  }

  // piso espelhado com linhas de fuga
  const piso = g.createLinearGradient(0, fy, 0, H);
  piso.addColorStop(0, "#0e151d");
  piso.addColorStop(1, "#080c11");
  g.fillStyle = piso;
  g.fillRect(0, fy, W, H - fy);
  g.fillStyle = "#2a3747";
  g.fillRect(0, fy, W, 1);
  g.fillStyle = "#121b24";
  for (const dy of [4, 9, 16, 26, 40]) if (fy + dy < H) g.fillRect(0, fy + dy, W, 1);
  const vx = W / 2;
  const vy = fy - 70;
  g.fillStyle = "#111922";
  for (let bx = -W; bx < 2 * W; bx += 26)
    for (let yy = fy + 1; yy < H; yy++) {
      const t = (yy - vy) / (H - vy);
      g.fillRect(Math.round(lerp(vx, bx, t)), yy, 1, 1);
    }
  // reflexo dos racks no piso (tênue)
  g.save();
  g.globalAlpha = 0.14;
  g.translate(0, 2 * fy + 1);
  g.scale(1, -1);
  g.drawImage(c, 0, 0, W, fy, 0, 0, W, fy);
  g.restore();

  // tubo pneumático, descendo do teto à direita
  const px0 = Math.round(W * 0.66);
  const pe = Math.round(fy * 0.42);
  g.fillStyle = "#141d27";
  g.fillRect(px0, 0, 7, pe);
  g.fillStyle = "#22303e";
  g.fillRect(px0 + 1, 0, 1, pe);
  g.fillStyle = "#0b1117";
  g.fillRect(px0 + 6, 0, 1, pe);
  g.fillStyle = "#6b5426";
  for (let y = 8; y < pe; y += 28) g.fillRect(px0 - 1, y, 9, 2);
  g.fillStyle = "#8a6a32";
  g.fillRect(px0 - 3, pe, 13, 3);
  g.fillStyle = "#4a3a1a";
  g.fillRect(px0 - 3, pe + 3, 13, 1);

  return { W, H, fy, fundo: c, lampadas, topos, racks, forte };
}

/**
 * O palco inteiro num instante: fundo, escuridão onde os racks ainda estão
 * desligados, lâmpadas (só as raras de standby quando desligado) e, ao
 * ligar, um clarão no rack e a luz que se espalha pelo piso espelhado.
 */
export function desenharMundo(g: CanvasRenderingContext2D, m: Mundo, T: number, pot: (fx: number) => number, ping: PingMundo | null = null): number {
  g.drawImage(m.fundo, 0, 0);
  const tudo = pot(0) >= 1 && pot(1) >= 1;
  if (!tudo) {
    for (let x = 0; x < m.W; x += 3) {
      const a = 0.66 * (1 - pot(x / m.W));
      if (a < 0.004) continue;
      g.fillStyle = `rgba(4,7,11,${a.toFixed(3)})`;
      g.fillRect(x, 0, 3, m.H);
    }
  }
  // clarão do rack que acabou de ligar + a luz dele no piso
  const F = m.forte ? 1 : 0;
  g.save();
  g.globalCompositeOperation = "lighter";
  if (!tudo && F) frenteDaCascata(g, m, pot);
  for (const r of m.racks) {
    const p = tudo ? 1 : pot(r.fx);
    if (p <= 0) continue;
    const flash = p < 1 ? 4 * p * (1 - p) : 0;
    if (flash > 0.01) {
      g.fillStyle = `rgba(150,205,200,${((0.1 + 0.12 * F) * flash).toFixed(3)})`;
      g.fillRect(r.x, r.y, r.w, m.fy - r.y);
    }
    const a = (0.07 + 0.05 * F) * p + (0.3 + 0.25 * F) * flash;
    const rx = r.w * (1.3 + 0.9 * flash + 0.8 * F);
    g.save();
    g.translate(r.cx, m.fy + 3);
    g.scale(1, 0.16);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    gr.addColorStop(0, `rgba(120,190,180,${a.toFixed(3)})`);
    gr.addColorStop(1, "rgba(120,190,180,0)");
    g.fillStyle = gr;
    g.fillRect(-rx, -rx, rx * 2, rx * 2);
    g.restore();
  }
  g.restore();
  desenharLampadas(g, m, T, tudo ? null : pot);
  return ping ? desenharPing(g, m, ping) : 0;
}

/** Onda do ping, em px do canvas do mundo: origem, escala (px do canvas por px da tela) e idade em segundos. */
export interface PingMundo {
  cx: number;
  cy: number;
  k: number;
  age: number;
}
/** Velocidade da onda (px da tela por segundo) e quanto cada LED fica aceso depois que ela passa. */
export const VEL_PING = 1100;
export const DUR_PING = 1.2;
/**
 * Ping de rede: cada LED acende quando a onda o alcança (pela distância até o
 * Orquestrador) e volta ao normal em ~1,2 s. Tons pálidos, nunca saturados.
 * Devolve quantos LEDs estão acesos pelo ping neste quadro.
 */
function desenharPing(g: CanvasRenderingContext2D, m: Mundo, p: PingMundo): number {
  const v = VEL_PING * p.k;
  let n = 0;
  g.save();
  g.globalCompositeOperation = "lighter";
  for (const l of m.lampadas) {
    const d = Math.hypot(l.x - p.cx, l.y - p.cy);
    const idade = p.age - d / v;
    if (idade < 0 || idade > DUR_PING) continue;
    const b = Math.exp(-idade * 3.6) * Math.min(1, idade / 0.05);
    if (b < 0.03) continue;
    n++;
    g.fillStyle = `rgba(200,232,228,${(0.8 * b).toFixed(3)})`;
    g.fillRect(l.x, l.y, 1, 1);
    g.fillStyle = `rgba(150,205,200,${(0.26 * b).toFixed(3)})`;
    g.fillRect(l.x - 1, l.y - 1, 3, 3);
  }
  g.restore();
  return n;
}

/**
 * Celular: a frente da cascata é uma faixa vertical de luz fria que atravessa
 * o palco e se derrama no piso — lê-se de longe, numa tela pequena. Tons
 * pálidos (nunca saturados).
 */
function frenteDaCascata(g: CanvasRenderingContext2D, m: Mundo, pot: (fx: number) => number) {
  // acha a fração do palco em que a energia está chegando agora (a ponta da frente)
  let fx = -1;
  for (let i = 40; i >= 0; i--) {
    const p = pot(i / 40);
    if (p > 0 && p < 1) {
      fx = i / 40;
      break;
    }
  }
  if (fx < 0) return;
  const x = fx * m.W;
  const larg = m.W * 0.22;
  const gr = g.createLinearGradient(x - larg, 0, x + larg * 0.4, 0);
  gr.addColorStop(0, "rgba(150,205,200,0)");
  gr.addColorStop(0.75, "rgba(170,215,210,.16)");
  gr.addColorStop(1, "rgba(150,205,200,0)");
  g.fillStyle = gr;
  // a faixa nasce suave no alto e fica plena perto do piso
  const y0 = m.fy * 0.12, passo = 3;
  for (let y = y0; y < m.fy; y += passo) {
    const u = Math.min(1, (y - y0) / (m.fy * 0.35));
    g.globalAlpha = u * u * (3 - 2 * u);
    g.fillRect(x - larg, y, larg * 1.4, passo);
  }
  g.globalAlpha = 1;
  // a luz da frente no piso espelhado, uma elipse larga
  g.save();
  g.translate(x, m.fy + 4);
  g.scale(1, 0.22);
  const rx = m.W * 0.45;
  const gp = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  gp.addColorStop(0, "rgba(160,210,205,.34)");
  gp.addColorStop(1, "rgba(160,210,205,0)");
  g.fillStyle = gp;
  g.fillRect(-rx, -rx, rx * 2, rx * 2);
  g.restore();
}

/** Lâmpadas dos racks (e o reflexo delas no piso), no instante T em segundos. */
export function desenharLampadas(g: CanvasRenderingContext2D, m: Mundo, T: number, pot: ((fx: number) => number) | null = null) {
  for (const l of m.lampadas) {
    const p = pot ? pot(l.fx) : 1;
    if (p <= 0) {
      // desligado: só as raras luzes de standby, piscando devagar
      if (l.standby && (T * 0.23 + l.ph) % 1 < 0.08) {
        g.fillStyle = `rgba(${AMBAR},.55)`;
        g.fillRect(l.x, l.y, 1, 1);
      }
      continue;
    }
    if (p < 1 && l.ord > p) continue;
    if (p < 1 && l.ord > p - 0.25) {
      // acabou de acender: um piscar claro (no celular, maior, com o reflexo no piso)
      if (m.forte) {
        g.fillStyle = "rgba(200,230,225,.3)";
        g.fillRect(l.x - 2, l.y - 1, 5, 3);
        const ry = 2 * m.fy - l.y + 1;
        if (ry < m.H) g.fillRect(l.x - 1, ry, 3, 1);
      }
      g.fillStyle = "rgba(230,245,240,.9)";
      g.fillRect(l.x, l.y, 1, 1);
      g.fillStyle = `rgba(${l.c},.25)`;
      g.fillRect(l.x - 1, l.y - 1, 3, 3);
      continue;
    }
    const v = Math.sin(T * l.r + l.ph);
    if (v < -0.2) continue;
    const forte = v > 0.6;
    g.fillStyle = `rgba(${l.c},${l.a * (forte ? 1 : 0.55)})`;
    g.fillRect(l.x, l.y, 1, 1);
    if (forte) {
      g.fillStyle = `rgba(${l.c},.16)`;
      g.fillRect(l.x - 1, l.y - 1, 3, 3);
      const ry = 2 * m.fy - l.y + 1;
      if (ry < m.H) {
        g.fillStyle = `rgba(${l.c},.18)`;
        g.fillRect(l.x, ry, 1, 1);
      }
    }
  }
}
