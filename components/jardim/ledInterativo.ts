/**
 * Pontos de LED que reagem ao ponteiro, DEPOIS de a equipe dos números ter
 * terminado (`pronto()`): no desktop o ponteiro afasta de leve os pontos
 * perto dele e os acende mais; no toque, um toque no número manda uma onda
 * pelos pontos. Tudo volta à forma em menos de ~1 s. Só anima o painel
 * tocado, só enquanto há movimento (um rAF que se desliga sozinho). Nunca
 * chama preventDefault: não bloqueia rolagem nem toque em link.
 */

type Ponto = {
  c: SVGCircleElement;
  x: number;
  y: number;
  r: number;
  dx: number;
  dy: number;
  vx: number;
  vy: number;
  brilho: number;
};
type Painel = {
  svg: SVGSVGElement;
  pontos: Ponto[];
  /** Ponteiro em unidades do SVG (desktop), ou null. */
  ptr: [number, number] | null;
  /** Ondas de toque: origem (unidades do SVG) e instante (s). */
  ondas: { x: number; y: number; t: number }[];
  /** Pixels da tela por unidade do SVG. */
  sc: number;
};

const RAIO_PX = 52;
const PUSH_PX = 5;
const RIGIDEZ = 220;
const AMORT = 19;
const VEL_ONDA = 300;
const DUR_ONDA = 1;
const COR_BASE: [number, number, number] = [0xf2, 0xc4, 0x6e];
const COR_BRILHO: [number, number, number] = [0xff, 0xf6, 0xdc];

export function ligarLedsInterativos(
  leds: SVGSVGElement[],
  pronto: () => boolean,
  rm: boolean,
): () => void {
  if (rm || leds.length === 0) return () => {};
  const paineis = new Map<SVGSVGElement, Painel>();
  const ativos = new Set<Painel>();
  let raf = 0;
  let ultimo = 0;

  const painelDe = (svg: SVGSVGElement): Painel => {
    let p = paineis.get(svg);
    if (!p) {
      const pontos = [
        ...svg.querySelectorAll<SVGCircleElement>("circle.on"),
      ].map((c) => {
        // a equipe já acabou: a animação do toque (fill preso pelo `forwards`) sairia de novo ao assentar
        c.classList.remove("acesa");
        return {
          c,
          x: c.cx.baseVal.value,
          y: c.cy.baseVal.value,
          r: c.r.baseVal.value,
          dx: 0,
          dy: 0,
          vx: 0,
          vy: 0,
          brilho: 0,
        };
      });
      p = { svg, pontos, ptr: null, ondas: [], sc: 1 };
      paineis.set(svg, p);
    }
    return p;
  };

  const aParaSvg = (p: Painel, cx: number, cy: number): [number, number] => {
    const r = p.svg.getBoundingClientRect();
    p.sc = r.width / (p.svg.viewBox.baseVal.width || r.width || 1);
    return [(cx - r.left) / p.sc, (cy - r.top) / p.sc];
  };

  /** Painel assentado (ou desmontado): pontos na posição de origem, sem brilho, laço fora dele. */
  const repousar = (p: Painel) => {
    ativos.delete(p);
    p.svg.classList.remove("interativo");
    for (const q of p.pontos) {
      q.dx = q.dy = q.vx = q.vy = q.brilho = 0;
      q.c.setAttribute("cx", String(q.x));
      q.c.setAttribute("cy", String(q.y));
      q.c.setAttribute("r", String(q.r));
      q.c.style.fill = "";
    }
  };

  const quadro = (agora: number) => {
    const dt = Math.min((agora - (ultimo || agora)) / 1000, 0.05);
    ultimo = agora;
    const T = agora / 1000;
    for (const p of [...ativos]) {
      const raio = RAIO_PX / p.sc;
      const push = PUSH_PX / p.sc;
      p.ondas = p.ondas.filter((o) => T - o.t < DUR_ONDA);
      let movendo = p.ptr !== null || p.ondas.length > 0;
      for (const q of p.pontos) {
        let tx = 0,
          ty = 0,
          br = 0;
        if (p.ptr) {
          const ex = q.x - p.ptr[0],
            ey = q.y - p.ptr[1];
          const d = Math.hypot(ex, ey);
          if (d < raio) {
            const f = 1 - d / raio;
            const m = d || 1;
            tx += (ex / m) * push * f * 1.1;
            ty += (ey / m) * push * f * 1.1;
            br = Math.max(br, f);
          }
        }
        for (const o of p.ondas) {
          const ex = q.x - o.x,
            ey = q.y - o.y;
          const m = Math.hypot(ex, ey) || 1;
          const idade = T - o.t;
          const w = (m * p.sc - VEL_ONDA * idade) / 34;
          const a = Math.exp(-w * w) * (1 - idade / DUR_ONDA);
          tx += (ex / m) * push * a * 1.1;
          ty += (ey / m) * push * a * 1.1;
          br = Math.max(br, a);
        }
        // mola um pouco subamortecida: afasta e volta à forma
        q.vx += ((tx - q.dx) * RIGIDEZ - q.vx * AMORT) * dt;
        q.vy += ((ty - q.dy) * RIGIDEZ - q.vy * AMORT) * dt;
        q.dx += q.vx * dt;
        q.dy += q.vy * dt;
        q.brilho += (br - q.brilho) * (1 - Math.exp(-dt * 14));
        const quieto =
          Math.abs(q.dx) + Math.abs(q.dy) < 0.01 &&
          Math.abs(q.vx) + Math.abs(q.vy) < 0.05 &&
          q.brilho < 0.01;
        if (!quieto) movendo = true;
        q.c.setAttribute("cx", (q.x + q.dx).toFixed(2));
        q.c.setAttribute("cy", (q.y + q.dy).toFixed(2));
        q.c.setAttribute("r", (q.r + q.brilho * 0.9).toFixed(2));
        const b = Math.min(q.brilho, 1);
        q.c.style.fill =
          b < 0.01
            ? ""
            : `rgb(${COR_BASE.map((v, i) => Math.round(v + (COR_BRILHO[i] - v) * b)).join(",")})`;
      }
      if (!movendo) repousar(p);
    }
    if (ativos.size > 0) raf = requestAnimationFrame(quadro);
    else {
      raf = 0;
      ultimo = 0;
    }
  };
  const acordar = (p: Painel) => {
    p.svg.classList.add("interativo");
    ativos.add(p);
    if (!raf) raf = requestAnimationFrame(quadro);
  };

  const ledSob = (alvo: EventTarget | null) =>
    (alvo as Element | null)
      ?.closest?.(".painel-led")
      ?.querySelector<SVGSVGElement>("[data-led]") ?? null;
  const liberado = (svg: SVGSVGElement | null) =>
    !!svg && leds.includes(svg) && pronto();

  const aoMover = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const svg = ledSob(e.target);
    // saiu do painel: o ponteiro some e os pontos voltam (o laço se desliga quando assentam)
    for (const p of ativos) if (p.svg !== svg) p.ptr = null;
    if (!svg || !liberado(svg)) return;
    const p = painelDe(svg);
    p.ptr = aParaSvg(p, e.clientX, e.clientY);
    acordar(p);
  };
  const aoSairDaJanela = () => ativos.forEach((p) => (p.ptr = null));

  let toque: { x: number; y: number; id: number } | null = null;
  const aoTocar = (e: PointerEvent) => {
    if (e.pointerType === "mouse") return;
    toque = e.isPrimary
      ? { x: e.clientX, y: e.clientY, id: e.pointerId }
      : null;
  };
  const aoSoltar = (e: PointerEvent) => {
    const t = toque;
    toque = null;
    if (!t || e.pointerType === "mouse" || t.id !== e.pointerId) return;
    // só um toque parado: arrastar é rolagem
    if (Math.hypot(e.clientX - t.x, e.clientY - t.y) > 10) return;
    const svg = ledSob(e.target);
    if (!svg || !liberado(svg)) return;
    const p = painelDe(svg);
    const [x, y] = aParaSvg(p, e.clientX, e.clientY);
    p.ondas.push({ x, y, t: performance.now() / 1000 });
    acordar(p);
  };
  const aoCancelar = () => (toque = null);

  const opt = { passive: true } as const;
  document.addEventListener("pointermove", aoMover, opt);
  document.addEventListener("pointerdown", aoTocar, opt);
  document.addEventListener("pointerup", aoSoltar, opt);
  document.addEventListener("pointercancel", aoCancelar, opt);
  document.documentElement.addEventListener("mouseleave", aoSairDaJanela);
  return () => {
    cancelAnimationFrame(raf);
    [...ativos].forEach(repousar);
    document.removeEventListener("pointermove", aoMover);
    document.removeEventListener("pointerdown", aoTocar);
    document.removeEventListener("pointerup", aoSoltar);
    document.removeEventListener("pointercancel", aoCancelar);
    document.documentElement.removeEventListener("mouseleave", aoSairDaJanela);
  };
}
