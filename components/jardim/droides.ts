/**
 * Os droides do jardim — porte fiel de `prototipos/folha-raca-v2` (aprovado):
 * corpo marfim com juntas de cobre, visor de status (pensando / trabalhando /
 * ok), propulsor de dados (o jato é o rastro de bits), orquestrador com a
 * lanterna e operadores com um módulo de ferramenta (chave, rolo, caixa).
 *
 * Única mudança deliberada, a pendência conhecida: silhuetas um pouco mais
 * simples para ler em 1× — a aleta de popa do operador virou um toco curto,
 * a crista do guia perdeu uma fileira e as aletas de baixo do guia (que
 * pareciam pernas) viraram uma aleta só, curta, presa no colar.
 *
 * Tudo em pixels lógicos; o `Painter` amplia por `k` sem suavizar.
 */

export const C = {
  O: "#1b110a",
  iv: ["#fff8e4", "#eadcbb", "#c4b38b", "#85755a"],
  cu: ["#f4bb86", "#d08448", "#9a5a2e", "#5c3217"],
  hous: "#0d0907",
  ink: "#54402f",
  inkH: "#9a7b62",
  boxH: "#b4cbc0",
  box: "#86a498",
  boxS: "#58766b",
  wax: "#c4503a",
  glass: "#ffcf6e",
  glassH: "#ffe9a8",
  core: "#fffbe6",
  pens: "#8fc4dc",
  work: "#ffc25c",
  ok: "#93e0aa",
  flame: ["#fff3cf", "#ffc468", "#e0833a"],
};
export const GLOW = {
  pens: "143,196,220",
  work: "255,194,92",
  ok: "147,224,170",
  lant: "255,196,112",
  jet: "255,170,80",
};
export type Estado = "pens" | "work" | "ok";
export type Ferramenta = "wrench" | "roller" | "box";

export const hash = (n: number) => {
  n = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return n - Math.floor(n);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const smooth = (a: number, b: number, t: number) => {
  t = clamp((t - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const hex = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const mixHex = (a: string, b: string, t: number) => {
  const A = hex(a);
  const B = hex(b);
  return "#" + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, "0")).join("");
};
const pick = (set: string[], l: number) => (l > 0.56 ? set[0] : l > -0.12 ? set[1] : l > -0.55 ? set[2] : set[3]);

/* ---------- pintor: pixels lógicos alinhados à grade ---------- */
export class Painter {
  /** Caixa (px do canvas) do que foi pintado desde `medir()`: o QA confere que todo droide cabe na tela. */
  caixa: [number, number, number, number] | null = null;
  private medindo = false;
  /** Opacidade geral do que for pintado (o guia recua sobre o texto no celular). */
  alfa = 1;
  constructor(
    public ctx: CanvasRenderingContext2D,
    public k: number,
  ) {}
  medir() {
    this.caixa = null;
    this.medindo = true;
  }
  parar() {
    this.medindo = false;
    return this.caixa;
  }
  r(x: number, y: number, w: number, h: number, c: string, a = 1) {
    const k = this.k;
    const x0 = Math.round(x * k), y0 = Math.round(y * k), x1 = Math.round((x + w) * k), y1 = Math.round((y + h) * k);
    if (this.medindo) {
      const b = this.caixa;
      this.caixa = b ? [Math.min(b[0], x0), Math.min(b[1], y0), Math.max(b[2], x1), Math.max(b[3], y1)] : [x0, y0, x1, y1];
    }
    this.ctx.globalAlpha = a * this.alfa;
    this.ctx.fillStyle = c;
    this.ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    this.ctx.globalAlpha = 1;
  }
  glow(x: number, y: number, rad: number, rgb: string, a: number) {
    const c = this.ctx, k = this.k;
    c.save();
    c.globalCompositeOperation = "lighter";
    const g = c.createRadialGradient(x * k, y * k, 0, x * k, y * k, rad * k);
    g.addColorStop(0, `rgba(${rgb},${a * this.alfa})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g;
    c.fillRect((x - rad) * k, (y - rad) * k, rad * 2 * k, rad * 2 * k);
    c.restore();
  }
  cone(x: number, y: number, ang: number, len: number, half: number, rgb: string, a: number) {
    const c = this.ctx, k = this.k;
    c.save();
    c.globalCompositeOperation = "lighter";
    if ("filter" in c) c.filter = `blur(${(1.2 * k).toFixed(1)}px)`;
    for (const [sh, al] of [[1, 0.5], [0.64, 0.4], [0.34, 0.34]]) {
      const h = half * sh, a1 = ang - h, a2 = ang + h;
      const g = c.createLinearGradient(x * k, y * k, (x + Math.cos(ang) * len) * k, (y + Math.sin(ang) * len) * k);
      g.addColorStop(0, `rgba(${rgb},${a * al * this.alfa})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x * k, y * k);
      c.lineTo((x + Math.cos(a1) * len) * k, (y + Math.sin(a1) * len) * k);
      c.lineTo((x + Math.cos(a2) * len) * k, (y + Math.sin(a2) * len) * k);
      c.closePath();
      c.fill();
    }
    c.restore();
  }
}

/* ---------- grade de sprite (cada célula = 1 pixel lógico) ---------- */
const GW = 52, GH = 52, GOX = 26, GOY = 28;
class Grid {
  c: (string | null)[] = new Array(GW * GH).fill(null);
  s(x: number, y: number, col: string | null) {
    x = Math.round(x) + GOX;
    y = Math.round(y) + GOY;
    if (col && x >= 0 && y >= 0 && x < GW && y < GH) this.c[y * GW + x] = col;
  }
  rect(x: number, y: number, w: number, h: number, col: string) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.s(x + i, y + j, col);
  }
  line(x0: number, y0: number, x1: number, y1: number, col: string) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
    for (let i = 0; i <= n; i++) this.s(lerp(x0, x1, i / n), lerp(y0, y1, i / n), col);
  }
  outline() {
    const add: number[] = [];
    for (let y = 0; y < GH; y++)
      for (let x = 0; x < GW; x++) {
        if (this.c[y * GW + x]) continue;
        if (
          (x > 0 && this.c[y * GW + x - 1]) ||
          (x < GW - 1 && this.c[y * GW + x + 1]) ||
          (y > 0 && this.c[(y - 1) * GW + x]) ||
          (y < GH - 1 && this.c[(y + 1) * GW + x])
        )
          add.push(y * GW + x);
      }
    for (const i of add) this.c[i] = C.O;
  }
}

/* ---------- visor: faixa 5×3 de LED ---------- */
type Visor = ([string, number] | undefined)[][];
const pingpong = (p: number) => (p < 0.5 ? p * 2 : (1 - p) * 2);
export function visorGrid(state: Estado, t: number, age: number): Visor {
  const v: Visor = [[], [], []];
  if (state === "pens") {
    const col = C.pens;
    for (let i = 0; i < 5; i++) v[1][i] = [col, 0.2];
    const ph = (t / 3.0) % 1, pos = Math.min(4, Math.floor(pingpong(ph) * 5)), dir = ph < 0.5 ? -1 : 1;
    v[1][pos] = [col, 1];
    v[0][pos] = [col, 0.2];
    v[2][pos] = [col, 0.2];
    const q = pos + dir;
    if (q >= 0 && q < 5) v[1][q] = [col, 0.5];
  } else if (state === "work") {
    const tk = Math.floor(t * 12);
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 5; i++) {
        const wave = Math.sin(t * 21 - i * 1.3 + j * 2.1) * 0.5 + 0.5;
        v[j][i] = [C.work, j === 1 ? 0.8 + 0.2 * wave : hash(tk * 3.7 + i * 5 + j) > 0.3 ? 0.3 + 0.6 * wave : 0.12];
      }
  } else {
    for (let i = 0; i < 5; i++) {
      v[0][i] = [C.ok, 0.16];
      v[1][i] = [C.ok, 0.9];
      v[2][i] = [C.ok, 0.16];
    }
    if (age < 0.75) {
      const f = age < 0.5 ? 1 : 1 - (age - 0.5) / 0.25, hi = mixHex(C.ok, "#ffffff", 0.6);
      for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) v[j][i] = [C.ok, 0.1];
      for (const [i, j] of [[1, 1], [2, 2], [3, 1], [4, 0]]) v[j][i] = [f > 0.5 ? hi : C.ok, 1];
      if (f < 1) for (let i = 0; i < 5; i++) v[1][i] = [C.ok, Math.max(v[1][i]![1], 0.9 * (1 - f))];
    }
  }
  return v;
}
export function glowAlpha(state: Estado, t: number, age: number) {
  if (state === "pens") return 0.1;
  if (state === "work") return 0.22 + 0.1 * hash(Math.floor(t * 15));
  return age < 0.6 ? 0.36 - age * 0.3 : 0.17;
}

export interface OpcoesDroide {
  x: number;
  y: number;
  lean?: number;
  face?: 1 | -1;
  vp?: Visor | null;
  state?: Estado;
  t?: number;
  age?: number;
  look?: { x: number; y: number };
  spd?: number;
  /** Pousado: propulsor desligado, sem chama. */
  rest?: boolean;
  tool?: Ferramenta;
  sw?: number;
  roll?: number;
  bx?: number;
  by?: number;
  /** O que o operador de carga leva: caixa (padrão), quadro ou ficha. */
  carga?: "caixa" | "quadro" | "ficha";
  /** Acabou de soltar a carga: só o garfo. */
  vazio?: boolean;
  arm?: number;
  sway?: number;
  crest?: number;
}
type Ancoras = Record<string, [number, number]>;
interface Sprite {
  G: Grid;
  A: Ancoras;
}

/* Operador: ~19 px; corpo gordinho com base de cobre; um módulo de ferramenta. */
export function buildOp(o: OpcoesDroide): Sprite {
  const G = new Grid(), A: Ancoras = {};
  const rx = 6.9, ry = 6.1, cy = 0.5;
  for (let y = -6; y <= 7; y++)
    for (let x = -8; x <= 8; x++) {
      const dx = x / rx, dy = (y - cy) / ry;
      if (Math.pow(Math.abs(dx), 3.3) + Math.pow(Math.abs(dy), 3.0) > 1) continue;
      const l = -(dx * 0.5 + dy * 0.8);
      G.s(x, y, y >= 4 ? pick(C.cu, l + 0.4) : y === 3 ? C.iv[3] : pick(C.iv, l));
    }
  G.rect(-5, -3, 1, 5, C.iv[2]);
  G.s(-4, -3, C.iv[3]);
  G.s(-4, 1, C.iv[3]);
  const lx = o.look?.x ?? 0, ly = o.look?.y ?? 0, hx = -1 + lx, hy = -4 + ly;
  G.rect(hx, hy, 7, 5, C.hous);
  if (o.vp)
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 5; i++) {
        const e = o.vp[j][i];
        if (e) G.s(hx + 1 + i, hy + 1 + j, mixHex(C.hous, e[0], e[1]));
      }
  A.visor = [hx + 3, hy + 2];
  // antena (uma fileira mais curta) e aleta de popa simplificada: um toco
  G.rect(-3, -8, 1, 3, C.cu[1]);
  G.s(-3, -9, C.cu[0]);
  G.s(-2, -9, C.cu[0]);
  G.s(-7, -1, C.cu[1]);
  G.s(-8, -1, C.cu[2]);
  G.s(-7, 0, C.cu[2]);
  // propulsor
  G.rect(-3, 7, 5, 1, C.cu[2]);
  G.rect(-2, 8, 3, 1, C.cu[1]);
  G.rect(-2, 9, 3, 1, C.cu[3]);
  A.noz = [-1, 10];
  if (o.tool === "wrench") {
    const sw = o.sw ?? 0, phi = (lerp(66, 16, sw) * Math.PI) / 180, H = [9, 2];
    G.line(6, 3, 9, 2, C.cu[2]);
    G.line(6, 4, 9, 3, C.cu[1]);
    const L = 6, tx = H[0] + Math.cos(phi) * L, ty = H[1] - Math.sin(phi) * L;
    G.s(8, 2, C.cu[0]);
    G.s(9, 2, C.cu[0]);
    G.line(H[0], H[1], tx, ty, C.cu[1]);
    const X = Math.round(tx), Y = Math.round(ty);
    if (phi > 0.75) {
      G.rect(X - 1, Y, 4, 2, C.cu[0]);
      G.s(X - 1, Y - 1, C.cu[0]);
      G.s(X + 2, Y - 1, C.cu[0]);
      G.s(X - 1, Y + 1, C.cu[1]);
      G.s(X + 2, Y + 1, C.cu[1]);
    } else {
      G.rect(X - 1, Y - 1, 2, 4, C.cu[0]);
      G.s(X + 1, Y - 1, C.cu[0]);
      G.s(X + 1, Y + 2, C.cu[0]);
    }
    if (sw > 0.92) {
      G.s(X + 3, Y, C.iv[0]);
      G.s(X + 4, Y + 2, C.flame[1]);
      G.s(X + 3, Y - 2, C.flame[1]);
    }
    A.tip = [X + 1, Y + 1];
  } else if (o.tool === "roller") {
    G.line(6, 4, 9, 8, C.cu[2]);
    G.line(7, 4, 10, 8, C.cu[1]);
    G.rect(9, 8, 2, 2, C.cu[0]);
    G.rect(10, 6, 1, 7, C.cu[1]);
    const ph = ((Math.floor(o.roll ?? 0) % 4) + 4) % 4;
    G.rect(11, 6, 4, 1, C.cu[0]);
    G.rect(11, 12, 4, 1, C.cu[2]);
    G.rect(11, 7, 4, 5, C.ink);
    G.rect(11 + ph, 7, 1, 5, C.inkH);
    G.rect(11, 11, 4, 1, C.cu[3]);
    A.tip = [12.5, 9.5];
  } else if (o.tool === "box") {
    const bx = o.bx ?? 0, by = o.by ?? 0;
    G.rect(4, 4, 2, 3, C.cu[1]);
    G.rect(5, 5, 8, 1, C.cu[1]);
    G.rect(5, 6, 8, 1, C.cu[2]);
    G.rect(5, 6, 1, 4, C.cu[1]);
    G.rect(12, 6, 1, 4, C.cu[2]);
    const X = 6 + bx, Y = 7 + by;
    if (o.vazio) {
      // soltou a carga: o garfo fica vazio
    } else if (o.carga === "quadro") {
      G.rect(X, Y - 1, 6, 6, C.cu[2]);
      G.rect(X + 1, Y, 4, 4, C.hous);
      G.rect(X + 2, Y + 1, 2, 2, C.iv[2]);
      G.s(X + 2, Y + 3, C.iv[3]);
      G.s(X + 3, Y + 3, C.iv[3]);
      G.s(X + 2, Y - 2, C.cu[0]);
      G.s(X + 3, Y - 2, C.cu[0]);
    } else if (o.carga === "ficha") {
      G.rect(X, Y + 1, 6, 3, C.cu[0]);
      G.rect(X, Y + 1, 6, 1, C.glassH);
      G.rect(X + 1, Y + 2, 3, 1, C.cu[2]);
    } else {
      G.rect(X, Y, 6, 5, C.box);
      G.rect(X, Y, 6, 1, C.boxH);
      G.rect(X + 5, Y + 1, 1, 4, C.boxS);
      G.rect(X, Y + 4, 6, 1, C.boxS);
      G.rect(X, Y + 2, 6, 1, C.cu[1]);
      G.rect(X + 2, Y + 1, 2, 2, C.wax);
    }
    A.tip = [X + 3, Y + 2.5];
  }
  G.outline();
  if (!o.rest) {
    const sp = o.spd ?? 0, fl = Math.floor((o.t ?? 0) * 18);
    const n = 1 + Math.round(sp * 3 + hash(fl * 3.3) * 1.4);
    for (let i = 0; i < n; i++) {
      const w = i < 2 ? 3 : 1;
      G.rect(A.noz[0] - (w === 3 ? 1 : 0), A.noz[1] + 1 + i, w, 1, C.flame[Math.min(i, 2)]);
    }
  }
  return { G, A };
}

/* Orquestrador: ~28 px; vagem esguia que afina até o propulsor, colar de cobre, crista, lanterna. */
export function buildGuide(o: OpcoesDroide): Sprite {
  const G = new Grid(), A: Ancoras = {};
  const hw = (y: number) =>
    y <= -3
      ? 5.4 * Math.pow(1 - Math.pow((-3 - y) / 7.5, 2.2), 1 / 2.2)
      : 5.4 * Math.pow(1 - Math.pow((y + 3) / 13.5, 1.5), 0.9);
  // crista (atrás do corpo) — uma fileira a menos que no protótipo
  const crest = o.crest ?? 0;
  for (const [y, a, b] of [[-11, -3, -1], [-12, -5, -2], [-13, -7 - crest, -4]])
    G.rect(a, y, b - a + 1, 1, y === -13 ? C.cu[0] : C.cu[1]);
  for (let y = -10; y <= 9; y++) {
    const w = hw(y), t = (y + 0.5) / 10;
    for (let x = -7; x <= 7; x++) {
      if (Math.abs(x) > w) continue;
      const l = -((x / 5.6) * 0.5 + t * 0.8);
      G.s(x, y, y >= 4 ? pick(C.cu, l + 0.4) : y === 3 ? C.iv[3] : pick(C.iv, l));
    }
  }
  for (let y = -2; y <= -1; y++) {
    const h = Math.floor(hw(y) + 1.2);
    for (let x = -h; x <= h; x++) G.s(x, y, y === -2 ? (x > 1 ? C.cu[1] : C.cu[0]) : C.cu[2]);
  }
  const lx = o.look?.x ?? 0, ly = o.look?.y ?? 0, hx = -2 + lx, hy = -8 + ly;
  G.rect(hx, hy, 7, 5, C.hous);
  if (o.vp)
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 5; i++) {
        const e = o.vp[j][i];
        if (e) G.s(hx + 1 + i, hy + 1 + j, mixHex(C.hous, e[0], e[1]));
      }
  A.visor = [hx + 3, hy + 2];
  // painel; uma aleta curta presa logo abaixo do colar (no lugar das aletas que pareciam pernas)
  G.rect(-4, -7, 1, 4, C.iv[2]);
  G.rect(-7, 0, 2, 1, C.cu[1]);
  G.s(-8, 0, C.cu[2]);
  G.s(-6, 1, C.cu[2]);
  // propulsor
  G.rect(-2, 10, 5, 1, C.cu[2]);
  G.rect(-1, 11, 3, 1, C.cu[1]);
  G.rect(-1, 12, 3, 1, C.cu[3]);
  A.noz = [0, 13];
  // braço + lanterna
  const r = o.arm ?? 0, sway = clamp(Math.round(o.sway ?? 0), -2, 2);
  const H = [Math.round(lerp(10, 12, r)), Math.round(lerp(3, -10, r))], S = [6, -1];
  const E = [Math.round((S[0] + H[0]) / 2 + 1), Math.round((S[1] + H[1]) / 2 + (r < 0.5 ? 1 : 0))];
  G.line(S[0], S[1], E[0], E[1], C.cu[1]);
  G.line(E[0], E[1], H[0], H[1], C.cu[1]);
  G.s(E[0], E[1], C.cu[0]);
  G.s(S[0], S[1], C.cu[0]);
  G.s(H[0], H[1], C.cu[0]);
  const ly0 = H[1] + 2, lcx = H[0] + sway;
  G.s(H[0] + (sway > 0 ? 1 : sway < 0 ? -1 : 0), H[1] + 1, C.cu[2]);
  G.s(lcx, ly0, C.cu[1]);
  G.rect(lcx - 1, ly0 + 1, 3, 1, C.cu[0]);
  G.rect(lcx - 2, ly0 + 2, 1, 5, C.cu[2]);
  G.rect(lcx + 2, ly0 + 2, 1, 5, C.cu[2]);
  G.rect(lcx - 1, ly0 + 2, 3, 5, C.glass);
  G.rect(lcx - 1, ly0 + 2, 3, 1, C.glassH);
  G.rect(lcx, ly0 + 3, 1, 3, C.core);
  G.rect(lcx - 1, ly0 + 7, 3, 1, C.cu[1]);
  A.lantern = [lcx, ly0 + 4.5];
  G.outline();
  if (!o.rest) {
    const sp = o.spd ?? 0, fl = Math.floor((o.t ?? 0) * 18);
    const n = 1 + Math.round(sp * 2 + hash(fl * 3.3) * 1.2);
    for (let i = 0; i < n; i++) G.rect(A.noz[0] - (i < 2 ? 1 : 0), A.noz[1] + 1 + i, i < 2 ? 3 : 1, 1, C.flame[Math.min(i, 2)]);
  }
  return { G, A };
}

/* mapeia a grade para o mundo: inclinação por cisalhamento (topo avança) */
type Emit = (rx: number, ry: number, w: number, col: string) => void;
function place(G: Grid, A: Ancoras, x: number, y: number, lean: number, face: number, emit: Emit) {
  x = Math.round(x);
  y = Math.round(y);
  const sh = (ly: number) => Math.round((-ly * lean) / 10);
  for (let r = 0; r < GH; r++) {
    const ly = r - GOY;
    let run: { x: number; w: number; col: string | null } | null = null;
    for (let c = 0; c < GW; c++) {
      const col = G.c[r * GW + c];
      if (run && run.col === col && col) {
        run.w++;
        continue;
      }
      if (run && run.col) emit(run.x, y + ly, run.w, run.col);
      run = { x: x + face * (c - GOX + sh(ly)), w: 1, col };
    }
    if (run && run.col) emit(run.x, y + ly, run.w, run.col);
  }
  const W = (a: [number, number]): [number, number] => [x + face * (a[0] + sh(a[1])) + 0.5, y + a[1] + 0.5];
  const out: Ancoras = {};
  for (const k in A) out[k] = W(A[k]);
  return out;
}
export function blit(P: Painter, spr: Sprite, x: number, y: number, lean: number, face: number) {
  const emit: Emit = (rx, ry, w, col) => P.r(face < 0 ? rx - w + 1 : rx, ry, w, 1, col);
  return place(spr.G, spr.A, x, y, lean, face, emit);
}
export interface Pix {
  x: number;
  y: number;
  c: string;
}
/** Os pixels do sprite, relativos à origem (0,0): somar a posição atual na hora de desenhar. */
export function recordPix(spr: Sprite, lean: number, face: number): Pix[] {
  const out: Pix[] = [];
  place(spr.G, spr.A, 0, 0, lean, face, (rx, ry, w, col) => {
    const xx = face < 0 ? rx - w + 1 : rx;
    for (let i = 0; i < w; i++) out.push({ x: xx + i, y: ry, c: col });
  });
  return out;
}

export const NOZ = { op: [-1, 10] as [number, number], guide: [0, 13] as [number, number] };

export interface EstadoVoo {
  x: number;
  y: number;
  lean: number;
  face: number;
  spd: number;
}
/* rastro de dados = jato: função pura do tempo; densidade e alcance crescem com a velocidade */
export function exhaust(
  P: Painter,
  t: number,
  st: (te: number) => EstadoVoo | null,
  o: { noz: [number, number]; life: number; seed: number },
) {
  const dt = 0.017, k1 = Math.floor(t / dt), n = Math.ceil((o.life * 1.2) / dt);
  for (let k = k1; k > k1 - n; k--) {
    const te = k * dt, age = t - te;
    if (age < 0) continue;
    const s = st(te);
    if (!s) continue;
    const h1 = hash(k * 7.1 + o.seed), h2 = hash(k * 13.3 + o.seed + 1), h3 = hash(k * 29.7 + o.seed + 2);
    if (h1 > 0.6 + 0.4 * s.spd) continue;
    const L = o.life * (0.5 + 0.6 * s.spd);
    if (age > L) continue;
    const q = age / L;
    if (hash(k + Math.floor(age * 14) + o.seed) < q * 0.5) continue;
    const sh = Math.round((-o.noz[1] * s.lean) / 10);
    const ox = Math.round(s.x) + s.face * (o.noz[0] + sh), oy = Math.round(s.y) + o.noz[1] + 2;
    const js = (24 + 34 * s.spd) * (0.7 + 0.6 * h2), f = (1 - Math.exp(-3 * age)) / 3;
    const jdx = -(s.lean * 0.1 + 0.55 * s.spd) * s.face;
    const px = ox + jdx * js * f + (h3 - 0.5) * 5 * age * (1 + s.spd), py = oy + js * f + (h2 - 0.5) * 3 * age;
    const col = h1 < 0.08 ? "#f1e5c4" : age < 0.07 ? "#fff0c4" : q < 0.35 ? "#f6c27a" : q < 0.7 ? "#d08448" : "#8a5632";
    P.r(Math.round(px), Math.round(py), h3 > 0.84 - 0.3 * s.spd ? 2 : 1, 1, col, q < 0.4 ? 1 : q < 0.75 ? 0.7 : 0.4);
  }
}

/** Desenha um droide (sprite + brilho do visor) e devolve as âncoras no mundo. */
export function droid(P: Painter, kind: "guide" | "op", o: OpcoesDroide) {
  const spr = kind === "guide" ? buildGuide(o) : buildOp(o);
  const m = blit(P, spr, o.x, o.y, o.lean ?? 0, o.face ?? 1);
  if (o.state) P.glow(m.visor[0], m.visor[1], 9, GLOW[o.state], glowAlpha(o.state, o.t ?? 0, o.age ?? 0));
  return m;
}
export const bobY = (t: number, per: number, amp: number, ph: number) => Math.round(Math.sin((t / per + ph) * Math.PI * 2) * amp);

/* estado cíclico: pensando → trabalhando → ok */
export function stateAt(guia: boolean, t: number, ph: number): { s: Estado; age: number } {
  const seq: [Estado, number][] = guia ? [["pens", 3.6], ["work", 1.2], ["ok", 2.6]] : [["pens", 2.2], ["work", 2.0], ["ok", 2.0]];
  const tot = seq.reduce((s, x) => s + x[1], 0);
  let tt = (((t + ph) % tot) + tot) % tot;
  for (const [s, d] of seq) {
    if (tt < d) return { s, age: tt };
    tt -= d;
  }
  return { s: "pens", age: 0 };
}
/* olhar: de vez em quando o visor desliza (vira para quem vê); some ao trabalhar */
export function lookAt(t: number, ph: number, st: Estado) {
  const c = ((t + ph) % 5.2) / 5.2;
  if (st === "work") return { x: 0, y: 0 };
  if (c > 0.62 && c < 0.74) return { x: -2, y: 0 };
  if (c > 0.74 && c < 0.8) return { x: -1, y: 0 };
  if (c > 0.3 && c < 0.38) return { x: 0, y: -1 };
  return { x: 0, y: 0 };
}

/* ---------- o chamado: bits saem da LANTERNA e formam o operador; no fim ele se desfaz ---------- */

/**
 * Formação (t relativo ao chamado, 0,3 → 1,62 s): cada pixel do operador sai
 * da lanterna `L` numa curva e assenta no lugar; bits extras ficam no ar e
 * se apagam. `pix` já em coordenadas do mundo.
 */
export function formar(P: Painter, pix: Pix[], L: [number, number], t: number, ox: number, oy: number, seed = 0) {
  if (t < 0.3 || t >= 1.62) return;
  pix.forEach((p, i) => {
    const tl = 0.32 + 0.6 * hash(i * 3.1 + seed), fly = 0.45 + 0.25 * hash(i * 7.7 + seed), ta = tl + fly;
    if (t < tl) return;
    if (t >= ta) {
      P.r(p.x, p.y, 1, 1, t < ta + 0.07 ? mixHex(p.c, "#ffffff", 0.55) : p.c);
      return;
    }
    const s = smooth(0, 1, (t - tl) / fly);
    const cy = Math.min(L[1], p.y) - 4 - 10 * hash(i * 1.9 + seed), cx = (L[0] + p.x) / 2 + (hash(i * 2.3 + seed) - 0.5) * 14;
    const bz = (ss: number) => [
      (1 - ss) * (1 - ss) * L[0] + 2 * (1 - ss) * ss * cx + ss * ss * p.x,
      (1 - ss) * (1 - ss) * L[1] + 2 * (1 - ss) * ss * cy + ss * ss * p.y,
    ];
    const q = bz(s), q2 = bz(Math.max(0, s - 0.07)), h = hash(i * 4.4 + seed);
    const col = h > 0.72 ? "#f1e5c4" : h > 0.4 ? "#f6c27a" : "#d08448";
    P.r(Math.round(q2[0]), Math.round(q2[1]), 1, 1, col, 0.35);
    P.r(Math.round(q[0]), Math.round(q[1]), 1, 1, col);
  });
  for (let i = 0; i < 60; i++) {
    const tl = 0.3 + 0.7 * hash(i * 5.3 + 90 + seed), fly = 0.5 + 0.3 * hash(i * 6.1 + seed), ta = tl + fly;
    if (t < tl || t > ta + 0.1) continue;
    const tx = ox - 8 + hash(i * 2.2 + seed) * 24, ty = oy - 8 + hash(i * 8.8 + seed) * 24;
    const s = smooth(0, 1, clamp((t - tl) / fly, 0, 1)), cy = Math.min(L[1], ty) - 4 - 8 * hash(i + seed), cx = (L[0] + tx) / 2;
    const x = (1 - s) * (1 - s) * L[0] + 2 * (1 - s) * s * cx + s * s * tx;
    const y = (1 - s) * (1 - s) * L[1] + 2 * (1 - s) * s * cy + s * s * ty;
    P.r(Math.round(x), Math.round(y), 1, 1, hash(i * 3.3 + seed) > 0.5 ? "#f6c27a" : "#d08448", t > ta ? clamp(1 - (t - ta) / 0.1, 0, 1) * 0.5 : 0.9);
  }
}

/** Dissolução (tau = segundos desde o início dela, até ~0,72 s): os pixels viram bits que sobem e se apagam. */
export function desfazer(P: Painter, pix: Pix[], tau0: number, oy: number) {
  pix.forEach((p, i) => {
    const td = 0.22 * hash(i * 5.7) + (p.y - (oy - 8)) * 0.002, tau = tau0 - td;
    if (tau < 0) {
      P.r(p.x, p.y, 1, 1, p.c);
      return;
    }
    const life = 0.5;
    if (tau > life) return;
    const x = p.x - tau * (4 + 20 * hash(i * 1.3)), y = p.y - tau * (6 + 24 * hash(i * 2.9)) + tau * tau * 16;
    if (hash(i + Math.floor(tau * 16)) < (tau / life) * 0.6) return;
    const col = tau < 0.06 ? mixHex(p.c, "#ffffff", 0.4) : hash(i * 9.1) > 0.5 ? "#f6c27a" : "#d08448";
    P.r(Math.round(x), Math.round(y), 1, 1, col, tau / life < 0.4 ? 1 : tau / life < 0.75 ? 0.6 : 0.3);
  });
}

/** Postura da lanterna levantada ao chamar (0 → 1 → 0). */
export const raiseAt = (t: number, fim: number) => (t < 0 || t > fim + 1 ? 0 : smooth(0, 0.5, t) * (1 - smooth(fim - 0.6, fim, t)));
