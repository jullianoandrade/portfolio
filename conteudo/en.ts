import { casosBaseEN } from "./casos.en";
import type { Conteudo } from "./tipos";

/**
 * English content. Same facts as `pt.ts`, written as natural English rather
 * than a word-for-word translation.
 */
export const en: Conteudo = {
  idioma: "en",

  perfil: {
    nome: "Juliano Andrade",
    titulo: "AI Analyst",
    localizacao: "Gravataí, RS · Brazil",
    email: "juliano.andrade.cs@gmail.com",
    linkedin: "https://www.linkedin.com/in/jullianoandrade/",
    github: "https://github.com/jullianoandrade",
    usuarioGithub: "jullianoandrade",
    curriculo: "/Juliano-Andrade-AI-Analyst.pdf",
    arquivoCurriculo: "Juliano Andrade - AI Analyst.pdf",
  },

  interface: {
    pularParaConteudo: "Skip to content",
    navegacao: {
      casos: "Cases",
      numeros: "Numbers",
      trajetoria: "Experience",
      contato: "Contact",
      curriculo: "Résumé (PDF)",
    },
    trocarIdioma: "Português",

    entrada: {
      iniciar: "Start: the orchestrator powers up the garden and the team builds the page",
      dica: "click to start",
      direto: "go straight to the portfolio",
      descricaoMundo:
        "A server garden at night: rows of racks with status lights, hanging cables and a floor that reflects the glow.",
    },

    hero: {
      frase:
        "I put language models to work inside real companies — measured, monitored, and with someone accountable for them.",
      subLinha:
        "I started a company's automation practice from scratch. Today my systems turn days of work into hours across five areas.",
      selo: {
        texto: "Quarterly highlight of the technology team · Grupo Studio · Q1 2026",
        url: "https://www.linkedin.com/feed/update/urn:li:activity:7448839129288790016/",
        rotuloLink: "see the LinkedIn post",
      },
      provas: [
        { valor: "4 days → 1", rotulo: "to build each client's diagnosis" },
        { valor: "3 companies", rotulo: "running the same agent in production" },
        { valor: "16M+ rows", rotulo: "cross-referenced in a single run" },
      ],
      verCasos: "See the cases",
      contato: "Contact",
      retratoAlt: "Portrait of Juliano Andrade, in profile, in black and white",
    },

    comecei: {
      titulo: "Where I started",
      linhas: [
        "I was Grupo Studio's first automation hire. There was no team: I started by automating what was manual, picking the tools and libraries myself.",
        "The systems I built now serve five areas — the method is the same; the domain is context.",
        "What worked stuck: the team still uses the libraries I started with, and I helped onboard the first colleagues who joined.",
      ],
    },

    casos: {
      titulo: "Featured cases",
      intro:
        "Three systems in production. Each one: the problem, the decision that made the difference, and the result. Clients stay redacted.",
      rotulos: {
        cliente: "Client",
        sigilo: "confidential",
        problema: "Problem",
        decisao: "Decision",
        resultado: "Result",
      },
      lerCaso: "Read the full case",
      cartoes: [
        {
          slug: "diagnostico-em-um-dia",
          titulo: "Client diagnosis in one day",
          problema:
            "Each client's documents were locked in government portals with no API; building a diagnosis took 4 days.",
          decisao:
            "A fleet of robots that collects and files everything overnight — and a multimodal model that reads the screen when a robot gets stuck in the middle of the night and decides whether to resume or raise a flag.",
          resultado: "Diagnosis in 1 day; the department doubled its output, an all-time record.",
        },
        {
          slug: "agente-conversacional",
          titulo: "An agent three companies bought",
          problema:
            "Consultative support over WhatsApp that cannot get a price wrong or promise a delivery date.",
          decisao:
            "An explicit state graph, a deterministic catalog next to semantic search, an output guard against invented prices, 14 evaluation scenarios on every change, and a handoff to a human with the summary ready.",
          resultado: "In production at 3 companies on the same architecture, tuned without a rewrite.",
        },
        {
          slug: "contratos-bancarios",
          titulo: "Contracts read without exposing anyone",
          problema:
            "Finding abusive interest in loan contracts without sending personal data to the model.",
          decisao:
            "Mask before any call; the model only extracts, into a validated schema; the rate is recomputed in code and compared with the published average.",
          resultado: "Every figure points to the clause it came from — the specialist reviews instead of searching.",
        },
      ],
    },

    numeros: {
      titulo: "Numbers",
      intro: "Every number with the period it was measured in.",
      itens: [
        {
          led: "4→1",
          valor: "4 days → 1",
          rotulo: "to build each client's diagnosis",
          periodo: "after the robot fleet went live",
        },
        {
          led: "2×",
          valor: "2× output",
          rotulo: "the department doubled its output — an all-time record",
          periodo: "after the robot fleet went live",
        },
        {
          led: "16M+",
          valor: "16M+ rows",
          rotulo: "cross-referenced in a single social security credit run",
          periodo: "per run, at production scale",
        },
        {
          led: "1,000+",
          valor: "1,000+ tax documents",
          rotulo: "processed automatically",
          periodo: "in the first 3 months of operation",
        },
        {
          led: "90%+",
          valor: "90%+ of jobs",
          rotulo: "in the tax department automated",
          periodo: "in the first 3 months of operation",
        },
      ],
    },

    construi: {
      titulo: "Also built",
      lerCaso: "read the case",
      itens: [
        {
          titulo: "R&D incentive opinion",
          texto:
            "A guided checklist and a language model draft the preliminary eligibility opinion for R&D projects, as a PDF — with gaps flagged instead of invented.",
          caso: "laudo-enquadramento",
        },
        {
          titulo: "Social security credits",
          texto:
            "A columnar pipeline that cross-references more than 16 million rows of payroll events on an analyst's laptop. An import that took 2 weeks without finishing now runs in 6 hours.",
          caso: "ingestao-em-escala",
        },
        {
          titulo: "Bulk legal notices",
          texto: "More than 1,000 clients receive individual emails and reports about their legal cases. A workflow that took weeks became an automated pipeline.",
        },
        {
          titulo: "Invoices straight into the ERP",
          texto: "Invoice issuing was integrated with the Omie ERP, and manual entry is gone.",
        },
      ],
    },

    atividade: {
      titulo: "Activity",
      intro: "One square per day, with the real data from my GitHub profile.",
      rotulo: "Public contributions · last 12 months",
      legenda: "{n} in this period · updated on {data}.",
      ressalva:
        "Commits to private company repositories may not show up here.",
      menos: "less",
      mais: "more",
      dia: "{n} contributions on {data}",
      diaUm: "1 contribution on {data}",
      semDados: "GitHub data has not been collected yet.",
      rotuloGrafico: "Public GitHub contribution wall, one cell per day, from the oldest weeks to the most recent",
    },

    trajetoria: {
      titulo: "Experience",
      marcos: [
        {
          quando: "Apr–Nov 2025",
          titulo: "RM Locações",
          texto: "Financial automations and KPI tracking.",
        },
        {
          quando: "Nov 2025 – today",
          titulo: "Grupo Studio",
          texto: "Joined as the company's first automation hire and built the practice from scratch.",
        },
        {
          quando: "Jan–Sep 2026",
          titulo: "Tax department automation",
          texto: "Led the tax automation project: robots, one-day diagnosis, 90%+ of jobs automated. Still in production, with the team there building new routes.",
        },
        {
          quando: "Q1 2026",
          titulo: "Quarterly highlight of the technology team",
          texto: "Recognized for delivering the tax automation project.",
          link: {
            rotulo: "LinkedIn post",
            url: "https://www.linkedin.com/feed/update/urn:li:activity:7448839129288790016/",
          },
        },
        {
          quando: "Sep 2026 – today",
          titulo: "Applied AI across departments",
          texto: "I serve several departments across the company with agents, retrieval over proprietary data, automated evaluation and data pipelines in production. I have also run internal training sessions showing how the company's automations have evolved.",
        },
      ],
    },

    ferramentas: {
      titulo: "Tools",
      grupos: [
        { grupo: "AI", itens: ["LangGraph", "RAG", "OpenAI", "Mistral AI", "multimodal models", "model-as-judge evaluation", "Langfuse"] },
        { grupo: "Back-end", itens: ["Python", "FastAPI", "TypeScript", "Next.js", "React", "PostgreSQL"] },
        { grupo: "Data", itens: ["DuckDB", "Polars", "PyArrow", "Parquet", "pdfplumber", "Pydantic"] },
        { grupo: "Automation", itens: ["robot fleets", "portals with no API", "pdfmake"] },
        { grupo: "Infra", itens: ["Docker", "CI with evaluation", "Vercel", "Supabase", "Vitest"] },
        { grupo: "Privacy", itens: ["Presidio", "masking before the model", "pseudonymization", "LGPD"] },
      ],
    },

    contato: {
      titulo: "Contact",
      texto: "To talk about applied AI, automation or a project, email is the fastest way to reach me.",
      rotulos: {
        email: "Email",
        linkedin: "LinkedIn",
        github: "GitHub",
        curriculo: "Résumé (PDF)",
        local: "Location",
      },
    },

    historia: {
      pergunta: "Where did the guide come from?",
      texto:
        "My first contact with a computer was in front of a CRT monitor. When I drew the droid that guides this page, its head could only be one of those screens.",
    },

    caso: {
      voltar: "Back to the portfolio",
      rotulos: {
        papel: "My role",
        problema: "The problem",
        restricoes: "The real constraints",
        decisao: "The decision",
        decisoes: "Decisions and what they cost",
        arquitetura: "Architecture",
        resultado: "The result",
        aprendizado: "What I took from it",
        stack: "Stack",
        escolha: "Chose",
        descartado: "Ruled out",
        custo: "Cost",
      },
      notaConfidencialidade:
        "This case describes architecture and decisions without exposing proprietary code, credentials, clients or operational data.",
      papel: {
        solo: "Built solo",
        autoral: "Independent project",
        time: "Team project",
        timeCom: (pessoas) => `Team of ${pessoas}`,
      },
      outros: "Other cases",
    },
  },

  casos: {
    "diagnostico-em-um-dia": {
      slug: "diagnostico-em-um-dia",
      titulo: "Client diagnosis in one day",
      resumo:
        "A fleet of robots collects, overnight, the documents locked in government portals with no API, and a multimodal model decides what to do when a robot gets stuck. Each client's diagnosis went from 4 days to 1.",
      padrao: "Robot fleet supervised by a multimodal model",
      dominio: "Tax",
      periodo: "2026",
      papel: {
        tipo: "time",
        descricao: "I led the tax department automation project that produced these results.",
      },
      confidencial: true,
      problema: {
        texto:
          "Each client's documents were locked in government portals with no API. Building one client's diagnosis took 4 days.",
        restricoes: [
          "The portals offer no API: the only way to the documents is through the screen itself.",
          "Screen robots get stuck — and when one gets stuck in the middle of the night, nobody is watching.",
        ],
      },
      decisao: {
        texto:
          "A fleet of robots that collects and files everything overnight — and a multimodal model that reads the screen when a robot gets stuck in the middle of the night and decides whether to resume or raise a flag.",
        detalhes: [],
      },
      resultado: {
        texto: "Diagnosis in 1 day; the department doubled its output, an all-time record.",
        itens: [
          "Each client's diagnosis went from 4 days to 1.",
          "The department doubled its output and set an all-time record.",
          "More than 90% of the tax department's jobs automated and more than 1,000 tax documents processed in the first 3 months of operation.",
          "The project earned the technology team's quarterly highlight at Grupo Studio in Q1 2026.",
        ],
        metricas: [
          { valor: "4 days → 1", rotulo: "for each client's diagnosis", periodo: "after the fleet went live" },
          { valor: "2×", rotulo: "department output, an all-time record", periodo: "after the fleet went live" },
          { valor: "90%+", rotulo: "of tax jobs automated", periodo: "first 3 months of operation" },
          { valor: "1,000+", rotulo: "tax documents processed", periodo: "first 3 months of operation" },
        ],
      },
      stack: ["Collection robots", "Multimodal model"],
    },
    ...casosBaseEN,
  },
};
