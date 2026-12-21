import {
  Painter,
  buildOp,
  clamp,
  desfazer,
  droid,
  exhaust,
  formar,
  hash,
  lerp,
  lookAt,
  NOZ,
  raiseAt,
  recordPix,
  smooth,
  stateAt,
  visorGrid,
  GLOW,
  type Estado,
  type EstadoVoo,
  type Ferramenta,
  type OpcoesDroide,
  type Pix,
} from "./droides";
import { construirMundo, desenharMundo, potencia, DUR_PING, VEL_PING, type Energia, type Mundo } from "./mundo";
import { ligarLedsInterativos } from "./ledInterativo";

/**
 * O motor do jardim. Trabalha sobre o HTML do servidor e só acrescenta:
 *
 *  - a entrada (SPEC §19): tela escura, racks desligados, só o Orquestrador
 *    no centro, e a página não rola. O clique ou toque nele (ou na dica colada
 *    nele; no teclado, Enter/Espaço com o foco nele, que é um botão) ergue
 *    a lanterna, o feixe varre e os racks ligam em cascata; bits da lanterna
 *    formam 4 operadores que montam a primeira tela de verdade (letras do
 *    nome, retrato, provas, menu), se desfazem, e o Orquestrador voa para a
 *    margem e vira o guia da rolagem;
 *  - o guia companheiro, que ilumina o título da seção com a lanterna;
 *  - os 4 momentos do time, em que o item REAGE ao operador: a caixa pousa e
 *    abre, a tarja segue o rolo, o LED acende ponto a ponto e o painel zumbe,
 *    o mural acende os dias reais em ordem;
 *  - a reação ao visitante: perto do ponteiro, guia e operadores seguem o
 *    trabalho e só viram o visor (com uma leve inclinação); clicar num caso ou número faz o operador mais próximo
 *    (ou um que nasce da lanterna) conferir o item com o visor "ok".
 *
 * Regra de ouro: fora da entrada, nenhum estado "por fazer" esconde texto. Se
 * a pessoa rola rápido, sai da seção ou pede "ir direto" (ou Esc), tudo vai
 * para o estado final na hora. Todo droide é desenhado dentro da área visível
 * (visualViewport), com folga. Movimento reduzido: estados finais, guia
 * parado, nenhum laço.
 */

const ESPERA = "espera";
const CONSTRUINDO = "construindo";
const CHAVE_VISTO = "jardim-visto";
const CHAVE_DIRETO = "jardim-direto";

/** Voltando de uma página de caso: onde o visitante estava na home, quais equipes de seção já rodaram. */
const CHAVE_RETORNO = "jardim-retorno";
const CHAVE_RAN = "jardim-ran";
/** Marca (com a hora) o clique em "Voltar ao portfólio": a home que abre em seguida volta ao ponto de onde o visitante saiu. */
export const CHAVE_VOLTA = "jardim-volta";

/** Último `popstate` (voltar/avançar do navegador) e o salvamento da home em curso: o `popstate` salva antes de a rota trocar. */
let ultimoPopstate = -1e9;
let salvarHome: (() => void) | null = null;
let primeiraMontagem = true;
if (typeof window !== "undefined")
  window.addEventListener("popstate", () => {
    ultimoPopstate = performance.now();
    salvarHome?.();
  });

function lerJson<R>(chave: string): R | null {
  try {
    return JSON.parse(sessionStorage.getItem(chave) ?? "null") as R | null;
  } catch {
    return null;
  }
}
function gravarJson(chave: string, v: unknown) {
  try {
    sessionStorage.setItem(chave, JSON.stringify(v));
  } catch {
    /* sem sessionStorage: a home só não lembra */
  }
}

function sessao(chave: string, valor?: string): string | null {
  try {
    if (valor !== undefined) sessionStorage.setItem(chave, valor);
    return sessionStorage.getItem(chave);
  } catch {
    return null;
  }
}

declare global {
  interface Window {
    __jardim?: boolean;
    /** "Voltar ao portfólio": a home chama quando já está posicionada e com o guia encaixado (a transição de vista espera por isso). */
    __jardimPronto?: () => void;
    /** Na volta de um caso: a rolagem que a home precisa ter antes de liberar a transição. */
    __jardimAlvoY?: number;
    /** Caixas (px da tela) dos droides pintados no último quadro: o QA confere que cabem na tela. */
    __jardimAtores?: { tipo: string; x0: number; y0: number; x1: number; y1: number }[];
    /** Ligado pelo QA (init script do Playwright): mede o que cada droide pinta. */
    __jardimQA?: boolean;
    /** Só com `__jardimQA`: como o guia está reagindo à rolagem neste quadro. */
    __jardimGuia?: Record<string, number | string | boolean>;
    /** Só com `__jardimQA`: o momento do time em curso neste quadro (ou null). */
    __jardimMomento?: string | null;
    /** Só com `__jardimQA`: LEDs do jardim acesos pelo ping do Orquestrador no último quadro. */
    __jardimPing?: { acesos: number; t0: number };
    /** Só com `__jardimQA`: sessão do motor (equipes já feitas, voltas de casos). */
    __jardimSessao?: Record<string, unknown>;
    /** Só com `__jardimQA`: cada vez que um momento começou, quantos operadores chamou. */
    __jardimLog?: { id: string; ops: number; t: number }[];
  }
}

/** Motores montados agora (StrictMode monta, desmonta e monta de novo). */
let montados = 0;

/** Folga mínima (px) entre um droide e a borda da área visível. */
const MARGEM = 6;
/**
 * Extensão do desenho em torno da origem (pixels lógicos), para qualquer lado
 * que o corpo olhe, com inclinação, ferramenta e carga: operador e guia.
 */
const EXT = {
  op: { x: 18, cima: 12, baixo: 16 },
  guia: { x: 18, cima: 17, baixo: 19 },
};
/**
 * A área de fato visível, em px da tela (as mesmas coordenadas do
 * getBoundingClientRect e do canvas fixo): no celular, o visualViewport
 * (zoom de pinça, teclado, barra do navegador) manda.
 */
interface Caixa {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
function areaVisivel(): Caixa {
  const v = window.visualViewport;
  const w = document.documentElement.clientWidth || window.innerWidth;
  const h = window.innerHeight;
  if (!v) return { x0: 0, y0: 0, x1: w, y1: h };
  const x0 = Math.max(0, v.offsetLeft), y0 = Math.max(0, v.offsetTop);
  return { x0, y0, x1: Math.min(w, v.offsetLeft + v.width), y1: Math.min(h, v.offsetTop + v.height) };
}
/** Prende um ponto (na escala `k`) para o desenho de extensão `e` caber na área `a` com folga. */
function prender(x: number, y: number, a: Caixa, e: { x: number; cima: number; baixo: number }, k: number): [number, number] {
  const xa = (a.x0 + MARGEM) / k + e.x, xb = (a.x1 - MARGEM) / k - e.x;
  const ya = (a.y0 + MARGEM) / k + e.cima, yb = (a.y1 - MARGEM) / k - e.baixo;
  return [xa <= xb ? clamp(x, xa, xb) : (xa + xb) / 2, ya <= yb ? clamp(y, ya, yb) : (ya + yb) / 2];
}

export function iniciarJardim(): () => void {
  const html = document.documentElement;
  const rm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const energia: Energia = {
    estado: html.classList.contains(ESPERA) ? "off" : "on",
    t0: 0,
    dur: 1.5,
  };
  let fins: (() => void)[];
  try {
    fins = [iniciarMundo(rm, energia), iniciarTime(rm, energia)];
  } catch (e) {
    // o motor não subiu: nunca uma tela escura e travada — página final, rolando
    html.classList.remove(ESPERA, CONSTRUINDO);
    throw e;
  }
  window.__jardim = true;
  montados++;
  // a home já está montada e posicionada (o motor roda antes da pintura): libera a transição de vista da volta.
  // Nada de rAF aqui: com a transição pendente o navegador suspende os quadros e esperaria o limite de segurança.
  // Só libera com a rolagem já no ponto de origem (a página pode ainda não ter a altura toda no
  // primeiro tique): reaplica e confere a cada ~16 ms, por até ~0,6 s, para a volta nunca mostrar o topo.
  const liberar = (n: number) => {
    const y = window.__jardimAlvoY;
    if (y !== undefined && n < 40 && Math.abs(window.scrollY - y) > 2) {
      window.scrollTo({ top: y, left: 0, behavior: "instant" });
      setTimeout(() => liberar(n + 1), 16);
      return;
    }
    window.__jardimAlvoY = undefined;
    const pronto = window.__jardimPronto;
    window.__jardimPronto = undefined;
    pronto?.();
  };
  setTimeout(() => liberar(0), 0);
  return () => {
    montados--;
    fins.forEach((f) => f());
    // troca de rota para uma página sem motor no meio da entrada: nada de tela
    // escura nem rolagem presa. Espera um tique: no StrictMode (dev) o motor
    // monta de novo na hora e a entrada continua.
    setTimeout(() => {
      if (montados === 0) html.classList.remove(ESPERA, CONSTRUINDO);
    }, 0);
  };
}

/* ============================================================
   Mundo do palco
   ============================================================ */
function iniciarMundo(rm: boolean, energia: Energia): () => void {
  const canvas = document.querySelector<HTMLCanvasElement>("[data-mundo]");
  // o palco da home ou a faixa do topo de uma página de caso
  const palco = canvas?.closest<HTMLElement>("[data-palco]") ?? null;
  if (!canvas || !palco) return () => {};
  const entrada = palco.dataset.palco === "entrada";
  const g = canvas.getContext("2d")!;
  let mundo: Mundo | null = null;
  let visivel = true;
  let raf = 0;
  const desenhar = (T: number) => {
    if (!mundo) return;
    let ping = null;
    const pg = energia.ping;
    if (pg && T - pg.t0 < DUR_PING + 0.5) {
      const r = canvas.getBoundingClientRect();
      if (r.width > 0) ping = { cx: ((pg.x - r.left) / r.width) * canvas.width, cy: ((pg.y - r.top) / r.height) * canvas.height, k: canvas.width / r.width, age: T - pg.t0 };
    }
    const n = desenharMundo(g, mundo, T, (fx) => potencia(energia, fx, T), ping);
    if (window.__jardimQA) window.__jardimPing = { acesos: n, t0: pg?.t0 ?? 0 };
  };
  const montar = () => {
    const r = canvas.getBoundingClientRect();
    if (r.width === 0) return;
    const sc = r.width < 760 ? 2 : 3;
    canvas.width = Math.ceil(r.width / sc);
    canvas.height = Math.ceil(r.height / sc);
    // celular: o piso sobe para a primeira tela (o palco é bem mais alto que ela),
    // para a cascata e a luz no piso aparecerem sem rolar
    const celular = r.width < 760;
    const pisoMax = celular && entrada ? Math.round((Math.min(window.innerHeight, r.height) * 0.8) / sc) : undefined;
    // no topo do caso o piso fica na faixa de respiro abaixo do texto
    const piso = entrada ? (celular ? 180 : 132) : 112;
    mundo = construirMundo(canvas.width, canvas.height, piso / sc, pisoMax);
    desenhar(rm ? 1.3 : performance.now() / 1000);
  };
  let ultimo = 0;
  const laco = (agora: number) => {
    raf = requestAnimationFrame(laco);
    // a cascata precisa de todos os quadros; o resto do tempo, 15 por segundo bastam
    const pingando = !!energia.ping && agora / 1000 - energia.ping.t0 < DUR_PING + 0.5;
    if (!visivel || (energia.estado !== "cascata" && !pingando && agora - ultimo < 66)) return;
    ultimo = agora;
    desenhar(agora / 1000);
  };
  const ro = new ResizeObserver(montar);
  ro.observe(palco);
  const io = new IntersectionObserver(([e]) => (visivel = e.isIntersecting));
  io.observe(palco);
  if (!rm) raf = requestAnimationFrame(laco);
  canvas.classList.add("vivo");
  return () => {
    canvas.classList.remove("vivo");
    cancelAnimationFrame(raf);
    ro.disconnect();
    io.disconnect();
  };
}

/* ============================================================
   Trajetos: o operador percorre segmentos do conteúdo real
   ============================================================ */
interface Seg {
  x0: number;
  x1: number;
  y: number;
  el: Element;
  /** Pontos de trabalho (letras, LEDs, dias): o operador vai de um a outro e bate em cada. */
  pts?: [number, number][];
  /** Peso de cada ponto (quanto tempo fica nele). */
  pesos?: number[];
  /** Duração fixa do segmento (senão sai da largura). */
  dur?: number;
  /** Segmento que cobre só parte dos pontos do elemento: índice do primeiro ponto dele. */
  off?: number;
  /** Segmento de espera da equipe (sem trabalho nenhum no conteúdo): nada a aplicar. */
  ocioso?: boolean;
}
interface Passo {
  x: number;
  y: number;
  /** Segmento sendo percorrido (-1 fora de um). */
  seg: number;
  prog: number;
  /** Ponto de trabalho atual (-1 sem pontos) e a fração do tempo dele. */
  k: number;
  f: number;
  /** Quantos segmentos já foram percorridos por inteiro. */
  antes: number;
}
interface Trajeto {
  em: (t: number, segs: Seg[]) => Passo;
  fim: number;
  /** Fronteiras acumuladas (0–1) dos pontos de cada segmento. */
  cums: (number[] | null)[];
}
/** Fração do tempo de cada ponto gasta no deslocamento até ele; o resto é a batida. */
const CHEGADA = 0.38;

function acumular(pesos: number[]): number[] {
  const tot = pesos.reduce((a, b) => a + b, 0) || 1;
  const out = [0];
  pesos.forEach((p) => out.push(out[out.length - 1] + p / tot));
  return out;
}
function slot(cum: number[], l: number) {
  let k = 0;
  while (k < cum.length - 2 && l >= cum[k + 1]) k++;
  return { k, f: clamp((l - cum[k]) / (cum[k + 1] - cum[k] || 1), 0, 1) };
}
/** Quantos pontos já receberam a batida com o progresso `prog`. */
function alcancados(cum: number[] | null, prog: number): number {
  if (!cum) return 0;
  if (prog >= 1) return cum.length - 1;
  let n = 0;
  for (let k = 0; k < cum.length - 1; k++) if (cum[k] + CHEGADA * (cum[k + 1] - cum[k]) <= prog) n = k + 1;
  return n;
}

/**
 * Durações congeladas no início (a largura das coisas não muda ao rolar);
 * as coordenadas são recalculadas a cada quadro, então o operador acompanha
 * o conteúdo mesmo se a pessoa rolar durante o trabalho.
 */
function trajeto(segs0: Seg[], inicio: number, vel: number, viagem = 0.42, lado: 1 | -1 = 1, origem?: [number, number]): Trajeto {
  const durs = segs0.map((s) => s.dur ?? clamp(Math.abs(s.x1 - s.x0) / vel, 0.4, 2.2));
  const cums = segs0.map((s) => (s.pts && s.pts.length ? acumular(s.pesos ?? s.pts.map(() => 1)) : null));
  const fim = inicio + durs.reduce((a, d) => a + viagem + d, 0);
  const comeco = (s: Seg): [number, number] => (s.pts?.length ? s.pts[0] : [s.x0, s.y]);
  const final = (s: Seg): [number, number] => (s.pts?.length ? s.pts[s.pts.length - 1] : [s.x1, s.y]);
  const em = (t: number, segs: Seg[]): Passo => {
    const c0 = comeco(segs[0]);
    // chega pelo lado em que o corpo trabalha
    let px = origem ? origem[0] : c0[0] - 64 * lado, py = origem ? origem[1] : c0[1] - 30;
    if (t < inicio) return { x: px, y: py, seg: -1, prog: 0, k: -1, f: 0, antes: 0 };
    let u = t - inicio;
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      const [ax, ay] = comeco(s);
      if (u < viagem) {
        const e = smooth(0, 1, u / viagem);
        return { x: lerp(px, ax, e), y: lerp(py, ay, e), seg: -1, prog: 0, k: -1, f: 0, antes: i };
      }
      u -= viagem;
      if (u < durs[i]) {
        const l = u / durs[i];
        const cum = cums[i];
        if (cum && s.pts && s.pts.length === cum.length - 1) {
          const { k, f } = slot(cum, l);
          const a = s.pts[Math.max(0, k - 1)], b = s.pts[k];
          const e = smooth(0, CHEGADA, f);
          // um arco curto entre pontos: sobe e desce, como quem bate e passa ao próximo
          const arco = k > 0 ? -Math.sin(Math.PI * smooth(0, CHEGADA, f)) * Math.min(10, Math.abs(b[0] - a[0]) * 0.4) : 0;
          return { x: lerp(a[0], b[0], e), y: lerp(a[1], b[1], e) + arco, seg: i, prog: l, k, f, antes: i };
        }
        const e = lerp(l, smooth(0, 1, l), 0.5);
        return { x: lerp(s.x0, s.x1, e), y: s.y, seg: i, prog: e, k: -1, f: 0, antes: i };
      }
      u -= durs[i];
      [px, py] = final(s);
    }
    return { x: px + 14 * lado * smooth(0, 0.35, u), y: py - 6 * smooth(0, 0.35, u), seg: -1, prog: 1, k: -1, f: 0, antes: segs.length };
  };
  return { em, fim, cums };
}

/* ============================================================
   Operadores
   ============================================================ */
const T_FORMA = 1.5;
const T_TRABALHO = 1.78;
/** Equipe de seção: forma mais depressa (quem rola não espera) e começa a trabalhar logo depois. */
const T_FORMA_SEC = 0.85;
const T_TRABALHO_SEC = T_FORMA_SEC + (T_TRABALHO - T_FORMA);
/** Duração da formação do operador em criação (a do time de entrada, ou a curta das seções). */
let FORMA = T_FORMA;
/** Quando a equipe já formada recomeça em outro lote: pula a formação e vai direto ao trabalho. */
const T_CONT = T_FORMA_SEC + 0.13;
/** Onde cada operador (pela semente) estava ao terminar o lote: o próximo lote parte dali, sem teletransporte. */
let CONT: Map<number, [number, number]> | null = null;
/** Onde fica a ponta da ferramenta em relação ao centro do corpo (pixels lógicos, virado para a direita). */
const PONTA: Record<Ferramenta, [number, number]> = { wrench: [12, -1], roller: [12.5, 9.5], box: [9, 9.5] };
/** A única parada de um operador: a conferência explícita de um item clicado (o ponteiro perto não para ninguém). */
const PAUSA_CHECK = 0.6;

interface Operador {
  tool: Ferramenta;
  papel: string;
  carga?: OpcoesDroide["carga"];
  seed: number;
  segs: () => Seg[];
  traj: Trajeto;
  /** Atraso do nascimento em relação ao início do momento. */
  base: number;
  /** Tempo parado na conferência de um item (≤ PAUSA_CHECK por conferência): empurra o relógio dele. */
  atraso: number;
  /** Quanto da conferência em curso já parou. */
  checkPausa: number;
  /** Envoltória (0–1) do visor virado para o ponteiro: sobe com ele perto, solta devagar. */
  olhar: number;
  /** Afastamento suave (px lógicos) para não colar em outro operador da equipe. */
  sepX: number;
  sepY: number;
  /** Início da dissolução (no relógio do operador). */
  tD: number;
  /** Maior progresso já alcançado em cada segmento: nunca volta atrás. */
  feito: number[];
  formPix?: Pix[];
  disPix?: Pix[];
  /** Onde está o corpo agora (px da tela), para a reação ao ponteiro e a conferência. */
  agora?: [number, number];
  /** Onde está a ponta da ferramenta agora (px da tela): de onde parte o próximo lote da equipe. */
  tip?: [number, number];
  /** Esperando o próximo item aparecer na tela (sem trabalho no conteúdo). */
  ocioso?: boolean;
  /** Duração da formação a partir da lanterna. */
  forma: number;
  checkDesde: number;
  /** Larga a carga a partir deste progresso do segmento (operador de carga). */
  soltaEm?: number;
  /**
   * Para que lado o corpo olha enquanto trabalha. -1: o corpo fica à DIREITA
   * do ponto e a ferramenta alcança para trás — quem acende da esquerda para a
   * direita nunca cobre o que acabou de acender (painel de LED).
   */
  lado: 1 | -1;
}

function novoOperador(
  tool: Ferramenta,
  papel: string,
  seed: number,
  segs: () => Seg[],
  inicio: number,
  vel: number,
  extra: Partial<Pick<Operador, "carga" | "base" | "soltaEm" | "lado">> & { viagem?: number } = {},
): Operador | null {
  const s = segs();
  if (s.length === 0) return null;
  const traj = trajeto(s, inicio, vel, extra.viagem, extra.lado ?? 1, CONT?.get(seed));
  return {
    tool,
    papel,
    seed,
    segs,
    traj,
    forma: FORMA,
    base: extra.base ?? 0,
    atraso: 0,
    checkPausa: 0,
    olhar: 0,
    sepX: 0,
    sepY: 0,
    carga: extra.carga,
    soltaEm: extra.soltaEm,
    lado: extra.lado ?? 1,
    tD: traj.fim + 0.55,
    feito: s.map(() => 0),
    checkDesde: -9,
  };
}
const algum = (...ops: (Operador | null)[]) => ops.filter((o): o is Operador => !!o);

/* ============================================================
   Time
   ============================================================ */
type Modo = "espera" | "construcao" | "companheiro";

interface Momento {
  id: string;
  secao: HTMLElement;
  estado: "pendente" | "rodando" | "feito";
  t0: number;
  ops: Operador[];
  fim: number;
  preparar: () => void;
  /**
   * Algum alvo do momento já está à vista do jeito que o `comecar` exige? O
   * momento dispara pelos próprios alvos (não pela seção): quando começa, sempre
   * tem trabalho e chama operadores.
   */
  pronto: () => boolean;
  /** A cada quadro, com o momento pendente: conclui na hora os alvos que a rolagem já deixou para trás. */
  varrer?: () => void;
  /** Sobrou alvo esperando (abaixo da tela)? Então o momento volta a pendente para outro passe. */
  restam?: () => boolean;
  /** Todos os alvos do lote em curso já saíram da tela? Então o lote acaba (no estado final) e a equipe segue para o próximo. */
  foraDaVista?: () => boolean;
  /** A seção está chegando: convoca a equipe (uma vez), que espera na borda até haver o que fazer. */
  chegando?: () => boolean;
  /** Quem a equipe chama (ferramenta, papel, semente): para formar a equipe antes de haver trabalho. */
  modelos?: Pick<Operador, "tool" | "papel" | "seed" | "lado" | "carga">[];
  /** `ini`: quando o operador começa a trabalhar (relógio dele); `T_CONT` quando a equipe já está formada e só segue para o próximo lote. */
  comecar: (ini?: number) => Operador[];
  /** A equipe espera o próximo item aparecer na tela. */
  ocioso?: boolean;
  /** Chegaram itens novos à vista com o lote em curso apontando para fora da tela? Então a equipe troca de lote já. */
  interromper?: () => boolean;
  /** Aplica no conteúdo o progresso `prog` do segmento `seg` do operador. */
  aplicar: (op: Operador, seg: number, prog: number) => void;
  /** Conclui o passe atual; com `tudo`, também o que ainda esperava (página final). */
  finalizar: (tudo: boolean) => void;
  /** Distância mínima (px lógicos) que os operadores da equipe guardam entre si; sem isto, cada um segue o próprio trajeto. */
  separar?: number;
  /** Brilho extra do operador (0–1) no passo atual: o mural pausa e brilha nos dias mais fortes. */
  brilho?: (op: Operador, p: Passo) => number;
  /** Só o guia (contato): devolve o alvo (px da tela) e desenha o próprio efeito. */
  guia?: (t: number) => { alvo: [number, number] | null; braco: number; ok: boolean };
}

/* Linha do tempo da construção (segundos desde o clique) */
const CASC_INI = 0.55;
const CASC_DUR = 1.55;
const BASE_OPS = 1.2;

interface Verificador {
  el: HTMLElement;
  t0: number;
  seed: number;
  pix?: Pix[];
  disPix?: Pix[];
  marcado: boolean;
}

function iniciarTime(rm: boolean, energia: Energia): () => void {
  const html = document.documentElement;

  /*
   * Volta de uma página de caso (link "Voltar ao portfólio" ou voltar do
   * navegador): a home reabre onde o visitante estava, ANTES de o guia achar o
   * lugar dele (assim ele já nasce encaixado ali, sem voar do topo), e as
   * seções que já tinham tido a equipe aparecem no estado final, sem convocar
   * ninguém de novo. Seções ainda não visitadas funcionam como sempre.
   */
  const ehHome = !!document.querySelector("[data-letreiro]");
  const caminho = location.pathname.replace(/\/+$/, "");
  const ran = new Set<string>(ehHome ? (lerJson<string[]>(CHAVE_RAN) ?? []) : []);
  const timers: ReturnType<typeof setTimeout>[] = [];
  let restaurouY: number | null = null;
  const primeira = primeiraMontagem;
  primeiraMontagem = false;
  if (ehHome) {
    const ret = lerJson<{ p: string; y: number }>(CHAVE_RETORNO);
    const volta = Number(sessao(CHAVE_VOLTA) || 0);
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const veioVoltando =
      performance.now() - ultimoPopstate < 4000 || (primeira && nav?.type === "back_forward") || (volta > 0 && Date.now() - volta < 10000);
    if (ret && ret.p === caminho && veioVoltando && !html.classList.contains(ESPERA)) {
      const y = ret.y;
      restaurouY = y;
      window.__jardimAlvoY = y;
      try {
        history.scrollRestoration = "manual";
      } catch {
        /* nada */
      }
      let mexeu = false;
      const mexer = () => (mexeu = true);
      for (const n of ["wheel", "touchstart", "keydown", "pointerdown"]) window.addEventListener(n, mexer, { once: true, passive: true });
      const ir = () => {
        if (!mexeu && Math.abs(window.scrollY - y) > 1) window.scrollTo({ top: y, left: 0, behavior: "instant" });
      };
      ir();
      // o cartão de origem assenta de leve (deslize curto vindo da esquerda); com movimento reduzido, nada
      const cartao = location.hash.startsWith("#caso-") ? document.getElementById(location.hash.slice(1)) : null;
      if (cartao && !rm) {
        cartao.classList.add("assenta");
        cartao.addEventListener("animationend", () => cartao.classList.remove("assenta"), { once: true });
        timers.push(setTimeout(() => cartao.classList.remove("assenta"), 1500));
      }
      // o roteador pode rolar para a âncora logo depois da montagem: reaplica até o visitante mexer
      for (const ms of [30, 120, 350, 800]) timers.push(setTimeout(ir, ms));
    }
  }
  const canvas = document.createElement("canvas");
  canvas.className = "camada";
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);
  const ctx = canvas.getContext("2d")!;
  const P = new Painter(ctx, 1);
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  let K = 3, vw = 0, vh = 0, borda = true;
  /** Área visível, medida a cada quadro (rolagem, barra do navegador, zoom). */
  let area: Caixa = areaVisivel();
  /** Um alvo de trabalho cabe na área visível, com espaço para o corpo acima dele? */
  const aVista = (r: DOMRect, acima = 34, abaixo = 10) =>
    r.width > 0 && r.top - acima >= area.y0 && r.bottom + abaixo <= area.y1 && r.left >= area.x0 - 1 && r.right <= area.x1 + 1;
  /**
   * Alvos de um momento, preparados até entrarem na vista do jeito que o
   * operador precisa (`ok`). O passe leva os que estão à vista; os de baixo
   * esperam o próximo passe; os que a rolagem já deixou para trás (ou que nunca
   * caberiam na tela) ficam no estado final na hora — nada fica escondido.
   */
  const fila = <E extends Element>(els: E[], ok: (r: DOMRect) => boolean, passou: (r: DOMRect) => boolean, concluir: (e: E) => void) => {
    const pend = new Set<E>();
    let lote: E[] = [];
    const varrer = () => {
      for (const e of pend) {
        const r = e.getBoundingClientRect();
        // de lado fora da área (zoom de pinça) também não espera: o operador nunca o alcançaria
        if (r.width === 0 || passou(r) || r.left < area.x0 - 1 || r.right > area.x1 + 1) {
          pend.delete(e);
          concluir(e);
        }
      }
    };
    return {
      preparar: () => els.forEach((e) => pend.add(e)),
      pronto: () => [...pend].some((e) => ok(e.getBoundingClientRect())),
      /** Algum alvo já está entrando na tela (ainda pode não caber): hora de convocar a equipe, que se forma enquanto ele chega. */
      chegando: () =>
        [...pend].some((e) => {
          const r = e.getBoundingClientRect();
          return r.width > 0 && r.top < area.y1 - 0.18 * (area.y1 - area.y0) && r.bottom > area.y0;
        }),
      varrer,
      /** Tira da fila e devolve os alvos deste passe (os que estão à vista agora). */
      tomar: () => {
        varrer();
        lote = [...pend].filter((e) => ok(e.getBoundingClientRect()));
        lote.forEach((e) => pend.delete(e));
        return lote;
      },
      finalizar: (tudo: boolean) => {
        lote.forEach(concluir);
        lote = [];
        if (tudo) {
          pend.forEach(concluir);
          pend.clear();
        }
      },
      restam: () => pend.size > 0,
      foraDaVista: () =>
        lote.length > 0 &&
        lote.every((e) => {
          const r = e.getBoundingClientRect();
          return r.bottom < area.y0 || r.top > area.y1;
        }),
    };
  };
  let atores: NonNullable<Window["__jardimAtores"]> = [];
  /** Pinta um droide medindo a caixa do que saiu na tela. */
  const qa = !!window.__jardimQA;
  const medido = <R>(tipo: string, pintar: () => R): R => {
    if (!qa) return pintar();
    P.medir();
    const out = pintar();
    const c = P.parar();
    if (c) atores.push({ tipo, x0: c[0] / DPR, y0: c[1] / DPR, x1: c[2] / DPR, y1: c[3] / DPR });
    return out;
  };

  const letreiro = document.querySelector<HTMLElement>("[data-letreiro]");
  const palavras = [...document.querySelectorAll<HTMLElement>("[data-palavra]")];
  const letrasDe = palavras.map((p) => [...p.querySelectorAll<HTMLElement>("[data-letra]")]);
  const provas = [...document.querySelectorAll<HTMLElement>("[data-prova]")];
  const corpo = document.querySelector<HTMLElement>("[data-corpo]");
  const secoes = [...document.querySelectorAll<HTMLElement>("[data-secao]")];
  const palco = document.getElementById("inicio");
  const retrato = document.querySelector<HTMLElement>("[data-retrato]");
  const janela = retrato?.querySelector<HTMLElement>(".janela") ?? null;
  const gancho = retrato?.querySelector<HTMLElement>(".gancho") ?? null;
  const topo = document.querySelector<HTMLElement>("[data-topo]");
  const nav = topo?.querySelector<HTMLElement>(".nav") ?? null;
  const itensMenu = topo ? [topo.querySelector<HTMLElement>(".marca"), ...(nav ? [...nav.children] : [])].filter((e): e is HTMLElement => !!e) : [];
  const botao = document.querySelector<HTMLButtonElement>("[data-orquestrador]");
  const contato = document.getElementById("contato");
  /** Rodapé "De onde veio o guia?": aberto, o guia vai até o balão e o acende com a lanterna. */
  const historia = document.querySelector<HTMLDetailsElement>("[data-historia]");
  const balaoHistoria = historia?.querySelector<HTMLElement>(".historia-balao") ?? null;
  let luzHistoria: string | undefined;
  /** Chegou ao balão nesta abertura (o "ok" é uma vez por abertura). */
  let chegouHistoria = false;
  const linkDireto = document.querySelector<HTMLAnchorElement>("[data-direto]");

  // página sem palco (caso): não há entrada a esperar
  if (!letreiro || !palco || !botao) {
    html.classList.remove(ESPERA);
    energia.estado = "on";
  }
  let direto = sessao(CHAVE_DIRETO) === "1";
  const momentosLigados = () => !rm && !direto;

  /* ---------- medida: margem livre decide borda × encaixe ---------- */
  const textoDireita = () => {
    const ref = document.querySelector<HTMLElement>(".secao, .caso-pagina");
    if (!ref) return vw;
    const r = ref.getBoundingClientRect();
    return r.right - parseFloat(getComputedStyle(ref).paddingRight || "0");
  };
  const medir = () => {
    vw = window.innerWidth;
    vh = window.innerHeight;
    area = areaVisivel();
    canvas.width = Math.round(vw * DPR);
    canvas.height = Math.round(vh * DPR);
    canvas.style.width = vw + "px";
    canvas.style.height = vh + "px";
    borda = vw >= 761 && vw - textoDireita() >= 118;
    K = borda ? 3 : 2;
  };
  medir();
  /** Escala do Orquestrador na entrada: maior, sozinho no centro. */
  const KE = () => K + 1;

  /* ---------- ponteiro do visitante ---------- */
  const ponteiro = { x: -1e4, y: -1e4, t: -99, toque: false };
  let T = performance.now() / 1000;
  const aoMover = (e: PointerEvent) => {
    // no toque, arrastar é rolar: só o toque em si (pointerdown) conta
    if (e.pointerType === "touch") return;
    ponteiro.x = e.clientX;
    ponteiro.y = e.clientY;
    ponteiro.t = T;
    ponteiro.toque = false;
  };
  /**
   * Toque (ou clique): o visitante "aparece" ali por um instante e os visores
   * viram para ele. No toque conta o pointerup: um arrasto que vira rolagem
   * termina em pointercancel e não chega aqui.
   */
  const aoTocar = (e: PointerEvent) => {
    if ((e.type === "pointerup") !== (e.pointerType === "touch")) return;
    ponteiro.x = e.clientX;
    ponteiro.y = e.clientY;
    ponteiro.t = T;
    ponteiro.toque = e.pointerType === "touch";
  };
  /** Um toque é um instante só (não há ponteiro pairando): alcança mais longe. */
  const pertoDoPonteiro = (x: number, y: number, raio: number) =>
    T - ponteiro.t < 1.6 && Math.hypot(ponteiro.x - x, ponteiro.y - y) < raio * (ponteiro.toque ? 2.5 : 1);
  /* ---------- guia (posições em px da tela) ---------- */
  const emEspera = html.classList.contains(ESPERA);
  const guia = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    braco: 0,
    face: -1 as 1 | -1,
    modo: (emEspera ? "espera" : "companheiro") as Modo,
    hist: [] as (EstadoVoo & { t: number; sy: number })[],
    /** Lanterna em px da tela. */
    lanterna: [0, 0] as [number, number],
    okDesde: -9,
    /** Escala atual de desenho; voa de KE para K quando vira guia. */
    kg: emEspera ? KE() : K,
    kgDe: 0,
    voouEm: -9,
    brilho: 0,
    hover: false,
    foco: false,
    /** Envoltória (0–1) do visor virado para o ponteiro. */
    olhar: 0,
    /** Instantes do último clique (ping): clarão da lanterna e fumaça de dados. */
    flare: -9,
    puff: -9,
    /** Celular: vão livre (px da tela) onde o guia se encaixa, e a escala dele (1 ou menor, se não há vão do tamanho dele). */
    vao: null as [number, number] | null,
    esc: 1,
    escAlvo: 1,
    vaoEm: -9,
  };
  /**
   * A rolagem do visitante, como o guia a sente: velocidade suavizada (px/s, a
   * partir do scrollY de cada quadro) e um sentido com histerese — só vira com
   * rolagem de verdade (> LIG), só volta a "parado" depois de um instante
   * abaixo de DESL; tremidas e toques curtos não trocam o sentido.
   */
  const rol = {
    y: window.scrollY,
    t: T,
    v: 0,
    dir: 0 as -1 | 0 | 1,
    /** Último quadro com rolagem perceptível. */
    moveuEm: -9,
    paradoEm: -9,
    /** Envoltórias (0–1) das reações: descendo, subindo. */
    desce: 0,
    sobe: 0,
    /** Atraso (px da tela) do guia na rolagem rápida, e se ainda falta alcançar. */
    atraso: 0,
    atrasou: false,
    sentidoAtraso: 0,
    tranco: -9,
    /** Chegou ao Contato (fim da página) e já fez o "ok" dessa chegada. */
    chegou: false,
    chegadas: 0,
  };
  const ROL_LIG = 90, ROL_DESL = 25, ROL_RAPIDA = 1500;
  /** Altura da página, em cache: ler scrollHeight em todo quadro força layout. */
  let alturaPagina = document.documentElement.scrollHeight;
  const observaAltura = new ResizeObserver(() => (alturaPagina = document.documentElement.scrollHeight));
  observaAltura.observe(document.body);
  const sentirRolagem = () => {
    // tempo real entre quadros (o dt do desenho é limitado; aqui não pode ser)
    const dt = T - rol.t;
    rol.t = T;
    const sy = window.scrollY;
    const d = sy - rol.y;
    rol.y = sy;
    if (dt <= 0) return;
    const inst = clamp(d / dt, -6000, 6000);
    rol.v += (inst - rol.v) * Math.min(1, dt * 7);
    const av = Math.abs(rol.v);
    if (av >= ROL_DESL) rol.moveuEm = T;
    if (rol.v > ROL_LIG) rol.dir = 1;
    else if (rol.v < -ROL_LIG) rol.dir = -1;
    else if (rol.dir !== 0 && T - rol.moveuEm > 0.22) {
      rol.dir = 0;
      rol.paradoEm = T;
    }
  };

  /*
   * Celular: o guia nunca fica translúcido. Ele se encaixa num vão livre perto
   * da seção (ao lado do título, entre blocos, margem); sem vão do tamanho
   * dele, encosta menor na borda da tela, onde cobre o mínimo.
   */
  const TEXTOS = "p, h1, h2, h3, li, dd, dt, a, span, b, img, svg, figure, button, .janela";
  const MIDIA = "img, svg, figure, button, .janela";
  const faixa = document.createRange();
  /** Caixas do conteúdo (linhas de texto e mídia) em coordenadas da página; refeito de vez em quando. */
  let obstaculos: { em: number; caixas: Caixa[] } = { em: -9, caixas: [] };
  const mapearObstaculos = () => {
    const sx = window.scrollX, sy = window.scrollY;
    const caixas: Caixa[] = [];
    const push = (r: DOMRect) => {
      if (r.width >= 2 && r.height >= 2) caixas.push({ x0: r.left + sx, y0: r.top + sy, x1: r.right + sx, y1: r.bottom + sy });
    };
    for (const el of document.querySelectorAll<HTMLElement>(TEXTOS)) {
      const r = el.getBoundingClientRect();
      // o botão do próprio guia não é obstáculo (senão o guia fugiria dele)
      if (r.width === 0 || r.bottom < -vh || r.top > 2 * vh || el.closest(".palco > .mundo") || el.closest("[data-guia-btn]")) continue;
      if (el.matches(MIDIA)) push(r);
      else {
        faixa.selectNodeContents(el);
        // só linhas de texto: caixas grandes de blocos internos já têm os próprios textos
        for (const q of faixa.getClientRects()) if (q.height <= 90) push(q);
      }
    }
    obstaculos = { em: T, caixas };
  };
  /** Quanto do conteúdo (px² em coordenadas da tela, com folga de 3 px) cai sob a caixa do guia centrada em (x, y) na escala k. */
  const coberto = (x: number, y: number, k: number) => {
    const sx = window.scrollX, sy = window.scrollY;
    const a0 = x - 15 * k, a1 = x + 15 * k, b0 = y - 16 * k, b1 = y + 17 * k;
    let tot = 0;
    for (const c of obstaculos.caixas) {
      const w = Math.min(a1, c.x1 - sx - 3) - Math.max(a0, c.x0 - sx + 3);
      if (w <= 0) continue;
      const h = Math.min(b1, c.y1 - sy - 3) - Math.max(b0, c.y0 - sy + 3);
      if (h > 0) tot += w * h;
    }
    return tot;
  };
  const encaixarGuia = (ancora: [number, number]) => {
    const pequena = Math.max(1, Math.floor(0.75 * K * DPR)) / (K * DPR);
    if (T - obstaculos.em > 0.6) mapearObstaculos();
    const livre = (x: number, y: number, e: number) => coberto(x, y, K * e) === 0;
    // o vão atual continua valendo: o guia não pula à toa
    if (guia.vao && livre(guia.vao[0], guia.vao[1], guia.escAlvo) && T - guia.vaoEm < 1.2) return;
    const busca = (e: number): [number, number][] => {
      const k = K * e;
      const xa = area.x0 + MARGEM + 18 * k, xb = area.x1 - MARGEM - 18 * k;
      const ya = area.y0 + MARGEM + 17 * k, yb = area.y1 - MARGEM - 19 * k;
      const out: [number, number][] = [];
      for (let y = ya; y <= yb; y += 14) {
        for (let x = xb; x >= xa; x -= 16) if (livre(x, y, e)) out.push([x, y]);
      }
      return out;
    };
    const custo = (c: [number, number]) => Math.hypot((c[0] - ancora[0]) * 0.5, c[1] - ancora[1]);
    let achou: [number, number] | null = null;
    let esc = 1;
    for (const e of [1, pequena]) {
      const cands = busca(e);
      if (cands.length) {
        achou = cands.reduce((m, c) => (custo(c) < custo(m) ? c : m));
        esc = e;
        break;
      }
    }
    if (!achou) {
      // nada livre: o menor, encostado na borda da direita ou da esquerda, onde cobre menos
      esc = pequena;
      const k = K * esc;
      const ya = area.y0 + MARGEM + 17 * k, yb = area.y1 - MARGEM - 19 * k;
      let melhor = Infinity;
      for (const x of [area.x1 - MARGEM - 18 * k, area.x0 + MARGEM + 18 * k])
        for (let y = ya; y <= yb; y += 14) {
          const c = coberto(x, y, k) + custo([x, y]) * 0.01;
          if (c < melhor) [melhor, achou] = [c, [x, y]];
        }
    }
    // o vão atual ainda serve e o novo não é bem melhor: fica
    if (guia.vao && achou && esc === guia.escAlvo && livre(guia.vao[0], guia.vao[1], esc) && custo(achou) > custo(guia.vao) - 60) achou = guia.vao;
    guia.vao = achou;
    guia.escAlvo = esc;
    guia.vaoEm = T;
  };

  const ancoraEspera = (): [number, number] => {
    const r = botao!.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2 - 4];
  };
  const secaoAtiva = () => {
    const linha = vh * 0.42;
    for (const s of secoes) {
      const r = s.getBoundingClientRect();
      if (r.top <= linha && r.bottom > linha) return s;
    }
    return null;
  };
  const posCompanheiro = (yAlvoPx?: number): [number, number] => {
    if (!borda) return guia.vao ?? [vw - 13 * K, vh - 22 * K];
    const td = textoDireita();
    const x = Math.min(td + (vw - td) / 2, vw - 48);
    let y = vh * 0.44;
    if (yAlvoPx !== undefined) y = clamp(yAlvoPx, vh * 0.2, vh * 0.72);
    return [x, y];
  };

  let iluminado: HTMLElement | null = null;
  const iluminar = (h: HTMLElement | null) => {
    if (h === iluminado) return;
    iluminado?.classList.remove("iluminado");
    h?.classList.add("iluminado");
    iluminado = h;
  };

  /* ---------- momentos ---------- */
  const visivel = (el: Element) => {
    const r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < vh && r.width > 0;
  };
  const segsDe = (els: Element[], f: (r: DOMRect, el: Element) => Seg) => () => els.map((el) => f(el.getBoundingClientRect(), el));

  const momentos: Momento[] = [];
  const porId = (id: string) => document.querySelector<HTMLElement>(`[data-momento="${id}"]`);

  // M1 — o palco: 4 operadores montam a primeira tela
  const marcar = (el: Element | null | undefined, c: string) => el?.classList.add(c);
  const hero: Momento | null =
    letreiro && palco && botao
      ? {
          id: "hero",
          secao: palco,
          estado: emEspera ? "pendente" : "feito",
          t0: 0,
          ops: [],
          fim: 0,
          preparar: () => {},
          pronto: () => false, // começa pelo toque no Orquestrador, não pela rolagem
          comecar: () => {
            const fs = parseFloat(getComputedStyle(letreiro).fontSize);
            // só monta o que está inteiro na tela (celular, tela baixa): nenhum
            // operador trabalha fora da vista; o resto aparece quando a entrada fecha
            const provasVis = provas.filter((p) => aVista(p.getBoundingClientRect()));
            const retratoVis = !!gancho && aVista(gancho.getBoundingClientRect(), 30, 0);
            const B = (i: number) => BASE_OPS + i * 0.12;
            // encaixa as letras do nome, uma a uma
            const letrasOp = novoOperador(
              "wrench",
              "letras",
              1,
              segsDe(palavras, (r, el) => {
                const ls = letrasDe[palavras.indexOf(el as HTMLElement)];
                const pts = ls.map((l): [number, number] => {
                  const b = l.getBoundingClientRect();
                  return [b.left + b.width / 2, b.top + fs * 0.16];
                });
                return { x0: r.left, x1: r.right, y: r.top, el, pts, dur: ls.length * 0.085 };
              }),
              T_TRABALHO,
              560,
              { base: B(0), viagem: 0.3 },
            );
            // pendura o quadro do retrato no prego
            const quadroOp =
              retrato && gancho && retratoVis
                ? novoOperador(
                    "box",
                    "retrato",
                    2,
                    () => {
                      const g = gancho.getBoundingClientRect();
                      const x = g.left + g.width / 2;
                      return [{ x0: x - 40, x1: x, y: g.top - 4, el: retrato, pts: [[x, g.top - 2]], dur: 0.7 }];
                    },
                    T_TRABALHO,
                    400,
                    { base: B(1), carga: "quadro", soltaEm: 0.5, viagem: 0.36 },
                  )
                : null;
            // assenta as provas
            const provasOp = novoOperador(
              "box",
              "provas",
              3,
              segsDe(provasVis, (r, el) => {
                const b = el.querySelector("b")!.getBoundingClientRect();
                const x = b.left + Math.min(b.width, 160) * 0.4;
                return { x0: x - 30, x1: x, y: b.top - 16, el, pts: [[x, b.top - 16]], dur: 0.5 };
              }),
              T_TRABALHO,
              420,
              { base: B(2), carga: "ficha", soltaEm: 0.55, viagem: 0.3 },
            );
            // liga o menu, item a item
            const menuOp = itensMenu.length
              ? novoOperador(
                  "wrench",
                  "menu",
                  4,
                  () => {
                    const vis = itensMenu.filter((e) => e.getBoundingClientRect().width > 0);
                    if (vis.length === 0) return [];
                    // pelo meio do item: rente ao topo, o corpo sairia da tela
                    const pts = vis.map((e): [number, number] => {
                      const b = e.getBoundingClientRect();
                      return [b.left + b.width / 2, b.top + b.height / 2];
                    });
                    return [{ x0: pts[0][0], x1: pts[pts.length - 1][0], y: pts[0][1], el: topo!, pts, dur: 0.22 * pts.length }];
                  },
                  T_TRABALHO,
                  900,
                  { base: B(3), viagem: 0.36 },
                )
              : null;
            return algum(letrasOp, quadroOp, provasOp, menuOp);
          },
          aplicar: (op, seg, prog) => {
            const s = op.segs()[seg];
            if (!s) return;
            if (op.papel === "letras") {
              const ls = letrasDe[seg] ?? [];
              const n = alcancados(op.traj.cums[seg], prog);
              for (let i = 0; i < n; i++) marcar(ls[i], "fixa");
              if (seg === letrasDe.length - 1 && n >= ls.length) marcar(corpo, "aceso");
            } else if (op.papel === "menu") {
              const vis = itensMenu.filter((e) => e.getBoundingClientRect().width > 0);
              const n = alcancados(op.traj.cums[seg], prog);
              if (n > 0) {
                marcar(topo, "ligado");
                marcar(nav, "ligado");
              }
              for (let i = 0; i < n; i++) marcar(vis[i], "ligado");
            } else if (prog >= (op.soltaEm ?? 0.5)) {
              marcar(s.el, op.papel === "retrato" ? "pendurado" : "posta");
            }
          },
          finalizar: () => {},
        }
      : null;
  if (hero) momentos.push(hero);

  // M2 — casos: a caixa é solta no lugar (pousa e abre); o rolo tarja o cliente
  const secCasos = porId("casos");
  if (secCasos) {
    const caixas = [...secCasos.querySelectorAll<HTMLElement>("[data-caixa]")];
    const tarjas = [...secCasos.querySelectorAll<HTMLElement>("[data-tarja]")];
    const entregar = (c: HTMLElement) => {
      if (!c.classList.contains("por-entregar")) return;
      c.classList.remove("por-entregar");
      c.classList.add("pousou", "entregue");
    };
    const tarjaDe = (c: HTMLElement) => c.querySelector<HTMLElement>("[data-tarja]");
    // a caixa pousa vinda de cima: precisa do alto dela (e do ar acima) na tela
    const filaCaixas = fila(
      caixas,
      (r) => aVista(r, 40, -r.height + 40),
      (r) => r.top - 40 < area.y0,
      (c) => {
        c.classList.remove("por-entregar");
        c.classList.add("entregue");
        tarjaDe(c)?.style.removeProperty("--pintado");
      },
    );
    momentos.push({
      id: "casos",
      secao: secCasos,
      estado: "pendente",
      t0: 0,
      ops: [],
      fim: 0,
      preparar: () => {
        caixas.forEach((c) => c.classList.add("por-entregar"));
        tarjas.forEach((t) => t.style.setProperty("--pintado", "0"));
        filaCaixas.preparar();
      },
      pronto: filaCaixas.pronto,
      chegando: filaCaixas.chegando,
      modelos: [
        { tool: "box", papel: "caixa", seed: 3, lado: 1 },
        { tool: "roller", papel: "rolo", seed: 4, lado: 1 },
      ],
      varrer: filaCaixas.varrer,
      restam: filaCaixas.restam,
      foraDaVista: filaCaixas.foraDaVista,
      comecar: (ini = T_TRABALHO) => {
        const vis = filaCaixas.tomar();
        const tv = vis.map(tarjaDe).filter((t): t is HTMLElement => !!t && aVista(t.getBoundingClientRect(), 24, 20));
        for (const t of vis.map(tarjaDe)) if (t && !tv.includes(t)) t.style.removeProperty("--pintado");
        const caixa = novoOperador(
          "box",
          "caixa",
          3,
          segsDe(vis, (r, el) => {
            const x = r.left + r.width * 0.5;
            return { x0: x - 60, x1: x, y: r.top - 8, el, pts: [[x, r.top - 8]], dur: 0.5 };
          }),
          ini,
          900,
          { soltaEm: 0.55, viagem: 0.35 },
        );
        const rolo = novoOperador(
          "roller",
          "rolo",
          4,
          segsDe(tv, (r, el) => ({ x0: r.left, x1: r.right, y: r.top + r.height / 2, el })),
          ini + 0.6,
          420,
          { viagem: 0.3 },
        );
        return algum(caixa, rolo);
      },
      aplicar: (op, seg, prog) => {
        const el = op.segs()[seg]?.el as HTMLElement | undefined;
        if (!el) return;
        if (op.tool === "box") {
          if (prog >= (op.soltaEm ?? 0.5)) entregar(el);
        } else el.style.setProperty("--pintado", prog.toFixed(3));
      },
      finalizar: filaCaixas.finalizar,
    });
  }

  let fimLeds: () => void = () => {};
  // M3 — números: cada batida da ferramenta acende um ponto da matriz; completo, o painel zumbe
  const secNum = porId("numeros");
  if (secNum) {
    const leds = [...secNum.querySelectorAll<SVGSVGElement>("[data-led]")];
    // pontos de cada matriz, em zigue-zague coluna a coluna (desce uma, sobe a outra)
    const pontosLed = new Map<SVGSVGElement, { c: SVGCircleElement; x: number; y: number }[]>();
    for (const l of leds) {
      const cols = [...l.querySelectorAll("g")].map((g, ci) => {
        const cs = [...g.querySelectorAll<SVGCircleElement>("circle.on")].map((c) => ({
          c,
          x: c.cx.baseVal.value,
          y: c.cy.baseVal.value,
        }));
        return ci % 2 ? cs.reverse() : cs;
      });
      pontosLed.set(l, cols.flat());
    }
    const zumbiu = new Set<SVGSVGElement>();
    // a matriz inteira na tela (o operador passa por todos os pontos dela); a que
    // passou do alto da tela, ou que nem cabe nela, acende na hora
    const filaLeds = fila(
      leds,
      (r) => aVista(r, 26, 16),
      (r) => r.top - 26 < area.y0 || r.height + 42 > area.y1 - area.y0,
      (l) => {
        l.classList.remove("apagada");
        l.querySelectorAll("circle.acesa").forEach((c) => c.classList.remove("acesa"));
      },
    );
    momentos.push({
      id: "numeros",
      secao: secNum,
      estado: "pendente",
      t0: 0,
      ops: [],
      fim: 0,
      preparar: () => {
        leds.forEach((l) => l.classList.add("apagada"));
        filaLeds.preparar();
      },
      pronto: filaLeds.pronto,
      chegando: filaLeds.chegando,
      modelos: [
        { tool: "wrench", papel: "led", seed: 5, lado: -1 },
        { tool: "wrench", papel: "led", seed: 6, lado: -1 },
      ],
      separar: 30,
      varrer: filaLeds.varrer,
      restam: filaLeds.restam,
      foraDaVista: filaLeds.foraDaVista,
      comecar: (ini = T_TRABALHO) => {
        const vis = filaLeds.tomar();
        // `parte`: 0 = a metade esquerda do painel, 1 = a direita (um painel só à vista: os dois operadores o dividem)
        const segDe = (parte?: 0 | 1) => (r: DOMRect, el: Element): Seg => {
          const svg = el as SVGSVGElement;
          const sc = r.width / (svg.viewBox.baseVal.width || r.width);
          // a ponta da chave bate no lado direito do ponto; o corpo fica à direita
          // (lado -1), sobre colunas ainda apagadas: o ponto aceso nunca fica coberto
          let pts = (pontosLed.get(svg) ?? []).map((p): [number, number] => [r.left + (p.x + 2.9) * sc + 1.6 * K, r.top + p.y * sc + 1]);
          let off = 0;
          if (parte !== undefined) {
            const meio = Math.floor(pts.length / 2);
            off = parte ? meio : 0;
            pts = parte ? pts.slice(meio) : pts.slice(0, meio);
          }
          return { x0: r.left, x1: r.right, y: r.top, el, pts, off, dur: clamp(pts.length / 60, 0.4, 0.9) };
        };
        // dois operadores dividem o trabalho: com 2+ painéis à vista, alternados (do mais alto ao mais
        // baixo); com um só, cada um faz uma metade dele. A seção termina na metade do tempo.
        vis.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top || a.getBoundingClientRect().left - b.getBoundingClientRect().left);
        const meus = (par: number) => vis.filter((_, i) => i % 2 === par);
        const um = vis.length === 1;
        return algum(
          novoOperador("wrench", "led", 5, segsDe(um ? vis : meus(0), segDe(um ? 0 : undefined)), ini, 300, { lado: -1, viagem: 0.25 }),
          novoOperador("wrench", "led", 6, segsDe(um ? vis : meus(1), segDe(um ? 1 : undefined)), ini + 0.12, 300, { lado: -1, viagem: 0.25 }),
        );
      },
      aplicar: (op, seg, prog) => {
        const sg = op.segs()[seg];
        const svg = sg?.el as SVGSVGElement | undefined;
        if (!svg) return;
        const pts = pontosLed.get(svg) ?? [];
        const off = sg.off ?? 0;
        const n = alcancados(op.traj.cums[seg], prog);
        for (let i = 0; i < n; i++) pts[off + i]?.c.classList.add("acesa");
        // o painel zumbe quando o último ponto dele acendeu (as duas metades, se divididas)
        if (n >= (sg.pts?.length ?? pts.length) && !zumbiu.has(svg) && pts.every((q) => q.c.classList.contains("acesa"))) {
          zumbiu.add(svg);
          svg.closest(".painel-led")?.classList.add("zumbe");
        }
      },
      finalizar: filaLeds.finalizar,
    });
    // depois que a equipe terminou (nenhum painel apagado, nenhum passe em curso): os pontos reagem ao ponteiro
    const momNum = momentos[momentos.length - 1];
    fimLeds = ligarLedsInterativos(
      leds,
      () => momNum.estado !== "rodando" && !leds.some((l) => l.classList.contains("apagada")),
      rm,
    );
  }

  // M4 — atividade: o operador percorre o mural e acende os dias REAIS em ordem cronológica
  const secAtiv = porId("atividade");
  const mural = secAtiv?.querySelector<HTMLElement>("[data-mural]");
  if (secAtiv && mural) {
    const rolo = mural.parentElement!;
    // no celular o mural rola de lado: começa mostrando as semanas mais recentes
    rolo.scrollLeft = rolo.scrollWidth;
    // a ordem do DOM é a cronológica (semana a semana, domingo a sábado)
    const dias = [...mural.querySelectorAll<HTMLElement>(".d.l1, .d.l2, .d.l3, .d.l4")];
    const nivel = (d: Element) => (d.classList.contains("l4") ? 4 : d.classList.contains("l3") ? 3 : 1);
    // O mural é uma fila de DIAS. Sem acender nada de graça: o dia por acender
    // continua no lugar, em cinza. O operador acende, em ordem cronológica, os
    // dias à vista na janela do mural (que rola de lado no celular) e SEGUE o
    // visitante: arrastou o mural ou rolou, ele continua nos dias que acabaram
    // de aparecer. Só o que a rolagem deixou para cima da tela acende na hora.
    const pend = new Set<HTMLElement>();
    let lote: HTMLElement[] = [];
    const lotePor = new WeakMap<Operador, HTMLElement[]>();
    const acender = (d: HTMLElement) => d.classList.add("acesa");
    const aceso = (d: HTMLElement) => d.classList.contains("acesa");
    const diaOk = (d: HTMLElement, j: DOMRect) => {
      const r = d.getBoundingClientRect();
      return r.left >= j.left && r.right <= j.right && aVista(r, 30, 16);
    };
    const diasOk = () => {
      const j = rolo.getBoundingClientRect();
      if (j.bottom < area.y0 || j.top > area.y1) return [];
      return dias.filter((d) => pend.has(d) && diaOk(d, j));
    };
    const varrerDias = () => {
      for (const d of pend) {
        if (d.getBoundingClientRect().bottom >= area.y0) continue;
        pend.delete(d);
        acender(d);
      }
    };
    momentos.push({
      id: "atividade",
      secao: secAtiv,
      estado: "pendente",
      t0: 0,
      ops: [],
      fim: 0,
      preparar: () => {
        mural.classList.add("apagado");
        dias.forEach((d) => pend.add(d));
      },
      pronto: () => diasOk().length > 0,
      chegando: () => {
        const r = rolo.getBoundingClientRect();
        return pend.size > 0 && r.width > 0 && r.top < area.y1 - 0.18 * (area.y1 - area.y0) && r.bottom > area.y0;
      },
      modelos: [{ tool: "wrench", papel: "mural", seed: 7, lado: 1 }],
      varrer: varrerDias,
      restam: () => pend.size > 0,
      // o lote saiu da tela (rolou para cima/baixo ou o mural foi arrastado): o passe acaba
      foraDaVista: () => {
        if (lote.length === 0) return false;
        const j = rolo.getBoundingClientRect();
        return lote.every((d) => {
          const r = d.getBoundingClientRect();
          return r.bottom < area.y0 || r.top > area.y1 || r.right < Math.max(j.left, area.x0) || r.left > Math.min(j.right, area.x1);
        });
      },
      // apareceram dias novos à vista enquanto o lote ainda tem dia por acender fora dela: troca de lote
      interromper: () => {
        if (lote.length === 0) return false;
        const j = rolo.getBoundingClientRect();
        return diasOk().length > 0 && lote.some((d) => !aceso(d) && !diaOk(d, j));
      },
      comecar: (ini = T_TRABALHO) => {
        varrerDias();
        const meus = diasOk();
        if (meus.length === 0) return [];
        meus.forEach((d) => pend.delete(d));
        lote = meus;
        const pesos = meus.map((d) => (nivel(d) === 4 ? 5 : nivel(d) === 3 ? 1.8 : 1));
        const total = pesos.reduce((a, b) => a + b, 0);
        const op = novoOperador(
          "wrench",
          "mural",
          7,
          () => {
            const pts = meus.map((d): [number, number] => {
              const r = d.getBoundingClientRect();
              return [r.left + r.width / 2, r.top + r.height / 2 - 4];
            });
            return [{ x0: pts[0][0], x1: pts[pts.length - 1][0], y: pts[0][1], el: mural, pts, pesos, dur: clamp(total * 0.05, 3, 6) }];
          },
          ini,
          620,
        );
        if (op) lotePor.set(op, meus);
        return algum(op);
      },
      aplicar: (op, seg, prog) => {
        const meus = lotePor.get(op);
        if (!meus) return;
        const n = alcancados(op.traj.cums[seg], prog);
        for (let i = 0; i < n; i++) acender(meus[i]);
      },
      brilho: (op, p) => {
        const d = lotePor.get(op)?.[p.k];
        return p.k >= 0 && d && nivel(d) === 4 && p.f > CHEGADA ? Math.sin(Math.PI * smooth(CHEGADA, 1, p.f)) : 0;
      },
      // o que o lote não alcançou volta para a fila (menos o que já passou do alto da tela); `tudo`: acende todo o resto
      finalizar: (tudo) => {
        for (const d of lote) {
          if (aceso(d)) continue;
          if (tudo || d.getBoundingClientRect().bottom < area.y0) acender(d);
          else pend.add(d);
        }
        lote = [];
        if (tudo) {
          pend.forEach(acender);
          pend.clear();
          mural.classList.remove("apagado");
        }
      },
    });
  }

  // Página de caso — a caixa do caso chega no ar, lacrada, e o operador a solta no topo
  const secCaso = porId("caso");
  const etiqueta = secCaso?.querySelector<HTMLElement>("[data-caso-caixa]");
  if (secCaso && etiqueta) {
    const entregar = () => {
      if (!etiqueta.classList.contains("por-entregar")) return;
      etiqueta.classList.remove("por-entregar");
      etiqueta.classList.add("pousou", "entregue");
    };
    const filaCaso = fila(
      [etiqueta],
      (r) => aVista(r, 40, -r.height + 40),
      (r) => r.top - 40 < area.y0,
      () => {
        etiqueta.classList.remove("por-entregar");
        etiqueta.classList.add("entregue");
      },
    );
    momentos.push({
      id: "caso",
      secao: secCaso,
      estado: "pendente",
      t0: 0,
      ops: [],
      fim: 0,
      preparar: () => {
        etiqueta.classList.add("por-entregar");
        filaCaso.preparar();
      },
      pronto: filaCaso.pronto,
      varrer: filaCaso.varrer,
      restam: filaCaso.restam,
      foraDaVista: filaCaso.foraDaVista,
      comecar: (ini = T_TRABALHO) =>
        filaCaso.tomar().length === 0
          ? []
          : algum(
          novoOperador(
            "box",
            "caixa",
            3,
            () => {
              const r = etiqueta.getBoundingClientRect();
              const x = r.left + Math.min(r.width * 0.5, 90);
              return [{ x0: x - 60, x1: x, y: r.top - 10, el: etiqueta, pts: [[x, r.top - 10]], dur: 0.62 }];
            },
            ini,
            900,
            { soltaEm: 0.55, viagem: 0.5, base: 0.5 },
          ),
        ),
      aplicar: (_op, _seg, prog) => {
        if (prog >= 0.55) entregar();
      },
      finalizar: filaCaso.finalizar,
    });
  }

  // Contato — só o guia: leva a mensagem ao tubo e acena
  const secCont = porId("contato");
  const tubo = secCont?.querySelector<HTMLElement>("[data-tubo]");
  let capsula: { x: number; y: number; a: number } | null = null;
  if (secCont && tubo) {
    momentos.push({
      id: "contato",
      secao: secCont,
      estado: "pendente",
      t0: 0,
      ops: [],
      fim: 3.4,
      preparar: () => {},
      // um bom pedaço do tubo na tela (o guia leva a mensagem até ele), mesmo
      // se a rolagem parou com o alto dele já acima da tela
      pronto: () => {
        const r = tubo.getBoundingClientRect();
        const h = area.y1 - area.y0;
        return r.width > 0 && r.top <= area.y1 - h * 0.25 && r.bottom >= area.y0 + h * 0.2;
      },
      comecar: () => [],
      aplicar: () => {},
      finalizar: () => (capsula = null),
      guia: (t) => {
        const r = tubo.getBoundingClientRect();
        const yMeio = clamp(r.top + r.height * 0.4, vh * 0.25, vh * 0.75);
        const alvo: [number, number] = [r.left - 30, yMeio];
        capsula = null;
        if (t > 1.1 && t < 2.4) {
          const L = guia.lanterna;
          const u = smooth(1.1, 1.5, t);
          const sobe = smooth(1.5, 2.4, t);
          const xTubo = r.left + r.width / 2;
          const yTopo = Math.max(r.top, -40);
          capsula = { x: lerp(L[0], xTubo, u), y: lerp(lerp(L[1], yMeio, u), yTopo, sobe), a: 1 - smooth(2.2, 2.4, t) };
        }
        const aceno = t > 2.3 && t < 3.3 ? 0.45 + 0.3 * Math.sin((t - 2.3) * 14) : t < 2.3 ? raiseAt(t, 2.2) * 0.7 : 0;
        return { alvo, braco: aceno, ok: t > 2.3 };
      },
    });
  }

  /* ---------- estados iniciais ---------- */
  if (momentosLigados()) {
    for (const m of momentos) {
      if (m.id === "hero") continue;
      // a equipe desta seção já rodou nesta sessão: final, sem convocar ninguém
      if (ran.has(m.id)) {
        m.estado = "feito";
        continue;
      }
      const r = m.secao.getBoundingClientRect();
      // a caixa do caso é o momento de abertura da página: roda mesmo já à vista
      // (se a página abriu com ela já para trás, a fila a entrega na hora)
      if (r.top > vh * 0.55 || m.id === "caso") {
        m.preparar();
        // o que já abriu para trás (volta com a rolagem restaurada) fica final antes da 1ª pintura
        m.varrer?.();
      } else m.estado = "feito";
    }
  } else {
    for (const m of momentos) if (m.id !== "hero") m.estado = "feito";
  }

  let atual: Momento | null = null;

  /** Guarda (sessão) onde o visitante está e que seções já tiveram a equipe, para a volta de uma página de caso. */
  const salvar = () => {
    if (!ehHome) return;
    const visitadas = momentos.filter((m) => m.id !== "hero" && (m.estado !== "pendente" || m.secao.getBoundingClientRect().top < area.y1)).map((m) => m.id);
    gravarJson(CHAVE_RAN, [...new Set([...ran, ...visitadas])]);
    gravarJson(CHAVE_RETORNO, { p: caminho, y: Math.round(window.scrollY) });
  };
  if (ehHome) salvarHome = salvar;
  if (qa) window.__jardimSessao = { restaurouY, ran: [...ran] };

  /** Encerra o passe; sem `tudo`, o momento volta a pendente se ainda há alvos esperando abaixo da tela. */
  const finalizarMomento = (m: Momento, tudo = false) => {
    m.finalizar(tudo);
    m.estado = !tudo && m.restam?.() ? "pendente" : "feito";
    m.ops = [];
    m.ocioso = false;
    if (atual === m) atual = null;
  };
  const comecarMomento = (m: Momento) => {
    m.t0 = T;
    m.estado = "rodando";
    FORMA = m.id === "hero" ? T_FORMA : T_FORMA_SEC;
    // seção que está chegando, sem nada ainda que caiba: a equipe se forma e espera na borda
    m.ops = m.id === "hero" ? m.comecar() : m.modelos && !m.pronto() ? esperar(m, m.modelos, T_TRABALHO_SEC) : m.comecar(T_TRABALHO_SEC);
    FORMA = T_FORMA;
    if (qa) (window.__jardimLog ??= []).push({ id: m.id, ops: m.ops.length, t: Math.round(T * 1000) / 1000 });
    if (!m.guia) {
      if (m.ops.length === 0) {
        finalizarMomento(m);
        return;
      }
      m.fim = m.ocioso ? Infinity : Math.max(...m.ops.map((o) => o.base + o.tD)) + 0.8;
    }
    atual = m;
  };

  /*
   * A equipe de uma seção: UMA convocação por seção e visita. Ela fica e vai
   * trabalhando nos itens que estão na tela (lote a lote, sem formar de novo);
   * sem item à vista, espera na borda de baixo; ao sair da seção, se desfaz.
   */
  const pontas = (m: Momento) => new Map(m.ops.filter((o) => o.tip).map((o) => [o.seed, o.tip!] as [number, [number, number]]));
  /** Conclui o lote e devolve a equipe ao trabalho no próximo lote à vista (ou a faz esperar). */
  const seguir = (m: Momento) => {
    CONT = pontas(m);
    FORMA = T_FORMA_SEC;
    m.ocioso = false; // `esperar` volta a ligar, se for o caso
    m.finalizar(false);
    m.varrer?.();
    let ops: Operador[] = [];
    if (m.pronto()) ops = m.comecar(T_CONT);
    else if (m.restam?.()) ops = esperar(m);
    CONT = null;
    FORMA = T_FORMA;
    if (ops.length === 0) return dissolver(m);
    m.ops = ops;
    m.t0 = T - T_CONT;
    m.fim = m.ocioso ? Infinity : Math.max(...ops.map((o) => o.base + o.tD)) + 0.8;
  };
  /** Sem item à vista: a equipe pousa na borda de baixo, esperando o próximo aparecer. */
  const esperar = (m: Momento, modelos: NonNullable<Momento["modelos"]> = m.ops, ini = T_CONT) => {
    m.ocioso = true;
    return modelos.map((o, i) => {
      const op = novoOperador(
        o.tool,
        o.papel,
        o.seed,
        () => {
          // equipe com distância mínima (números): quem trabalha primeiro (à esquerda) espera à esquerda, para os caminhos não se cruzarem
          const lugar = m.separar ? modelos.length - 1 - i : i;
          // (o corpo fica 12 px lógicos à direita da ponta: a ponta mais à direita deixa o corpo inteiro na tela)
          const xd = Math.min(borda ? Math.min(textoDireita() + (vw - textoDireita()) / 2, vw - 48) : area.x1 - 40, area.x1 - MARGEM - 30 * K);
          const x = xd - lugar * 30 * K;
          return [{ x0: x, x1: x, y: area.y1 - 70, el: m.secao, dur: 600, ocioso: true }];
        },
        ini,
        300,
        { lado: o.lado, carga: o.carga, soltaEm: 0, viagem: 0.5 },
      );
      if (op) op.ocioso = true;
      return op;
    }).filter((o): o is Operador => !!o);
  };
  /** Equipes que já largaram a vez e ainda estão se desfazendo (a próxima seção já pode chamar a dela). */
  const saindo: { m: Momento; ops: Operador[]; t0: number; fim: number }[] = [];
  /**
   * A equipe acabou ou saiu da seção: o que sobrou fica final, os operadores se
   * desfazem em bits (curto) e a vez passa na hora para a próxima seção.
   */
  const dissolver = (m: Momento) => {
    const t = T - m.t0;
    const ops = m.ops.filter((o) => {
      const to = t - o.base - o.atraso;
      if (to < o.forma) return false; // ainda nem tinha se formado
      if (to < o.traj.fim) o.tD = Math.min(o.tD, to); // trabalho feito: ainda faz o "ok" antes de se desfazer
      return true;
    });
    if (ops.length) saindo.push({ m, ops, t0: m.t0, fim: T + Math.max(...ops.map((o) => o.tD - (t - o.base - o.atraso))) + 1 });
    finalizarMomento(m, true);
  };
  /** Passo da equipe a cada quadro. */
  const conduzir = (m: Momento, saiu: boolean) => {
    if (saiu) return dissolver(m);
    const t = T - m.t0;
    const lote = m.ops.every((o) => t - o.base - o.atraso >= o.traj.fim) || !!m.foraDaVista?.();
    if (m.ocioso) {
      m.varrer?.();
      if (!m.restam?.()) dissolver(m);
      else if (m.pronto() && m.ops.every((o) => t - o.base - o.atraso >= o.forma + 0.12)) seguir(m);
      return;
    }
    if (!lote) {
      if (m.interromper?.()) seguir(m);
      return;
    }
    // lote feito: se ainda há item para vir, a equipe segue; senão se desfaz e libera a vez
    if (m.restam?.()) seguir(m);
    else dissolver(m);
  };

  /* ---------- entrada: começar, terminar, pular ---------- */
  let focoNaEntrada = false;
  let entradaAberta = emEspera && !!hero;

  /*
   * Trava da rolagem (só com JS: a classe `espera` vem do script antes da
   * pintura). O CSS de `html.espera` já tira a rolagem do teclado, da roda e da
   * barra, e o rubber-band/puxar-para-atualizar (overflow, overscroll-behavior,
   * touch-action); aqui ficam a roda e o arrasto (iOS antigo), as teclas, o que
   * a página faria sozinha (foco, âncora) e o `inert` do resto da página, para
   * o Tab não levar o foco para baixo do escuro. Só saem da entrada: o
   * Orquestrador (constrói e termina no portfólio), "ir direto" e Esc.
   */
  const TECLAS_ROLAGEM = new Set([" ", "Spacebar", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"]);
  const foraDaEntrada = () =>
    [topo, document.querySelector<HTMLElement>(".palco-texto"), retrato, ...secoes.filter((s) => s !== palco), document.querySelector<HTMLElement>(".rodape")].filter(
      (e): e is HTMLElement => !!e,
    );
  let travada = false;
  const semRolar = (e: Event) => {
    // dois dedos é pinça (zoom, acessibilidade): continua valendo
    if ((e as TouchEvent).touches?.length > 1) return;
    if (e.cancelable) e.preventDefault();
  };
  const semTeclaDeRolar = (e: KeyboardEvent) => {
    if (!TECLAS_ROLAGEM.has(e.key)) return;
    // Espaço num botão ou link ativa o controle (o Orquestrador); não é rolagem
    if ((e.key === " " || e.key === "Spacebar") && (e.target as Element | null)?.closest?.("button, a")) return;
    e.preventDefault();
  };
  const noTopo = () => {
    // com zoom de pinça, o pan do zoom pode mexer na rolagem: não briga com ele
    if ((window.visualViewport?.scale ?? 1) > 1.01) return;
    if (window.scrollX !== 0 || window.scrollY !== 0) window.scrollTo({ left: 0, top: 0, behavior: "instant" });
  };
  function travar() {
    if (travada) return;
    travada = true;
    noTopo();
    foraDaEntrada().forEach((e) => (e.inert = true));
    window.addEventListener("wheel", semRolar, { passive: false });
    window.addEventListener("touchmove", semRolar, { passive: false });
    window.addEventListener("keydown", semTeclaDeRolar);
    window.addEventListener("scroll", noTopo, { passive: true });
  }
  function destravar() {
    if (!travada) return;
    travada = false;
    foraDaEntrada().forEach((e) => (e.inert = false));
    window.removeEventListener("wheel", semRolar);
    window.removeEventListener("touchmove", semRolar);
    window.removeEventListener("keydown", semTeclaDeRolar);
    window.removeEventListener("scroll", noTopo);
  }
  if (entradaAberta) travar();

  /** Fecha a entrada: a página fica no estado final e o guia voa para a margem. */
  function fecharEntrada() {
    if (!entradaAberta) return;
    entradaAberta = false;
    destravar();
    const foco = document.activeElement;
    const focoAqui = focoNaEntrada || foco === botao || foco === linkDireto;
    html.classList.remove(ESPERA, CONSTRUINDO);
    energia.estado = "on";
    sessao(CHAVE_VISTO, "1");
    if (focoAqui) document.querySelector<HTMLElement>(".palco-corpo .btn")?.focus({ preventScroll: true });
    if (guia.modo !== "companheiro") {
      guia.modo = "companheiro";
      guia.kgDe = guia.kg;
      guia.voouEm = T;
      guia.okDesde = T;
    }
  }
  /** Pular ("ir direto", Esc, "pular para o conteúdo", bfcache): estado final na hora, sem o time. */
  function pularEntrada() {
    if (hero && hero.estado !== "feito") {
      hero.estado = "feito";
      hero.ops = [];
      if (atual === hero) atual = null;
    }
    fecharEntrada();
  }
  const iniciarConstrucao = () => {
    if (!hero || hero.estado !== "pendente") return;
    if (rm) return pularEntrada();
    focoNaEntrada = document.activeElement === botao;
    // o foco não pode ficar num botão que some: vai para o "ir direto", que continua na tela
    if (focoNaEntrada) linkDireto?.focus({ preventScroll: true });
    html.classList.add(CONSTRUINDO);
    guia.modo = "construcao";
    energia.estado = "cascata";
    energia.t0 = T + CASC_INI;
    energia.dur = CASC_DUR;
    comecarMomento(hero);
    // sem operador nenhum (nada a montar): a página fica final na hora, nunca presa no escuro
    if ((hero.estado as Momento["estado"]) === "feito") fecharEntrada();
  };
  const aoDireto = (e: Event) => {
    e.preventDefault();
    direto = true;
    sessao(CHAVE_DIRETO, "1");
    if (atual) finalizarMomento(atual, true);
    pularEntrada();
    for (const m of momentos) if (m.estado !== "feito") finalizarMomento(m, true);
    document.getElementById("conteudo")?.focus({ preventScroll: true });
  };
  /** Antes de qualquer link sair desta página: a home guarda o ponto; "Voltar ao portfólio" avisa a home. */
  const aoSairPorLink = (e: MouseEvent) => {
    const a = (e.target as Element | null)?.closest<HTMLAnchorElement>("a[href]");
    if (!a || a.target === "_blank" || a.origin !== location.origin) return;
    if (a.closest(".voltar")) sessao(CHAVE_VOLTA, String(Date.now()));
    if (a.pathname.replace(/\/+$/, "") !== caminho) salvar();
  };
  const aoClicar = (e: MouseEvent) => {
    const alvo = e.target as Element | null;
    if (entradaAberta) {
      if (alvo?.closest("[data-direto]")) return; // tratado no próprio link
      if (alvo?.closest("a")) return pularEntrada(); // o "pular para o conteúdo" (teclado): página final
      // só o Orquestrador (e a dica colada nele) começa; um toque perdido não faz nada
      if (hero?.estado === "pendente" && alvo?.closest("[data-orquestrador], [data-dica]")) iniciarConstrucao();
      return;
    }
    if (alvo?.closest("[data-guia-btn]")) return pingar();
    const item = alvo?.closest<HTMLElement>("[data-item]");
    if (item && !rm) conferir(item);
  };
  const aoTecla = (e: KeyboardEvent) => {
    if (e.key === "Escape" && entradaAberta) aoDireto(e);
  };
  // hover só de mouse/caneta: no toque o pointerenter viria sem um pointerleave confiável
  const aoHover = (v: boolean) => (e: Event) => {
    if ((e as PointerEvent).pointerType !== "touch") guia.hover = v;
  };
  const aoFoco = (v: boolean) => () => (guia.foco = v);
  document.addEventListener("click", aoSairPorLink, true);
  document.addEventListener("click", aoClicar);
  document.addEventListener("keydown", aoTecla);
  window.addEventListener("pointermove", aoMover, { passive: true });
  window.addEventListener("pointerdown", aoTocar, { passive: true });
  window.addEventListener("pointerup", aoTocar, { passive: true });
  linkDireto?.addEventListener("click", aoDireto);
  const escutasBotao: [string, (e: Event) => void][] = [
    ["pointerenter", aoHover(true)],
    ["pointerleave", aoHover(false)],
    ["focus", aoFoco(true)],
    ["blur", aoFoco(false)],
  ];
  escutasBotao.forEach(([n, f]) => botao?.addEventListener(n, f));

  /* ---------- o Orquestrador é um botão: um clique manda um "ping" ao jardim ---------- */
  /*
   * Depois da entrada, um botão transparente (44×44 no mínimo) acompanha o
   * corpo do guia. Nunca recebe o foco sozinho nem ao clicar com o mouse, e não
   * rola nada: o clique só faz o visor "ok", o clarão da lanterna e uma onda
   * que atravessa o jardim (LEDs dos racks acendem por distância). Três cliques
   * em 2 s chamam uma equipe pequena que orbita o guia e se desfaz.
   */
  const pt = html.lang.toLowerCase().startsWith("pt");
  const guiaBtn = document.createElement("button");
  guiaBtn.type = "button";
  guiaBtn.className = "guia-btn";
  guiaBtn.setAttribute("data-guia-btn", "");
  guiaBtn.setAttribute("aria-label", pt ? "Orquestrador: enviar um ping ao jardim" : "Orchestrator: ping the garden");
  guiaBtn.hidden = true;
  // o mouse não rouba o foco (o teclado continua chegando nele com Tab)
  guiaBtn.addEventListener("mousedown", (e) => e.preventDefault());
  document.body.append(guiaBtn);
  let btnX = -1e4, btnY = -1e4;
  const posicionarBotao = (x: number, y: number, mostrar: boolean) => {
    if (guiaBtn.hidden === mostrar) guiaBtn.hidden = !mostrar;
    if (Math.abs(x - btnX) > 0.4 || Math.abs(y - btnY) > 0.4) {
      btnX = x;
      btnY = y;
      guiaBtn.style.transform = `translate(${(x - 24).toFixed(1)}px, ${(y - 24).toFixed(1)}px)`;
    }
  };
  const cliquesGuia: number[] = [];
  /** Equipe do ovo de páscoa (3 operadores por vez, 6 s de intervalo). */
  const equipesGuia: { t0: number; seeds: number[]; ang0: number; pix: (Pix[] | undefined)[]; dis: (Pix[] | undefined)[] }[] = [];
  let equipeEm = -99;
  function pingar() {
    guia.okDesde = T;
    guia.flare = T;
    if (rm) {
      // movimento reduzido: só o visor "ok" (o guia parado é redesenhado um instante)
      desenharParado(true);
      setTimeout(() => desenharParado(), 700);
      return;
    }
    guia.puff = T;
    energia.ping = { x: guia.x, y: guia.y - 4 * guia.kg, t0: performance.now() / 1000 };
    const agora = performance.now() / 1000;
    while (cliquesGuia.length && agora - cliquesGuia[0] > 2) cliquesGuia.shift();
    cliquesGuia.push(agora);
    if (cliquesGuia.length >= 3 && agora - equipeEm > 6) {
      equipeEm = agora;
      cliquesGuia.length = 0;
      equipesGuia.push({ t0: T, seeds: [71, 83, 97], ang0: hash(T) * 6.28, pix: [], dis: [] });
    }
  }

  /* ---------- conferência: o operador mais próximo confere o item clicado ---------- */
  const verificadores: Verificador[] = [];
  function conferir(el: HTMLElement) {
    if (verificadores.some((v) => v.el === el)) return;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    // um operador do momento em curso, perto, larga o que faz e confere
    let melhor: Operador | null = null, dist = 340;
    for (const op of atual?.ops ?? []) {
      if (!op.agora) continue;
      const d = Math.hypot(op.agora[0] - cx, op.agora[1] - cy);
      if (d < dist) [melhor, dist] = [op, d];
    }
    if (melhor) {
      melhor.checkDesde = T;
      melhor.checkPausa = 0;
      el.classList.remove("conferido");
      void el.offsetWidth;
      el.classList.add("conferido");
      return;
    }
    // ninguém perto: um operador nasce da lanterna, confere e se desfaz
    if (verificadores.length >= 3) return;
    verificadores.push({ el, t0: T, seed: 40 + verificadores.length * 13 + Math.floor(hash(T) * 50), marcado: false });
  }

  /* ---------- desenho ---------- */
  const histEm = (te: number): EstadoVoo | null => {
    const h = guia.hist;
    // os bits ficam onde foram soltos na página: rolando para baixo, o rastro
    // se estica para cima (para trás); com limite, para não virar um risco
    const lim = borda ? 80 : 36;
    for (let i = h.length - 1; i >= 0; i--)
      if (h[i].t <= te) {
        const dy = clamp((rol.y - h[i].sy) * 0.5, -lim, lim);
        return { ...h[i], x: h[i].x / guia.kg, y: (h[i].y - dy) / guia.kg };
      }
    return null;
  };

  const desenharOp = (m: Momento, op: Operador, tm: number, dt: number, grupo: Operador[] = m.ops) => {
    const ponta = PONTA[op.tool];
    const segsAgora = op.segs();
    if (segsAgora.length === 0) return;
    let t = tm - op.base - op.atraso;
    if (t < 0) return;
    const lado = op.lado;
    // o corpo nunca sai da área visível: nascimento, voo, trabalho e dissolução
    // equipe com distância mínima: o operador de trás cede (suave) para não colar no outro
    if (m.separar && op.agora) {
      let alvoX = 0, alvoY = 0;
      const mi = grupo.indexOf(op);
      for (let j = 0; j < grupo.length; j++) {
        const o2 = grupo[j];
        if (o2 === op || !o2.agora || j > mi) continue;
        const bx = op.agora[0] / K - op.sepX, by = op.agora[1] / K - op.sepY;
        const ex = bx - o2.agora[0] / K, ey = by - o2.agora[1] / K;
        const d = Math.hypot(ex, ey);
        if (d < m.separar) {
          const ux = d > 0.5 ? ex / d : 0, uy = d > 0.5 ? ey / d : -1;
          alvoX += ux * (m.separar - d);
          alvoY += uy * (m.separar - d);
        }
      }
      // cede na hora (nunca colam); volta ao trajeto devagar
      const ataque = Math.hypot(alvoX, alvoY) > Math.hypot(op.sepX, op.sepY);
      const k = ataque ? 1 : Math.min(1, dt * 6);
      op.sepX += (alvoX - op.sepX) * k;
      op.sepY += (alvoY - op.sepY) * k;
    }
    const corpoEm = (tt: number) => {
      const p = op.traj.em(tt, segsAgora);
      const [x, y] = prender(p.x / K - lado * ponta[0] + op.sepX, p.y / K - ponta[1] + op.sepY, area, EXT.op, K);
      return { p, x, y };
    };
    const fimTrab = op.traj.fim;
    const tTrab = op.forma + (T_TRABALHO - T_FORMA);
    // só a conferência explícita de um item para o operador (≤ PAUSA_CHECK); o ponteiro
    // perto só vira o visor (envoltória `olhar`), ele segue trabalhando
    const conferindo = T - op.checkDesde < 0.95;
    const vivo = t >= op.forma && t < op.tD;
    const perto = !!(vivo && op.agora && pertoDoPonteiro(op.agora[0], op.agora[1], 96));
    if (conferindo && t > tTrab && t < fimTrab && op.checkPausa < PAUSA_CHECK) {
      const d = Math.min(dt, PAUSA_CHECK - op.checkPausa);
      op.checkPausa += d;
      op.atraso += d;
      t = tm - op.base - op.atraso;
    }
    op.olhar += ((perto && !conferindo ? 1 : 0) - op.olhar) * Math.min(1, dt * 6);
    const voo = (tt: number): EstadoVoo => {
      const a = corpoEm(tt), b = corpoEm(tt - 0.033), c = corpoEm(tt - 0.066);
      const v = (a.x - b.x) / 0.033, v2 = (b.x - c.x) / 0.033, ac = (v - v2) / 0.033;
      const vv = Math.hypot(a.x - b.x, a.y - b.y) / 0.033;
      // a inclinação acompanha o movimento no mundo, para qualquer lado que o corpo olhe
      return { x: a.x, y: a.y, lean: lado * clamp(0.04 * v + 0.012 * ac, -3, 3), face: lado, spd: clamp(vv / 70, 0, 1) };
    };
    const ferramentaEm = (o: OpcoesDroide, tt: number, st: Estado, p?: Passo) => {
      if (op.tool === "wrench") {
        if (p && p.k >= 0 && st === "work") {
          // a batida acontece quando chega ao ponto
          const f = p.f;
          o.sw = f < CHEGADA ? 0.15 : f < CHEGADA + 0.12 ? (f - CHEGADA) / 0.12 : Math.max(0, 1 - (f - CHEGADA - 0.12) / 0.3);
        } else {
          const w = st === "work" ? (tt * 4.4 + op.seed) % 1 : -1;
          o.sw = w < 0 ? 0 : w < 0.16 ? w / 0.16 : w < 0.3 ? 1 : 1 - (w - 0.3) / 0.7;
        }
      } else if (op.tool === "roller") o.roll = tt * 14 * Math.max(o.spd ?? 0, st === "work" ? 0.4 : 0);
      else {
        o.bx = Math.round(Math.sin(tt * 2.4 + op.seed) * 0.6);
        o.by = Math.round(Math.sin(tt * 2.4 + op.seed + 1) * 0.5 + 0.3);
        o.carga = op.carga;
        // depois de soltar, o garfo fica vazio até o próximo segmento
        const solta = op.soltaEm ?? 2;
        o.vazio = op.ocioso || (!!p && ((p.seg >= 0 && p.prog >= solta) || (p.seg < 0 && op.soltaEm !== undefined && p.antes >= op.feito.length)));
      }
    };

    // formação a partir da lanterna
    if (t < op.forma + 0.12) {
      const alvo = corpoEm(op.forma);
      if (!op.formPix) {
        const o: OpcoesDroide = { x: 0, y: 0, tool: op.tool, spd: 0.2, t: 0, vp: null };
        ferramentaEm(o, op.forma, "pens");
        op.formPix = recordPix(buildOp(o), 0, lado);
      }
      const ox = Math.round(alvo.x), oy = Math.round(alvo.y);
      const L: [number, number] = [guia.lanterna[0] / K, guia.lanterna[1] / K];
      const pix = op.formPix.map((q) => ({ x: q.x + ox, y: q.y + oy, c: q.c }));
      medido("formando", () => formar(P, pix, L, (t * T_FORMA) / op.forma, ox, oy, op.seed * 31));
    }
    // vivo: trabalha
    if (vivo) {
      const s = voo(t);
      const passo = corpoEm(t).p;
      let st: Estado = op.ocioso || t < tTrab ? "pens" : t < fimTrab ? "work" : "ok";
      let age = st === "ok" ? t - fimTrab : 0;
      if (conferindo) {
        st = "ok";
        age = T - op.checkDesde;
      }
      op.agora = [(s.x + lado * ponta[0] * 0.4) * K, s.y * K];
      op.tip = [passo.x, passo.y];
      exhaust(P, t, (te) => (te < op.forma ? null : voo(te)), { noz: NOZ.op, life: 0.8, seed: op.seed * 7 });
      let look = { x: 0, y: 0 };
      let lean = s.lean;
      if (op.olhar > 0.08) {
        // o corpo segue o trajeto (nunca vira): só o visor desliza para o ponteiro e o
        // corpo se inclina um pouco para ele, solto devagar quando ele sai
        const dx = ponteiro.x - op.agora[0], dy = ponteiro.y - op.agora[1];
        const f = op.olhar;
        look = {
          x: f > 0.35 ? (Math.abs(dx) > 14 ? (dx * lado > 0 ? 1 : -1) : 0) : 0,
          y: f > 0.35 ? (dy < -36 ? -1 : dy > 36 ? 1 : 0) : 0,
        };
        if (Math.abs(dx) > 14) lean = clamp(lean + (dx * lado > 0 ? 1 : -1) * 0.9 * f, -3, 3);
      }
      const o: OpcoesDroide = { ...s, lean, face: lado, tool: op.tool, vp: visorGrid(st, t, age), state: st, t, age, look };
      ferramentaEm(o, t, st, passo);
      const anc = medido("operador", () => droid(P, "op", o));
      if (t < op.forma + 0.25) P.glow(anc.visor[0], anc.visor[1], 14, GLOW.work, 0.35 * (1 - (t - op.forma) / 0.25));
      // brilho extra (mural: dias mais fortes)
      const b = m.brilho?.(op, passo) ?? 0;
      if (b > 0.01) {
        P.glow(anc.tip?.[0] ?? anc.visor[0], anc.tip?.[1] ?? anc.visor[1], 8 + 9 * b, GLOW.work, 0.2 + 0.4 * b);
        P.glow(anc.visor[0], anc.visor[1], 10 + 4 * b, GLOW.work, 0.25 * b);
      }
      // efeito no conteúdo: o progresso nunca volta atrás; um segmento que ficou
      // para trás (quadro lento que pulou o fim dele) é completado na hora
      for (let i = 0; i < passo.antes; i++)
        if (op.feito[i] < 1) {
          op.feito[i] = 1;
          m.aplicar(op, i, 1);
        }
      if (passo.seg >= 0 && !op.ocioso) {
        op.feito[passo.seg] = Math.max(op.feito[passo.seg], passo.prog);
        m.aplicar(op, passo.seg, op.feito[passo.seg]);
      }
    }
    // completa o que ficou para trás (segmentos já percorridos) e desfaz
    if (t >= op.tD) {
      if (!op.disPix) {
        op.feito = op.feito.map(() => 1);
        if (!op.ocioso) op.feito.forEach((_, i) => m.aplicar(op, i, 1));
        const o: OpcoesDroide = { x: 0, y: 0, tool: op.tool, vp: visorGrid("ok", t, 0.9), t, spd: 0, carga: op.carga, vazio: op.soltaEm !== undefined };
        ferramentaEm(o, op.tD, "ok");
        o.vazio = op.soltaEm !== undefined;
        op.disPix = recordPix(buildOp(o), 0, lado);
        op.agora = undefined;
      }
      // os pixels são relativos à origem: somar a posição de agora acompanha a rolagem
      const s = voo(op.tD);
      const ox = Math.round(s.x), oy = Math.round(s.y);
      desfazer(P, op.disPix.map((q) => ({ x: q.x + ox, y: q.y + oy, c: q.c })), t - op.tD, oy);
    }
  };

  /** Operador avulso que confere o item clicado: nasce da lanterna, faz "ok" e se desfaz. */
  const desenharVerificador = (v: Verificador) => {
    const tl = T - v.t0;
    const r = v.el.getBoundingClientRect();
    const [px, py] = prender((r.right - 34) / K, (r.top - 4) / K - 10, area, EXT.op, K);
    const x = Math.round(px), y = Math.round(py);
    const opcoes = (st: Estado, age: number, sw: number): OpcoesDroide => ({
      x,
      y,
      face: -1,
      tool: "wrench",
      vp: visorGrid(st, tl, age),
      state: st,
      t: tl,
      age,
      sw,
      spd: 0.2,
    });
    if (tl < 0.6) {
      if (!v.pix) v.pix = recordPix(buildOp(opcoes("pens", 0, 0)), 0, -1);
      const L: [number, number] = [guia.lanterna[0] / K, guia.lanterna[1] / K];
      const pix = v.pix.map((q) => ({ x: q.x + x, y: q.y + y, c: q.c }));
      medido("formando", () => formar(P, pix, L, 0.3 + tl * (1.32 / 0.6), x, y, v.seed));
    } else if (tl < 1.55) {
      const age = tl - 0.6;
      if (!v.marcado) {
        v.marcado = true;
        v.el.classList.remove("conferido");
        void v.el.offsetWidth;
        v.el.classList.add("conferido");
      }
      const sw = age < 0.1 ? age / 0.1 : Math.max(0, 1 - (age - 0.1) / 0.3);
      medido("conferente", () => droid(P, "op", { ...opcoes("ok", age, sw), y: y + Math.round(Math.sin(tl * 5) * 0.6) }));
    } else if (tl < 2.3) {
      if (!v.disPix) v.disPix = recordPix(buildOp(opcoes("ok", 0.9, 0)), 0, -1);
      desfazer(P, v.disPix.map((q) => ({ x: q.x + x, y: q.y + y, c: q.c })), tl - 1.55, y);
    } else {
      verificadores.splice(verificadores.indexOf(v), 1);
    }
  };

  /** Equipe do ovo de páscoa: 3 operadores nascem da lanterna, orbitam o guia em formação com o visor "ok" sincronizado e se desfazem. */
  const T_EQ_FORMA = 0.55, T_EQ_ORBITA = 1.5, T_EQ_FIM = T_EQ_FORMA + T_EQ_ORBITA + 0.75;
  const desenharEquipeGuia = (e: (typeof equipesGuia)[number]) => {
    const tl = T - e.t0;
    if (tl > T_EQ_FIM) {
      equipesGuia.splice(equipesGuia.indexOf(e), 1);
      return;
    }
    const R = 34;
    // o anel inteiro cabe na área visível: o centro se afasta da borda em vez de achatar a formação
    const [cx, cy] = prender(guia.x / K, guia.y / K, area, { x: R + EXT.op.x, cima: 0.8 * R + EXT.op.cima, baixo: 0.8 * R + EXT.op.baixo }, K);
    const L: [number, number] = [guia.lanterna[0] / K, guia.lanterna[1] / K];
    const orb = Math.max(0, Math.min(tl, T_EQ_FORMA + T_EQ_ORBITA) - T_EQ_FORMA);
    const age = Math.max(0, tl - T_EQ_FORMA);
    e.seeds.forEach((seed, i) => {
      const ang = e.ang0 + (i * Math.PI * 2) / 3 + orb * 3.1;
      const [x0, y0] = prender(cx + Math.cos(ang) * R, cy + Math.sin(ang) * R * 0.8, area, EXT.op, K);
      const x = Math.round(x0), y = Math.round(y0);
      const face: 1 | -1 = x < cx ? 1 : -1;
      const opcoes = (st: Estado, a: number, sw: number): OpcoesDroide => ({ x, y, face, tool: "wrench", vp: visorGrid(st, tl, a), state: st, t: tl, age: a, sw, spd: 0.4 });
      if (tl < T_EQ_FORMA) {
        e.pix[i] ??= recordPix(buildOp(opcoes("pens", 0, 0)), 0, face);
        const pix = e.pix[i]!.map((q) => ({ x: q.x + x, y: q.y + y, c: q.c }));
        medido("formando", () => formar(P, pix, L, 0.3 + tl * (1.32 / T_EQ_FORMA), x, y, seed));
      } else if (tl < T_EQ_FORMA + T_EQ_ORBITA) {
        medido("equipe", () => droid(P, "op", { ...opcoes("ok", age, Math.max(0, Math.sin(tl * 9 + i)) * 0.6), y: y + Math.round(Math.sin(tl * 5 + i) * 0.7) }));
      } else {
        e.dis[i] ??= recordPix(buildOp(opcoes("ok", 0.9, 0)), 0, face);
        desfazer(P, e.dis[i]!.map((q) => ({ x: q.x + x, y: q.y + y, c: q.c })), tl - (T_EQ_FORMA + T_EQ_ORBITA), y);
      }
    });
  };
  /** Onda do ping na camada do time (fina e pálida: aparece também longe do jardim). */
  const desenharOndaPing = () => {
    const pg = energia.ping;
    if (!pg) return;
    const age = performance.now() / 1000 - pg.t0;
    if (age > DUR_PING) return;
    const f = 1 - age / DUR_PING;
    ctx.save();
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.strokeStyle = `rgba(170,215,210,${(0.13 * f * f).toFixed(3)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(pg.x, pg.y, VEL_PING * age, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };

  const desenharGuia = (dt: number) => {
    let alvo: [number, number];
    let bracoAlvo = 0;
    let estado: Estado;
    let age = 0;
    let apontar: [number, number] | null = null;
    // a equipe esperando o próximo item não prende o guia: ele volta a sentir a rolagem
    const trabalho = atual && atual.id !== "hero" && !atual.ocioso ? atual : null;
    const ativa = guia.modo === "companheiro" ? secaoAtiva() : null;
    const h2 = ativa?.querySelector<HTMLElement>("[data-titulo]") ?? null;
    const h2Visivel = h2 && visivel(h2) ? h2 : null;
    const tC = guia.modo === "construcao" && hero ? T - hero.t0 : -1;
    // a história do rodapé aberta (e à vista) tem prioridade sobre o resto
    // (um momento do time em curso termina antes: o guia vai ao balão em seguida)
    const rb = historia?.open && guia.modo === "companheiro" && !trabalho && balaoHistoria && visivel(balaoHistoria) ? balaoHistoria.getBoundingClientRect() : null;
    if (guia.modo === "companheiro" && !borda) {
      const rh = h2Visivel?.getBoundingClientRect();
      encaixarGuia([area.x1, rh ? rh.top + rh.height / 2 : area.y1]);
    }

    // escala: maior na entrada; ao virar guia, encolhe durante o voo
    guia.esc += (guia.escAlvo - guia.esc) * Math.min(1, dt * 6);
    const Kg = K * (borda ? 1 : guia.esc);
    const kAlvo = guia.modo === "companheiro" ? Kg : KE();
    guia.kg = guia.modo === "companheiro" && T - guia.voouEm < 0.9 ? lerp(guia.kgDe, Kg, smooth(0, 0.9, T - guia.voouEm)) : kAlvo;
    const kg = guia.kg;
    // sem margem lateral, mas com espaço à esquerda do balão (tablet, janela estreita): fica ali, virado para ele
    const esquerdaDoBalao = !!rb && !borda && rb.left > 44 * kg;

    if (guia.modo !== "companheiro") {
      // espera e construção: no centro, flutuando devagar
      const [ax, ay] = ancoraEspera();
      alvo = [ax + Math.sin(T / 6.1) * 4, ay + Math.sin(T * 1.65) * 1.5 * kg];
    } else if (rb) {
      // desktop: na margem, à altura do balão; tablet: à esquerda dele; celular: logo abaixo do canto direito
      alvo = borda
        ? [posCompanheiro()[0], rb.top + rb.height / 2]
        : esquerdaDoBalao
          ? [rb.left - 20 * kg, rb.top + rb.height / 2]
          : [rb.right - 16 * kg, rb.bottom + 24 * kg];
    } else if (trabalho?.guia) {
      const g = trabalho.guia(T - trabalho.t0);
      alvo = g.alvo ?? posCompanheiro();
      bracoAlvo = g.braco;
      // se a chegada ao fim da página já fez o "ok", o momento não repete
      if (g.ok && guia.okDesde < trabalho.t0 && !rol.chegou) guia.okDesde = T;
    } else if (trabalho) {
      const h = trabalho.secao.querySelector<HTMLElement>("[data-titulo]");
      const r = (h ?? trabalho.secao).getBoundingClientRect();
      alvo = posCompanheiro(r.top + r.height / 2);
    } else if (borda && janela && !ativa && visivel(janela)) {
      // no palco, sem seção ativa: paira ao lado do quadro, no vão entre o texto e o retrato
      const r = janela.getBoundingClientRect();
      alvo = [r.left - 13 * kg, r.top + 14 * kg];
    } else {
      const r = h2Visivel?.getBoundingClientRect();
      alvo = posCompanheiro(r ? r.top + r.height / 2 : undefined);
      if (h2Visivel && borda) bracoAlvo = 0.32;
    }

    // visitante perto: o guia segue o caminho dele; só o visor vira para o ponteiro
    // (com uma leve inclinação), solto devagar quando ele sai
    const ancoraVisor: [number, number] = [guia.x, guia.y - 6 * kg];
    const raioOlhar = guia.modo === "espera" ? 300 : 150;
    const olhando = !trabalho?.guia && (guia.hover || pertoDoPonteiro(ancoraVisor[0], ancoraVisor[1], raioOlhar));
    guia.olhar += ((olhando && guia.modo !== "construcao" ? 1 : 0) - guia.olhar) * Math.min(1, dt * 6);

    // rolagem: o guia sente o sentido e a pressa do visitante. Descendo, vai à
    // frente; subindo, vira e ilumina o que ficou para trás; rápido demais,
    // fica um pouco para trás e alcança com um tranco. O time tem prioridade.
    sentirRolagem();
    const reage = guia.modo === "companheiro" && !trabalho && !rb && T - guia.voouEm > 1.2;
    const amp = borda ? 1 : 0.55;
    const av = Math.abs(rol.v);
    const forca = 0.4 + 0.6 * smooth(ROL_DESL, 900, av);
    const ease = Math.min(1, dt * 6);
    rol.desce += ((reage && rol.dir === 1 ? forca : 0) - rol.desce) * ease;
    rol.sobe += ((reage && rol.dir === -1 ? forca : 0) - rol.sobe) * ease;
    const pressa = reage && rol.dir !== 0 ? smooth(ROL_RAPIDA, 3200, av) : 0;
    rol.atraso += (-Math.sign(rol.v) * pressa * (borda ? 90 : 34) - rol.atraso) * Math.min(1, dt * 4);
    if (pressa > 0.3) {
      rol.atrasou = true;
      rol.sentidoAtraso = Math.sign(rol.v);
    }
    // no celular o guia fica no vão livre: a reação à rolagem não o tira dele (e não cobre texto)
    if (reage && borda) {
      alvo = [alvo[0], alvo[1] + (rol.desce * 22 - rol.sobe * 14) * amp + rol.atraso];
    }
    if (reage) bracoAlvo = Math.max(bracoAlvo, 0.78 * rol.sobe);

    // lanterna: erguida na construção e enquanto o time trabalha
    if (guia.modo === "construcao") {
      bracoAlvo = smooth(0, 0.5, tC);
      if (tC > CASC_INI - 0.1 && tC < CASC_INI + CASC_DUR + 0.25) {
        // o feixe varre o palco da esquerda para a direita: é ele que liga os racks
        const pr = palco!.getBoundingClientRect();
        const u = (tC - CASC_INI) / CASC_DUR;
        apontar = [lerp(-0.04, 1.04, u) * vw, Math.min(pr.bottom - 110, vh - 50)];
      } else if (hero && hero.ops.length && tC > BASE_OPS + T_FORMA) {
        const vivos = hero.ops.filter((o) => o.agora);
        const op = vivos[Math.floor(tC / 1.1) % Math.max(1, vivos.length)];
        if (op?.agora) apontar = op.agora;
      }
    } else if (trabalho && !trabalho.guia) {
      const t = T - trabalho.t0;
      bracoAlvo = raiseAt(t, trabalho.fim - 0.4);
      const op = trabalho.ops.find((o) => o.agora);
      if (op?.agora) apontar = op.agora;
    } else if (h2Visivel && !trabalho && guia.modo === "companheiro") {
      const r = h2Visivel.getBoundingClientRect();
      apontar = [Math.min(r.right, r.left + 420), r.top + r.height / 2];
    }
    if (rb) {
      bracoAlvo = 0.9;
      apontar = [rb.right - 28, rb.top + rb.height / 2];
    }

    // movimento (mola criticamente amortecida, em px da tela); alvo e corpo
    // ficam sempre dentro da área visível
    const dentro = (x: number, y: number): [number, number] => {
      const [a, b] = prender(x / kg, y / kg, area, EXT.guia, kg);
      return [a * kg, b * kg];
    };
    alvo = dentro(alvo[0], alvo[1]);
    if (guia.modo !== "companheiro" && guia.hist.length === 0) {
      guia.x = alvo[0];
      guia.y = alvo[1];
    }
    const w = guia.modo === "companheiro" ? (borda ? 5.2 : 7) : 3.2, z = 0.92;
    guia.vx += ((alvo[0] - guia.x) * w * w - 2 * z * w * guia.vx) * dt;
    guia.vy += ((alvo[1] - guia.y) * w * w - 2 * z * w * guia.vy) * dt;
    guia.x += guia.vx * dt;
    guia.y += guia.vy * dt;
    const [gx, gy] = dentro(guia.x, guia.y);
    if (gx !== guia.x) guia.vx = 0;
    if (gy !== guia.y) guia.vy = 0;
    guia.x = gx;
    guia.y = gy;
    // alcançou depois da rolagem rápida: passa um pouco do ponto e freia
    if (rol.atrasou && pressa < 0.05 && Math.abs(rol.atraso) < 4) {
      rol.atrasou = false;
      if (reage) {
        rol.tranco = T;
        guia.vy += rol.sentidoAtraso * 150 * amp;
      }
    }
    guia.braco += (bracoAlvo - guia.braco) * Math.min(1, dt * 7);
    // chegou ao balão: acende o texto e faz "ok" uma vez por abertura
    const chegou = !!rb && Math.hypot(guia.x - alvo[0], guia.y - alvo[1]) < 36;
    if (chegou && !chegouHistoria) guia.okDesde = T;
    if (!historia?.open) chegouHistoria = false;
    else if (chegou) chegouHistoria = true;
    const luz = !historia?.open ? undefined : chegouHistoria ? "acesa" : "apagada";
    if (historia && luz !== luzHistoria) {
      if (luz) historia.dataset.luz = luz;
      else delete historia.dataset.luz;
      luzHistoria = luz;
    }
    if (guia.vx > 84) guia.face = 1;
    else if (guia.vx < -36 || (Math.abs(guia.vx) < 12 && guia.modo === "companheiro")) guia.face = -1;

    // chegou ao Contato (fim da página): "ok" uma vez por chegada
    if (contato && guia.modo === "companheiro") {
      const falta = alturaPagina - (window.scrollY + window.innerHeight);
      if (!rol.chegou && falta <= 4 && visivel(contato)) {
        if (trabalho?.id === "contato") rol.chegou = true; // o momento do contato já faz o "ok"
        else if (!trabalho) {
          rol.chegou = true;
          rol.chegadas++;
          guia.okDesde = T;
        }
      } else if (rol.chegou && falta > 160) rol.chegou = false;
    }

    // visor
    if (guia.modo === "espera") {
      estado = "pens";
    } else if (guia.modo === "construcao") {
      estado = tC > 0.15 && tC < CASC_INI + CASC_DUR + 0.3 ? "work" : "pens";
    } else if (trabalho && !trabalho.guia && T - trabalho.t0 > 0.15 && T - trabalho.t0 < 1.7) {
      estado = "work";
    } else if (T - guia.okDesde < 2.6) {
      estado = "ok";
      age = T - guia.okDesde;
    } else if (reage && (rol.dir !== 0 || T - rol.paradoEm < 0.6)) {
      // rolando: conduzindo; parou, um instante depois volta a pensar
      estado = "work";
    } else if (reage && T - rol.paradoEm < 4) {
      estado = "pens";
      age = T - rol.paradoEm - 0.6;
    } else {
      const s = stateAt(true, T, 0);
      estado = s.s;
      age = s.age;
    }

    let face = guia.face;
    let look = lookAt(T, 0, estado);
    let leanPonteiro = 0;
    if (guia.olhar > 0.3 && !(reage && rol.dir !== 0)) {
      // o corpo não vira (segue o próprio caminho): só o visor desliza para o ponteiro
      const dx = ponteiro.x - ancoraVisor[0], dy = ponteiro.y - ancoraVisor[1];
      look = { x: Math.abs(dx) > 14 ? (dx * face > 0 ? 1 : -1) : 0, y: dy < -36 ? -1 : dy > 36 ? 1 : 0 };
      if (Math.abs(dx) > 14) leanPonteiro = (dx * face > 0 ? 1 : -1) * 0.8 * guia.olhar;
    }
    if (rb) {
      // olha para o balão: à frente na margem e à esquerda dele, para cima no celular
      if (esquerdaDoBalao) face = 1;
      look = { x: 1, y: borda || esquerdaDoBalao ? 0 : -1 };
    } else if (reage && rol.sobe > 0.35) {
      // subindo: vira para trás e olha para cima
      face = guia.face === -1 ? 1 : -1;
      look = { x: 1, y: -1 };
    } else if (reage && rol.desce > 0.35 && estado !== "ok") {
      look = { x: 1, y: 1 };
    }

    // propulsor: mais forte indo à frente, mais suave subindo
    const spd0 = clamp(Math.hypot(guia.vx, guia.vy) / kg / 40, 0.12, 1);
    const spd = clamp(spd0 * (1 - 0.5 * rol.sobe) + 0.6 * rol.desce * amp, 0.06, 1);
    // inclina para a frente descendo; no tranco, joga o corpo para trás e volta
    const tr = T - rol.tranco;
    const freio = tr < 0.6 ? -Math.exp(-tr * 6) * Math.sin(tr * 18) * 1.6 * amp : 0;
    const lean = clamp((0.04 * guia.vx * face) / kg + (rol.desce * 2.2 - rol.sobe * 0.4) * amp + freio + leanPonteiro, -3.2, 3.2);
    guia.hist.push({ t: T, x: guia.x, y: guia.y, lean, face, spd, sy: rol.y });
    while (guia.hist.length && guia.hist[0].t < T - 1.6) guia.hist.shift();

    P.k = kg * DPR;
    exhaust(P, T, (te) => histEm(te), { noz: NOZ.guide, life: 1.0, seed: 3 });
    const anc = medido("guia", () => droid(P, "guide", {
      x: guia.x / kg,
      y: guia.y / kg,
      lean,
      face,
      arm: guia.braco,
      sway: Math.sin(T * 1.3) * 1.2,
      crest: Math.round(Math.sin(T * 1.7) * 0.5 + 0.5),
      vp: visorGrid(estado, T, age),
      state: estado,
      t: T,
      age,
      spd,
      look,
    }));
    guia.lanterna = [anc.lantern[0] * kg, anc.lantern[1] * kg];

    // a cápsula do contato
    if (capsula) {
      const cx = Math.round(capsula.x / kg), cy = Math.round(capsula.y / kg);
      P.r(cx - 1, cy - 2, 3, 5, "#8a6a32", capsula.a);
      P.r(cx, cy - 1, 1, 3, "#fff0c4", capsula.a);
      P.glow(cx, cy, 8, "255,220,150", 0.5 * capsula.a);
    }

    // luz da lanterna por cima de tudo
    const L = anc.lantern;
    guia.brilho += ((guia.hover || guia.foco ? 1 : 0) - guia.brilho) * Math.min(1, dt * 6);
    const tremor = 0.04 * hash(Math.floor(T * 9));
    if (guia.modo === "espera") {
      // lanterna baixa: uma poça pequena de luz, que cresce quando o visitante chega perto
      P.glow(L[0], L[1], lerp(9, 17, guia.brilho), GLOW.lant, lerp(0.22, 0.5, guia.brilho) + tremor);
      P.glow(L[0], L[1] + 7, lerp(16, 26, guia.brilho), GLOW.lant, lerp(0.05, 0.12, guia.brilho));
    } else {
      P.glow(L[0], L[1], lerp(12, 18, guia.braco), GLOW.lant, lerp(0.3, 0.48, guia.braco) + tremor);
    }
    // ping: clarão da lanterna e uma fumaça curta de bits de dados atrás do guia
    const fl = T - guia.flare;
    if (fl < 1) {
      const env = fl < 0.12 ? fl / 0.12 : Math.exp(-(fl - 0.12) * 3.2);
      P.glow(L[0], L[1], 14 + 14 * env, GLOW.lant, 0.5 * env);
    }
    const pf = T - guia.puff;
    if (pf < 0.8) {
      for (let i = 0; i < 9; i++) {
        const u = pf / 0.8, sd = i * 13.7;
        const ang = -face * (0.4 + hash(sd) * 1.8) + (hash(sd + 1) - 0.5);
        const r = (6 + 16 * hash(sd + 2)) * (1 - (1 - u) * (1 - u));
        P.r(Math.round(guia.x / kg - face * 6 + Math.cos(ang) * r), Math.round(guia.y / kg + 2 + Math.sin(ang) * r), 1, 1, "#bfe6df", 0.7 * (1 - u));
      }
    }
    // subindo, o feixe sobe e ilumina o que ficou para trás
    const subir = guia.modo === "companheiro" ? rol.sobe : 0;
    // descendo, espelha: o feixe desce e ilumina o que vem pela frente (o trabalho do time tem prioridade)
    const descer = guia.modo === "companheiro" && !trabalho ? rol.desce : 0;
    const apaga = Math.max(subir, descer);
    if (apontar && (borda || guia.modo === "construcao")) {
      const ax = apontar[0] / kg, ay = apontar[1] / kg;
      const ang = Math.atan2(ay - L[1], ax - L[0]);
      const dist = Math.hypot(ax - L[0], ay - L[1]);
      const varrendo = guia.modo === "construcao" && tC < CASC_INI + CASC_DUR + 0.25;
      const a0 = varrendo ? 0.34 * smooth(CASC_INI - 0.1, CASC_INI + 0.15, tC) : trabalho || guia.modo === "construcao" ? 0.26 : 0.16;
      P.cone(L[0], L[1], ang, Math.min(dist + 20, varrendo ? 400 : 150), varrendo ? 0.16 : 0.3, GLOW.lant, a0 * (1 - apaga));
    } else if (guia.modo === "companheiro" && borda) {
      P.cone(L[0], L[1], face > 0 ? 0.12 : Math.PI - 0.12, 60, 0.34, GLOW.lant, 0.14 * (1 - apaga));
    }
    if (subir > 0.05) {
      P.cone(L[0], L[1], -Math.PI / 2 + face * 0.22, borda ? 85 : 34, 0.36, GLOW.lant, (borda ? 0.32 : 0.15) * subir);
    }
    if (descer > 0.05) {
      P.cone(L[0], L[1], Math.PI / 2 - face * 0.22, borda ? 85 : 34, 0.36, GLOW.lant, (borda ? 0.32 : 0.15) * descer);
    }
    if (qa)
      window.__jardimGuia = {
        dir: rol.dir,
        v: Math.round(rol.v),
        reage,
        desce: +rol.desce.toFixed(2),
        sobe: +rol.sobe.toFixed(2),
        atraso: Math.round(rol.atraso),
        tranco: +(T - rol.tranco).toFixed(2),
        face,
        braco: +guia.braco.toFixed(2),
        lean: +lean.toFixed(2),
        spd: +spd.toFixed(2),
        estado,
        chegadas: rol.chegadas,
        trabalho: trabalho?.id ?? "",
        alfa: 1,
        esc: +guia.esc.toFixed(2),
        vao: guia.vao ? `${Math.round(guia.vao[0])},${Math.round(guia.vao[1])}` : "",
        y: Math.round(guia.y),
      };
    P.k = K * DPR;
    posicionarBotao(guia.x, guia.y, !entradaAberta && guia.modo === "companheiro");

    iluminar(guia.modo === "companheiro" && !trabalho ? h2Visivel : null);
  };

  /* ---------- laço ---------- */
  let raf = 0;
  let ultimo = performance.now();
  const quadro = (agora: number) => {
    raf = requestAnimationFrame(quadro);
    const dt = Math.min(0.05, (agora - ultimo) / 1000);
    ultimo = agora;
    T = agora / 1000;
    area = areaVisivel();
    atores = [];
    if (energia.estado === "cascata" && T > energia.t0 + energia.dur + 0.5) energia.estado = "on";

    // entrada: a página não sai do topo (nada rola enquanto ela está aberta)
    if (entradaAberta) noTopo();

    // momentos: dispara, acompanha, encerra
    if (atual) {
      const t = T - atual.t0;
      const r = atual.secao.getBoundingClientRect();
      const saiu = atual.id !== "hero" && (r.bottom < 0 || r.top > vh);
      const pausa = Math.max(0, ...atual.ops.map((o) => o.atraso));
      if (atual === hero) {
        // a construção termina quando o último operador começa a se desfazer
        if (entradaAberta && atual.ops.every((o) => t - o.base - o.atraso >= o.tD)) fecharEntrada();
        if (t > atual.fim + pausa) finalizarMomento(atual);
      } else if (atual.guia) {
        if (saiu || t > atual.fim + pausa) finalizarMomento(atual);
      } else conduzir(atual, saiu);
    }
    // os pendentes varrem a cada quadro (o que já passou fica final mesmo com
    // outro momento rodando); só dispara um quando nenhum está em curso
    if (guia.modo === "companheiro" && momentosLigados()) {
      for (const m of momentos) {
        if (m.estado !== "pendente" || m.id === "hero") continue;
        // a seção ficou para trás: tudo no estado final
        if (m.secao.getBoundingClientRect().bottom < 0) {
          finalizarMomento(m, true);
          continue;
        }
        m.varrer?.();
        if (!m.restam?.() && !m.guia) {
          finalizarMomento(m, true);
          continue;
        }
        // dispara quando a seção chega (a equipe se forma e trabalha no que couber na tela)
        if ((m.chegando ?? m.pronto)()) {
          if (!atual) comecarMomento(m);
          // a equipe que só espera, ou que está no último lote, cede o lugar à da seção que chegou
          else if (atual !== hero && !atual.guia && (atual.ocioso || !atual.restam?.())) dissolver(atual);
        }
      }
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    P.k = K * DPR;
    if (atual && !atual.guia) {
      const t = T - atual.t0;
      for (const op of atual.ops) desenharOp(atual, op, t, dt);
    }
    for (let i = saindo.length - 1; i >= 0; i--) {
      const sd = saindo[i];
      if (T > sd.fim) saindo.splice(i, 1);
      else for (const op of sd.ops) desenharOp(sd.m, op, T - sd.t0, dt, sd.ops);
    }
    for (const v of [...verificadores]) desenharVerificador(v);
    desenharGuia(dt);
    for (const e of [...equipesGuia]) desenharEquipeGuia(e);
    desenharOndaPing();
    window.__jardimAtores = atores;
    if (qa) window.__jardimMomento = atual?.id ?? null;
  };

  const aoRedimensionar = () => {
    medir();
    guia.vao = null;
    obstaculos.em = -9;
    // girar o celular ou redimensionar: a trava acompanha a entrada, nunca sobra
    if (entradaAberta) noTopo();
    else destravar();
    if (rm) desenharParado();
  };
  /** Voltou do bfcache no meio da entrada: quem volta na sessão vai direto à página final. */
  const aoMostrar = (e: PageTransitionEvent) => {
    if (e.persisted && entradaAberta) pularEntrada();
  };
  /** Saiu da página com a entrada aberta: ao voltar na mesma sessão, entra direto. */
  const aoSair = () => {
    if (entradaAberta) sessao(CHAVE_VISTO, "1");
    salvar();
  };
  window.addEventListener("pageshow", aoMostrar);
  window.addEventListener("pagehide", aoSair);
  function desenharParado(pulso = false) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    P.k = K * DPR;
    const pos = posCompanheiro();
    const [x, y] = prender(pos[0] / K, pos[1] / K, areaVisivel(), EXT.guia, K);
    const anc = droid(P, "guide", { x, y, face: -1, arm: 0, vp: visorGrid("ok", 3, 2), state: "ok", t: 3, age: 2, spd: 0.15 });
    P.glow(anc.lantern[0], anc.lantern[1], pulso ? 22 : 12, GLOW.lant, pulso ? 0.6 : 0.3);
    posicionarBotao(x * K, y * K, !entradaAberta);
  }
  window.addEventListener("resize", aoRedimensionar);
  // zoom de pinça e teclado mudam só o visualViewport: o guia parado acompanha
  const vv = window.visualViewport;
  const aoVisual = () => rm && desenharParado();
  vv?.addEventListener("resize", aoVisual);
  vv?.addEventListener("scroll", aoVisual);

  // posição inicial do guia
  // já encaixado onde o guia ficaria (ao lado do título da seção à vista): volta de um caso sem voar do topo
  const h2Inicial = guia.modo === "companheiro" ? secaoAtiva()?.querySelector<HTMLElement>("[data-titulo]") : null;
  const rh0 = h2Inicial && visivel(h2Inicial) ? h2Inicial.getBoundingClientRect() : null;
  if (guia.modo === "companheiro" && !borda) {
    // celular: já no vão que ele acharia, na escala certa
    encaixarGuia([area.x1, rh0 ? rh0.top + rh0.height / 2 : area.y1]);
    guia.esc = guia.escAlvo;
  }
  const inicio = guia.modo === "espera" ? ancoraEspera() : posCompanheiro(rh0 ? rh0.top + rh0.height / 2 : undefined);
  guia.x = inicio[0];
  guia.y = inicio[1];

  if (rm) desenharParado();
  else raf = requestAnimationFrame(quadro);

  return () => {
    cancelAnimationFrame(raf);
    // a classe `espera` sai no iniciarJardim (só se nenhum motor montar de novo)
    entradaAberta = false;
    destravar();
    vv?.removeEventListener("resize", aoVisual);
    vv?.removeEventListener("scroll", aoVisual);
    window.removeEventListener("pageshow", aoMostrar);
    window.removeEventListener("pagehide", aoSair);
    window.removeEventListener("resize", aoRedimensionar);
    window.removeEventListener("pointermove", aoMover);
    window.removeEventListener("pointerdown", aoTocar);
    window.removeEventListener("pointerup", aoTocar);
    document.removeEventListener("click", aoSairPorLink, true);
    document.removeEventListener("click", aoClicar);
    document.removeEventListener("keydown", aoTecla);
    timers.forEach(clearTimeout);
    fimLeds();
    if (salvarHome === salvar) salvarHome = null;
    linkDireto?.removeEventListener("click", aoDireto);
    escutasBotao.forEach(([n, f]) => botao?.removeEventListener(n, f));
    guiaBtn.remove();
    energia.ping = undefined;
    iluminar(null);
    if (historia) delete historia.dataset.luz;
    observaAltura.disconnect();
    canvas.remove();
  };
}
