/**
 * Contrato do conteúdo do portfólio (V9 — jardim de servidores).
 *
 * Os dois idiomas satisfazem este mesmo tipo e o registro em `index.ts` é
 * `Record<Idioma, Conteudo>`: se `pt.ts` ganhar um campo, um caso ou um
 * número que `en.ts` não tem, o build quebra. A paridade é imposta pelo
 * compilador, não por lembrança:
 *
 *   - os casos são `Record<SlugCaso, Caso>` — mesmo conjunto nos dois idiomas;
 *   - provas, números, linhas de "Onde comecei" e grupos de ferramentas são
 *     tuplas de tamanho fixo;
 *   - `Metrica`/`Numero` exigem período: número sem período é slogan.
 *
 * Fatos vêm só de `../CONTEUDO.md` e do conteúdo anterior. Telefone, idade e
 * nível de inglês ficam fora da página por decisão do dono.
 */

export const IDIOMAS = ["pt", "en"] as const;
export type Idioma = (typeof IDIOMAS)[number];

/** Os casos com página própria. A ordem aqui não importa; a da home está em `destaques`. */
export const SLUGS = [
  "diagnostico-em-um-dia",
  "agente-conversacional",
  "contratos-bancarios",
  "laudo-enquadramento",
  "ingestao-em-escala",
] as const;
export type SlugCaso = (typeof SLUGS)[number];

/** O que foi dele e o que foi do time. Obrigatório em todo caso. */
export type Papel =
  | { tipo: "solo"; descricao: string }
  /** Projeto dele, fora do emprego. */
  | { tipo: "autoral"; descricao: string }
  | { tipo: "time"; descricao: string; pessoasNoTime?: number };

/** Número com período obrigatório; `base` quando houver ponto de partida. */
export interface Metrica {
  valor: string;
  rotulo: string;
  periodo: string;
  base?: string;
}

/** Decisão técnica com o que foi descartado e o que custou. */
export interface Decisao {
  titulo: string;
  escolha: string;
  descartado: string;
  custo: string;
}

export interface RotuloNo {
  rotulo: string;
  descricao: string;
}

export interface Arquitetura {
  diagramaId: string;
  nos: Record<string, RotuloNo>;
  legenda?: string;
}

export interface Link {
  rotulo: string;
  url: string;
}

/**
 * Um caso, organizado como o recrutador e o líder técnico leem:
 * problema → decisão → resultado. A camada de cima (`texto`) é a frase
 * escaneável; a de baixo (restrições, decisões detalhadas, métricas) é a
 * profundidade. `detalhes` pode ser vazio quando só a decisão principal é
 * conhecida — nunca se inventa alternativa descartada para preencher.
 */
export interface Caso {
  slug: SlugCaso;
  titulo: string;
  resumo: string;
  /** O padrão de engenharia de IA, que vale em qualquer setor. */
  padrao: string;
  dominio: string;
  periodo: string;
  papel: Papel;
  confidencial: boolean;
  problema: { texto: string; restricoes: string[] };
  decisao: { texto: string; detalhes: Decisao[]; arquitetura?: Arquitetura };
  resultado: { texto: string; itens: string[]; metricas: Metrica[] };
  aprendizado?: string;
  stack: string[];
  links?: Link[];
}

/** Os cartões da seção de casos em destaque, na voz curta do CONTEUDO.md. */
export interface CartaoCaso {
  slug: SlugCaso;
  titulo: string;
  problema: string;
  decisao: string;
  resultado: string;
}

export interface Perfil {
  nome: string;
  titulo: string;
  localizacao: string;
  email: string;
  linkedin: string;
  github: string;
  /** Usuário do GitHub cujo mural de contribuições aparece na página. */
  usuarioGithub: string;
  /** Caminho a partir de `public/`. Versão pública, sem telefone. */
  curriculo: string;
  /** Nome do arquivo ao baixar o currículo. */
  arquivoCurriculo: string;
}

export interface Prova {
  valor: string;
  rotulo: string;
}

/**
 * Um número da seção 4. `led` é o que a matriz de LED desenha (só dígitos e
 * os símbolos de `components/jardim/fonteLed.ts`); `valor` + `rotulo` são o
 * texto real, lido por leitor de tela e mostrado como legenda.
 */
export interface Numero {
  led: string;
  valor: string;
  rotulo: string;
  periodo: string;
}

export interface Construido {
  titulo: string;
  texto: string;
  /** O caso com página própria, quando existe. */
  caso?: SlugCaso;
  link?: Link;
}

export interface MarcoTrajetoria {
  /** Ausente quando a data não é conhecida — não se inventa data. */
  quando?: string;
  titulo: string;
  texto: string;
  link?: Link;
}

export interface GrupoFerramentas {
  grupo: string;
  itens: string[];
}

type Cinco<T> = [T, T, T, T, T];
type Quatro<T> = [T, T, T, T];
type Seis<T> = [T, T, T, T, T, T];

export interface Interface {
  pularParaConteudo: string;
  navegacao: {
    casos: string;
    numeros: string;
    trajetoria: string;
    contato: string;
    curriculo: string;
  };
  trocarIdioma: string;
  /** 0 — Entrada. */
  entrada: {
    /** Nome acessível do Orquestrador (o botão que inicia a construção). */
    iniciar: string;
    dica: string;
    direto: string;
    descricaoMundo: string;
  };
  /** 1 — Hero. */
  hero: {
    frase: string;
    subLinha: string;
    selo: { texto: string; url: string; rotuloLink: string };
    provas: [Prova, Prova, Prova];
    verCasos: string;
    contato: string;
    retratoAlt: string;
  };
  /** 2 — Onde comecei. */
  comecei: { titulo: string; linhas: [string, string, string] };
  /** 3 — Casos em destaque. */
  casos: {
    titulo: string;
    intro: string;
    rotulos: { cliente: string; sigilo: string; problema: string; decisao: string; resultado: string };
    lerCaso: string;
    cartoes: [CartaoCaso, CartaoCaso, CartaoCaso];
  };
  /** 4 — Números. */
  numeros: { titulo: string; intro: string; itens: Cinco<Numero> };
  /** 5 — Também construí. */
  construi: { titulo: string; itens: Quatro<Construido>; lerCaso: string };
  /** 6 — Atividade. O texto honesto sobre a origem dos dados. */
  atividade: {
    titulo: string;
    intro: string;
    /** Rótulo visível sobre o mural: diz o que ele conta (só contribuições públicas). */
    rotulo: string;
    /** `{n}` vira o total e `{data}` a data da coleta. */
    legenda: string;
    ressalva: string;
    menos: string;
    mais: string;
    /** `{n}` contribuições em `{data}` — para o título de cada dia. */
    dia: string;
    /** Singular de `dia` ("1 contribuição em {data}"). */
    diaUm: string;
    semDados: string;
    rotuloGrafico: string;
  };
  /** 7 — Trajetória. */
  trajetoria: { titulo: string; marcos: MarcoTrajetoria[] };
  /** 8 — Ferramentas. */
  ferramentas: { titulo: string; grupos: Seis<GrupoFerramentas> };
  /** 9 — Contato. */
  contato: {
    titulo: string;
    texto: string;
    rotulos: { email: string; linkedin: string; github: string; curriculo: string; local: string };
  };
  /** Rodapé: a história do guia, que abre num balão ao clicar. */
  historia: { pergunta: string; texto: string };
  /** Página de caso. */
  caso: {
    voltar: string;
    rotulos: {
      papel: string;
      problema: string;
      restricoes: string;
      decisao: string;
      decisoes: string;
      arquitetura: string;
      resultado: string;
      aprendizado: string;
      stack: string;
      escolha: string;
      descartado: string;
      custo: string;
    };
    notaConfidencialidade: string;
    papel: { solo: string; autoral: string; time: string; timeCom: (pessoas: number) => string };
    outros: string;
  };
}

export interface Conteudo {
  idioma: Idioma;
  perfil: Perfil;
  interface: Interface;
  casos: Record<SlugCaso, Caso>;
}

export function casoPorSlug(conteudo: Conteudo, slug: string): Caso | undefined {
  return (SLUGS as readonly string[]).includes(slug)
    ? conteudo.casos[slug as SlugCaso]
    : undefined;
}

/** Só a forma do envolvimento: "Autoria individual", "Projeto autoral", "Em time de 4". */
export function formaDoPapel(papel: Papel, i: Interface): string {
  if (papel.tipo === "solo") return i.caso.papel.solo;
  if (papel.tipo === "autoral") return i.caso.papel.autoral;
  return papel.pessoasNoTime === undefined
    ? i.caso.papel.time
    : i.caso.papel.timeCom(papel.pessoasNoTime);
}
