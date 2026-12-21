import { casosBasePT } from "./casos.pt";
import type { Conteudo } from "./tipos";

/**
 * Conteúdo em português. Estratégia, textos e fatos: `../CONTEUDO.md`.
 * Todo número tem período; onde o período não é conhecido, o rótulo diz de
 * onde o número vem em vez de inventar uma data.
 */
export const pt: Conteudo = {
  idioma: "pt",

  perfil: {
    nome: "Juliano Andrade",
    titulo: "Analista de IA",
    localizacao: "Gravataí, RS · Brasil",
    email: "juliano.andrade.cs@gmail.com",
    linkedin: "https://www.linkedin.com/in/jullianoandrade/",
    github: "https://github.com/jullianoandrade",
    usuarioGithub: "jullianoandrade",
    curriculo: "/Juliano-Andrade-Analista-de-IA.pdf",
    arquivoCurriculo: "Juliano Andrade - Analista de IA.pdf",
  },

  interface: {
    pularParaConteudo: "Pular para o conteúdo",
    navegacao: {
      casos: "Casos",
      numeros: "Números",
      trajetoria: "Trajetória",
      contato: "Contato",
      curriculo: "Currículo (PDF)",
    },
    trocarIdioma: "English",

    entrada: {
      iniciar: "Iniciar: o orquestrador liga o jardim e o time monta a página",
      dica: "clique para iniciar",
      direto: "ir direto ao portfólio",
      descricaoMundo:
        "Jardim de servidores à noite: fileiras de racks com luzes de status, cabos pendurados e um piso que reflete a luz.",
    },

    hero: {
      frase:
        "Coloco modelos de linguagem para trabalhar dentro de empresas de verdade — medidos, vigiados e com alguém que responde por eles.",
      subLinha:
        "Comecei a área de automação de uma empresa do zero. Hoje, meus sistemas reduzem dias de trabalho a horas em cinco setores.",
      selo: {
        texto: "Destaque trimestral do time de tecnologia · Grupo Studio · 1º tri 2026",
        url: "https://www.linkedin.com/feed/update/urn:li:activity:7448839129288790016/",
        rotuloLink: "ver o post no LinkedIn",
      },
      provas: [
        { valor: "4 dias → 1", rotulo: "no diagnóstico de cada cliente" },
        { valor: "3 empresas", rotulo: "com o mesmo agente em produção" },
        { valor: "16 mi+ linhas", rotulo: "cruzadas numa apuração" },
      ],
      verCasos: "Ver os casos",
      contato: "Contato",
      retratoAlt: "Retrato de Juliano Andrade, de perfil, em preto e branco",
    },

    comecei: {
      titulo: "Onde comecei",
      linhas: [
        "Fui o primeiro profissional de automação do Grupo Studio. Não havia área: comecei automatizando na prática o que era manual, escolhendo as ferramentas e as bibliotecas.",
        "Os sistemas que construí atendem hoje cinco setores — o método é o mesmo, o setor é contexto.",
        "O que deu certo ficou: as bibliotecas com que comecei seguem em uso na área, e ajudei a integrar os primeiros colegas que chegaram.",
      ],
    },

    casos: {
      titulo: "Casos em destaque",
      intro:
        "Três sistemas em produção. Cada um: o problema, a decisão que fez diferença e o resultado. Os clientes ficam sob tarja.",
      rotulos: {
        cliente: "Cliente",
        sigilo: "sob sigilo",
        problema: "Problema",
        decisao: "Decisão",
        resultado: "Resultado",
      },
      lerCaso: "Ler o caso completo",
      cartoes: [
        {
          slug: "diagnostico-em-um-dia",
          titulo: "Diagnóstico de clientes em um dia",
          problema:
            "Os documentos de cada cliente estavam presos em portais do governo sem API; montar um diagnóstico levava 4 dias.",
          decisao:
            "Uma frota de robôs que coleta e organiza tudo à noite — e um modelo multimodal que lê a tela quando um robô trava de madrugada e decide se retoma ou avisa.",
          resultado: "Diagnóstico em 1 dia; o setor dobrou as entregas, recorde histórico.",
        },
        {
          slug: "agente-conversacional",
          titulo: "Um agente que três empresas compraram",
          problema:
            "Atendimento consultivo por WhatsApp que não pode errar preço nem prometer prazo.",
          decisao:
            "Grafo de estado explícito, catálogo determinístico ao lado da busca semântica, barreira de saída contra preço inventado, 14 cenários de avaliação a cada mudança e passagem para um humano com o resumo pronto.",
          resultado: "Em produção em 3 empresas com a mesma arquitetura, ajustada sem reescrita.",
        },
        {
          slug: "contratos-bancarios",
          titulo: "Contratos lidos sem expor ninguém",
          problema:
            "Achar juros abusivos em contratos bancários sem mandar dado pessoal para o modelo.",
          decisao:
            "Mascarar antes de qualquer chamada; o modelo só extrai, em formato validado; a taxa é recalculada em código e comparada à média publicada.",
          resultado: "Cada número aponta a cláusula de origem — o especialista revisa em vez de procurar.",
        },
      ],
    },

    numeros: {
      titulo: "Números",
      intro: "Cada número com o período em que foi medido.",
      itens: [
        {
          led: "4→1",
          valor: "4 dias → 1",
          rotulo: "para montar o diagnóstico de cada cliente",
          periodo: "depois da frota de robôs em produção",
        },
        {
          led: "2×",
          valor: "2× entregas",
          rotulo: "o setor dobrou as entregas — recorde histórico",
          periodo: "depois da frota de robôs em produção",
        },
        {
          led: "16mi+",
          valor: "16 mi+ linhas",
          rotulo: "cruzadas numa única apuração de créditos previdenciários",
          periodo: "por apuração, em escala de produção",
        },
        {
          led: "1.000+",
          valor: "1.000+ documentos fiscais",
          rotulo: "processados automaticamente",
          periodo: "nos 3 primeiros meses de operação",
        },
        {
          led: "90%+",
          valor: "90%+ dos jobs",
          rotulo: "do setor tributário automatizados",
          periodo: "nos 3 primeiros meses de operação",
        },
      ],
    },

    construi: {
      titulo: "Também construí",
      lerCaso: "ler o caso",
      itens: [
        {
          titulo: "Laudo da Lei do Bem",
          texto:
            "Um checklist guiado e um modelo de linguagem redigem o laudo preliminar de enquadramento de projetos de PD&I, em PDF — com a lacuna marcada em vez de inventada.",
          caso: "laudo-enquadramento",
        },
        {
          titulo: "Créditos previdenciários",
          texto:
            "Pipeline colunar que cruza mais de 16 milhões de linhas de eventos trabalhistas no notebook do analista. Uma importação que levava 2 semanas sem terminar passou a rodar em 6 horas.",
          caso: "ingestao-em-escala",
        },
        {
          titulo: "Comunicação judicial em massa",
          texto: "Mais de 1.000 clientes recebem e-mails e relatórios individualizados sobre os seus processos judiciais. Um fluxo que levava semanas virou um pipeline automático.",
        },
        {
          titulo: "Notas fiscais direto no ERP",
          texto: "A emissão de notas fiscais foi integrada ao ERP Omie, e o lançamento manual deixou de existir.",
        },
      ],
    },

    atividade: {
      titulo: "Atividade",
      intro: "Um quadrado por dia, com os dados reais do meu perfil no GitHub.",
      rotulo: "Contribuições públicas · últimos 12 meses",
      legenda: "{n} no período · atualizado em {data}.",
      ressalva:
        "Commits em repositórios privados de empresas podem não aparecer aqui.",
      menos: "menos",
      mais: "mais",
      dia: "{n} contribuições em {data}",
      diaUm: "1 contribuição em {data}",
      semDados: "Os dados do GitHub ainda não foram coletados.",
      rotuloGrafico: "Mural de contribuições públicas no GitHub, uma célula por dia, das semanas mais antigas às mais recentes",
    },

    trajetoria: {
      titulo: "Trajetória",
      marcos: [
        {
          quando: "abr–nov/2025",
          titulo: "RM Locações",
          texto: "Automações financeiras e acompanhamento de indicadores (KPIs).",
        },
        {
          quando: "nov/2025 – hoje",
          titulo: "Grupo Studio",
          texto: "Entrei como o primeiro profissional de automação da empresa e montei a área do zero.",
        },
        {
          quando: "jan–set/2026",
          titulo: "Automação do setor tributário",
          texto: "Encabecei o projeto de automação do tributário: robôs, diagnóstico em um dia, 90%+ dos jobs automatizados. Segue em produção, com o time do setor criando novas rotas.",
        },
        {
          quando: "1º tri 2026",
          titulo: "Destaque trimestral do time de tecnologia",
          texto: "Reconhecido pelas entregas do projeto de automação do tributário.",
          link: {
            rotulo: "post no LinkedIn",
            url: "https://www.linkedin.com/feed/update/urn:li:activity:7448839129288790016/",
          },
        },
        {
          quando: "set/2026 – hoje",
          titulo: "IA aplicada em vários setores",
          texto: "Atendo vários setores da empresa com agentes, recuperação sobre base própria, avaliação automatizada e pipelines de dados em produção. Também já conduzi treinamentos internos mostrando como as automações da empresa evoluíram.",
        },
      ],
    },

    ferramentas: {
      titulo: "Ferramentas",
      grupos: [
        { grupo: "IA", itens: ["LangGraph", "RAG", "OpenAI", "Mistral AI", "modelos multimodais", "avaliação com modelo-juiz", "Langfuse"] },
        { grupo: "Back-end", itens: ["Python", "FastAPI", "TypeScript", "Next.js", "React", "PostgreSQL"] },
        { grupo: "Dados", itens: ["DuckDB", "Polars", "PyArrow", "Parquet", "pdfplumber", "Pydantic"] },
        { grupo: "Automação", itens: ["frotas de robôs", "portais sem API", "pdfmake"] },
        { grupo: "Infra", itens: ["Docker", "CI com avaliação", "Vercel", "Supabase", "Vitest"] },
        { grupo: "Privacidade", itens: ["Presidio", "mascaramento antes do modelo", "pseudonimização", "LGPD"] },
      ],
    },

    contato: {
      titulo: "Contato",
      texto:
        "Para conversar sobre IA aplicada, automação ou um projeto, o caminho mais rápido é o e-mail.",
      rotulos: {
        email: "E-mail",
        linkedin: "LinkedIn",
        github: "GitHub",
        curriculo: "Currículo (PDF)",
        local: "Onde",
      },
    },

    historia: {
      pergunta: "De onde veio o guia?",
      texto:
        "Meu primeiro contato com um computador foi diante de um monitor de tubo. Quando desenhei o droide que conduz esta página, a cabeça dele só podia ser uma dessas telas.",
    },

    caso: {
      voltar: "Voltar ao portfólio",
      rotulos: {
        papel: "Meu papel",
        problema: "O problema",
        restricoes: "As restrições reais",
        decisao: "A decisão",
        decisoes: "Decisões e o que custaram",
        arquitetura: "Arquitetura",
        resultado: "O resultado",
        aprendizado: "O que levei disso",
        stack: "Stack",
        escolha: "Escolhi",
        descartado: "Descartei",
        custo: "Custou",
      },
      notaConfidencialidade:
        "Este caso descreve arquitetura e decisões sem expor código proprietário, credenciais, clientes ou dados de operação.",
      papel: {
        solo: "Autoria individual",
        autoral: "Projeto autoral",
        time: "Em time",
        timeCom: (pessoas) => `Em time de ${pessoas}`,
      },
      outros: "Outros casos",
    },
  },

  casos: {
    "diagnostico-em-um-dia": {
      slug: "diagnostico-em-um-dia",
      titulo: "Diagnóstico de clientes em um dia",
      resumo:
        "Uma frota de robôs coleta à noite os documentos presos em portais do governo sem API, e um modelo multimodal decide o que fazer quando um robô trava. O diagnóstico de cada cliente caiu de 4 dias para 1.",
      padrao: "Frota de robôs supervisionada por modelo multimodal",
      dominio: "Tributário",
      periodo: "2026",
      papel: {
        tipo: "time",
        descricao: "Encabecei o projeto de automação do setor tributário que gerou estes resultados.",
      },
      confidencial: true,
      problema: {
        texto:
          "Os documentos de cada cliente estavam presos em portais do governo sem API. Montar o diagnóstico de um cliente levava 4 dias.",
        restricoes: [
          "Os portais não oferecem API: o único caminho até os documentos é a própria tela.",
          "Robô de tela trava — e quando trava de madrugada, ninguém está olhando.",
        ],
      },
      decisao: {
        texto:
          "Uma frota de robôs que coleta e organiza tudo à noite — e um modelo multimodal que lê a tela quando um robô trava de madrugada e decide se retoma ou avisa.",
        detalhes: [],
      },
      resultado: {
        texto: "Diagnóstico em 1 dia; o setor dobrou as entregas, recorde histórico.",
        itens: [
          "O diagnóstico de cada cliente caiu de 4 dias para 1.",
          "O setor dobrou as entregas e bateu o recorde histórico.",
          "Mais de 90% dos jobs do setor tributário automatizados e mais de 1.000 documentos fiscais processados nos 3 primeiros meses de operação.",
          "O projeto rendeu o destaque trimestral do time de tecnologia do Grupo Studio no 1º trimestre de 2026.",
        ],
        metricas: [
          { valor: "4 dias → 1", rotulo: "no diagnóstico de cada cliente", periodo: "depois da frota em produção" },
          { valor: "2×", rotulo: "entregas do setor, recorde histórico", periodo: "depois da frota em produção" },
          { valor: "90%+", rotulo: "dos jobs tributários automatizados", periodo: "3 primeiros meses de operação" },
          { valor: "1.000+", rotulo: "documentos fiscais processados", periodo: "3 primeiros meses de operação" },
        ],
      },
      stack: ["Robôs de coleta", "Modelo multimodal"],
    },
    ...casosBasePT,
  },
};
