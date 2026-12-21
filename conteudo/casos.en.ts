import type { Caso, SlugCaso } from "./tipos";

/** Casos existentes (en), reorganizados em problema → decisão → resultado. Fatos preservados da V8. */
export const casosBaseEN: Record<Exclude<SlugCaso, "diagnostico-em-um-dia">, Caso> = {
  "agente-conversacional": {
    "slug": "agente-conversacional",
    "titulo": "A WhatsApp agent that knows when to call a human",
    "resumo": "A conversational agent in production: memory across turns, recommendations from a proprietary catalog, retrieval for conceptual questions, an output guard and a handoff to a specialist with a ready brief. Applied to sales, over WhatsApp.",
    "padrao": "Agent with guardrails and human handoff",
    "dominio": "Retail",
    "periodo": "2026",
    "papel": {
      "tipo": "autoral",
      "descricao": "From graph design to deploy, including the guardrails and the evaluation suite."
    },
    "confidencial": true,
    "problema": {
      "texto": "Consultative support over WhatsApp breaks the naive message → model → reply loop. People write in bursts, the channel redelivers the event if you are slow, and the conversation has to remember yesterday. Any one of the three, on its own, produces support that feels broken.",
      "restricoes": [
        "People send three messages in eight seconds. That is one thought — replying to each produces three disjointed answers.",
        "The webhook cannot wait for the model. If the reply is slow, the WhatsApp API redelivers the event and the conversation duplicates.",
        "The conversation is long and has to remember. State does not fit in a prompt and cannot live in process memory, which dies on the first redeploy.",
        "The agent must not invent a price or promise a delivery date. In consultative sales, getting that wrong costs more than not answering."
      ]
    },
    "decisao": {
      "texto": "An explicit state graph, a deterministic catalog next to semantic search, an output guard against invented prices, 14 evaluation scenarios running on every change, and a handoff to a human with the summary ready.",
      "detalhes": [
        {
          "titulo": "The guard runs after composition, not inside the prompt",
          "escolha": "Check the finished text against explicit rules, as the last step before persisting.",
          "descartado": "Trusting a prompt instruction to stop the model inventing prices and dates.",
          "custo": "One extra pass per reply and a rule set to maintain. In exchange, the failure mode stops being probabilistic: asking in the prompt reduces the chance, checking the output removes the case."
        },
        {
          "titulo": "Typed state instead of a loose dictionary",
          "escolha": "An explicit contract between graph nodes, checkable before anything runs.",
          "descartado": "Passing a free-form dictionary from node to node, which is faster to write.",
          "custo": "More ceremony to add a field. In exchange, renaming something breaks at import time rather than at two in the morning in production."
        },
        {
          "titulo": "Two engines, selected by environment variable",
          "escolha": "Keep the old imperative orchestrator alive next to the new graph, switchable without a redeploy.",
          "descartado": "Migrating in one go and deleting the old path.",
          "custo": "Duplicated code and two implementations to maintain during the transition. In exchange, rollback is an environment variable rather than a long night."
        },
        {
          "titulo": "Phone numbers pseudonymized before leaving the process",
          "escolha": "Salted hash applied before any log line or observability trace.",
          "descartado": "Logging the raw number, which is easier to debug when something breaks.",
          "custo": "Debugging a specific case means recomputing the hash. In exchange, no trace hands back anyone's phone number."
        }
      ],
      "arquitetura": {
        "diagramaId": "agente",
        "legenda": "Dashed lines are conditional routes. The guard runs after composition, not inside the prompt.",
        "nos": {
          "carregar": {
            "rotulo": "load",
            "descricao": "Hydrates state from the Postgres checkpointer and the accumulated memory."
          },
          "entender": {
            "rotulo": "understand",
            "descricao": "Extracts intent, entities and what is still unknown about the person on the other side."
          },
          "decidir": {
            "rotulo": "route",
            "descricao": "Decides: keep talking, book a slot, or hand off to a human."
          },
          "recuperar": {
            "rotulo": "retrieve",
            "descricao": "Resolves the canonical catalog and, for conceptual questions, queries the vector index."
          },
          "agendar": {
            "rotulo": "schedule",
            "descricao": "Talks to the real calendar and returns slots that actually exist."
          },
          "compor": {
            "rotulo": "compose",
            "descricao": "Writes the reply using only the context that was retrieved."
          },
          "guard": {
            "rotulo": "guard",
            "descricao": "Output barrier: no invented prices, no promised dates, nothing outside the catalog. Runs on the finished text."
          },
          "persistir": {
            "rotulo": "persist",
            "descricao": "Stores memory and accumulated understanding for the next turn."
          },
          "handoff": {
            "rotulo": "handoff",
            "descricao": "Builds the structured brief and delivers it to the human specialist."
          }
        }
      }
    },
    "resultado": {
      "texto": "In production at 3 companies on the same architecture, tuned without a rewrite.",
      "itens": [
        "The agent carries the whole conversation, recommends from the catalog and hands the specialist a structured brief instead of a raw transcript.",
        "Automated evaluation runs with a model as judge and returns a binary exit code, so it sits in CI like any other test. The scenarios cover what actually hurts: invented prices, promised dates, answers outside the catalog, and losing the thread between turns.",
        "Engine rollback without a redeploy throughout the migration to the graph."
      ],
      "metricas": [
        {
          "valor": "3",
          "rotulo": "clients in production on the same architecture",
          "periodo": "2026",
          "base": "tuned per operation, not rewritten"
        },
        {
          "valor": "14",
          "rotulo": "evaluation scenarios running in CI",
          "periodo": "since Jun 2026"
        },
        {
          "valor": "9",
          "rotulo": "nodes in the conversation graph",
          "periodo": "current architecture"
        }
      ]
    },
    "aprendizado": "A guardrail inside the prompt is a request; a guardrail outside it is a guarantee. I started treating model output as untrusted input — the same posture everyone has towards user input, and which somehow gets dropped when the text comes from an LLM.",
    "stack": [
      "LangGraph",
      "Python",
      "FastAPI",
      "PostgreSQL",
      "RAG",
      "LLM",
      "Langfuse",
      "Docker"
    ]
  },
  "laudo-enquadramento": {
    "slug": "laudo-enquadramento",
    "titulo": "A preliminary technical opinion drafted by a language model",
    "resumo": "Technical documents generated by an LLM, with gaps flagged instead of invented: a presenter walks a guided checklist and the system drafts the preliminary eligibility opinion for R&D projects, as a PDF.",
    "padrao": "LLM-drafted document, human-reviewed",
    "dominio": "R&D tax incentives",
    "periodo": "2026",
    "papel": {
      "tipo": "solo",
      "descricao": "From the access gate to PDF generation, including the prompts that draft the opinion."
    },
    "confidencial": true,
    "problema": {
      "texto": "Assessing whether an R&D project qualifies for a tax incentive is specialist work, and the first draft took a specialist hours to produce something that would be reviewed anyway.",
      "restricoes": [
        "The opinion is preliminary and has to say so. It goes to a qualified reviewer before any formal filing — printed in the footer of every page of the PDF.",
        "The API key must not reach the browser through any path in the code.",
        "The model must not invent missing data: anything absent has to surface explicitly as a gap."
      ]
    },
    "decisao": {
      "texto": "One isolated call per project and another for the conclusion; anything missing comes out as a flagged gap, never invented.",
      "detalhes": [
        {
          "titulo": "One call per project, plus one for the conclusion",
          "escolha": "Each project gets a complete, isolated analysis; the overall conclusion receives only a synthesis of each.",
          "descartado": "Squeezing every project into a single prompt, which costs fewer calls.",
          "custo": "More calls and more total latency. In exchange, projects do not compete for context, and the conclusion prompt does not grow without bound as a client adds projects."
        },
        {
          "titulo": "Errors travel as codes, not as messages",
          "escolha": "An enumerated error type; the UI branches on the code and picks the wording.",
          "descartado": "Forwarding whatever error message the provider returned.",
          "custo": "Mapping every failure case. In exchange, provider error detail goes to the server log and never to the screen of someone sitting in front of a client."
        }
      ]
    },
    "resultado": {
      "texto": "The draft that took a specialist hours now appears during the meeting itself: the specialist reviews instead of writes.",
      "itens": [
        "The draft that used to take specialist hours now appears during the meeting itself, and the specialist reviews instead of writes.",
        "No path in the code sends the API key to the browser: the route converts the provider stream into plain text, and switching providers touches one file."
      ],
      "metricas": [
        {
          "valor": "5",
          "rotulo": "steps in the guided checklist",
          "periodo": "current version"
        },
        {
          "valor": "6",
          "rotulo": "fixed sections in the generated opinion",
          "periodo": "current version"
        }
      ]
    },
    "aprendizado": "Generating a document with an LLM is easy; generating one a professional will sign is a different problem. The hard part was not the prompt — it was deciding what the system does when information is missing, and making sure it flags the gap instead of filling it.",
    "stack": [
      "Next.js",
      "TypeScript",
      "React",
      "OpenAI",
      "pdfmake",
      "Vercel"
    ]
  },
  "ingestao-em-escala": {
    "slug": "ingestao-em-escala",
    "titulo": "Sixteen million rows running on an analyst's laptop",
    "resumo": "A data pipeline at scale on the hardware the team already has: it reads compressed payroll-event archives, converts them to a columnar format and cross-checks millions of rows to calculate recoverable social security credits.",
    "padrao": "Columnar, out-of-core data pipeline",
    "dominio": "Payroll data",
    "periodo": "2026",
    "papel": {
      "tipo": "time",
      "descricao": "I built the backend. The ingestion architecture that made large archives load quickly was decided, tested and implemented by me."
    },
    "confidencial": true,
    "problema": {
      "texto": "Calculating recoverable payroll credits means cross-referencing millions of events against each other — who the person is, what was paid, what was withheld — and auditing each result against the period's closing event. Done the obvious way, loading everything into memory row by row, the import drags badly enough to break the analyst's working rhythm.",
      "restricoes": [
        "Archives arrive compressed, with thousands of XML files inside a single package.",
        "The software runs on the analyst's machine, not on a cluster. The memory available is whatever a work laptop has.",
        "The cross-reference is not a simple join: an event has to be audited against a closing event that arrives separately.",
        "A long run with no progress signal is indistinguishable from a frozen one — and the analyst kills the process."
      ]
    },
    "decisao": {
      "texto": "Convert the events to a columnar format and cross-reference them out of core, with the conversion persisted as its own stage.",
      "detalhes": [
        {
          "titulo": "Columnar and out-of-core, instead of row by row",
          "escolha": "Convert the events to Parquet and cross-reference them with DuckDB, which reads the columnar format straight off disk and processes more data than would fit in RAM.",
          "descartado": "Loading the parsed events into an in-memory dataframe, which is the natural path in Python and works fine until real scale arrives.",
          "custo": "One more conversion stage in the pipeline and an intermediate format to manage. In exchange, the cross-reference runs within a working session, on hardware the business already owns."
        },
        {
          "titulo": "Conversion is its own stage, and it persists",
          "escolha": "Separate extraction and conversion from the calculation, writing the intermediate result to disk.",
          "descartado": "Converting on demand on every run, which keeps the pipeline simpler.",
          "custo": "Disk space, and the care of invalidating the intermediate when the input changes. In exchange, re-running the calculation — which is what an analyst does most — stops repeating the expensive part."
        }
      ]
    },
    "resultado": {
      "texto": "One company's import, which took 2 weeks split into batches and never finished, now runs in 6 hours, done in time for the scheduled client meeting.",
      "itens": [
        "Import stopped being the bottleneck: cross-referencing more than 16 million rows runs on office hardware, with no dedicated infrastructure.",
        "Re-running with different parameters does not start from scratch, because the conversion is already persisted."
      ],
      "metricas": [
        {
          "valor": "2 wk → 6 h",
          "rotulo": "one company's import",
          "periodo": "before: split into batches, never finished",
          "base": "done in time for the client meeting"
        },
        {
          "valor": "16M+",
          "rotulo": "rows cross-referenced in one run",
          "periodo": "production scale",
          "base": "what made that scale workable in a working day"
        }
      ]
    },
    "aprendizado": "The gain did not come from optimizing the code that existed — it came from changing the shape of the data before processing it. I now treat “what format will this be read in” as an architectural decision, not an implementation detail.",
    "stack": [
      "Python",
      "FastAPI",
      "DuckDB",
      "Polars",
      "PyArrow",
      "Parquet",
      "React"
    ]
  },
  "contratos-bancarios": {
    "slug": "contratos-bancarios",
    "titulo": "Finding abusive interest in loan contracts without showing the model who signed",
    "resumo": "LLM extraction over sensitive documents: personal data is masked before any inference, the model extracts the clauses and code recomputes the rate to flag potentially abusive interest.",
    "padrao": "Private extraction, math in code",
    "dominio": "Finance",
    "periodo": "2026",
    "papel": {
      "tipo": "solo",
      "descricao": "Responsible for building the architecture: extraction, analysis, and the masking layer that keeps personal data from reaching the model."
    },
    "confidencial": true,
    "problema": {
      "texto": "Deciding whether a loan contract charges more interest than it should is expensive reading: someone has to find the right clauses across dozens of pages and redo the math. A language model is good at that — except the document is full of the signer's personal data.",
      "restricoes": [
        "The contract carries names, tax IDs, addresses, account numbers and amounts. Sending whole pages to an external provider processes a third party's personal data with no need to.",
        "Brazilian data protection law does not ask for good intentions, it asks for minimization: the model should receive only what the analysis cannot work without.",
        "The conclusion feeds a decision with financial consequences for the client. An answer nobody can check is not useful."
      ]
    },
    "decisao": {
      "texto": "Mask before any call; the model only extracts, into a validated schema; the rate is recomputed in code and compared with the published average.",
      "detalhes": [
        {
          "titulo": "Masking happens before inference, not after",
          "escolha": "Read the PDF locally, detect and replace personal data with stable placeholders, and only then call the model. The provider receives the structure and the financial figures; it never receives the person who signed. The substitution map stays inside the perimeter, so the human reviewer sees the document rehydrated.",
          "descartado": "Sending the document as-is and relying on the provider's retention policy, which is the shortest path and what most teams do.",
          "custo": "One more layer to build and maintain, plus the risk of masking too much and removing context the analysis needed. In exchange, personal data never leaves the perimeter — the guarantee stops depending on a vendor contract and becomes a property of the architecture."
        },
        {
          "titulo": "The model extracts, the code calculates",
          "escolha": "The model finds and normalizes the clauses — amount financed, term, installment, fees — returning an object validated against a schema. The effective rate is recomputed by deterministic code from those fields.",
          "descartado": "Asking the model to read the contract and answer directly whether the interest is abusive, which would settle everything in one call.",
          "custo": "Two steps instead of one, and a schema to maintain as contracts with different structures appear. In exchange, the number is reproducible and defensible: calling interest abusive is arithmetic plus a threshold, and a plausible answer nobody can reproduce does not survive a challenge."
        },
        {
          "titulo": "Abusive against a public benchmark, not a hardcoded number",
          "escolha": "Compare the recomputed rate against the published average for that credit product in the contract's period.",
          "descartado": "Hardcoding a threshold and treating everything above it as abusive.",
          "custo": "A dependency on an external source, and contracts whose product category is ambiguous. In exchange, the conclusion ships with its point of comparison — a verifiable claim rather than the system's opinion."
        }
      ]
    },
    "resultado": {
      "texto": "Every figure points to the clause it came from: the specialist reviews instead of searching.",
      "itens": [
        "Analysis that required reading every contract end to end became assisted: the specialist reviews instead of searching.",
        "Every extracted figure carries the clause it came from, so checking means reading an excerpt rather than the whole contract.",
        "No client personal data is sent to the model provider — the PDF is read and masked inside the perimeter before any call."
      ],
      "metricas": []
    },
    "aprendizado": "Privacy handled as a pipeline stage is verifiable; privacy handled as a vendor clause is a promise. Building the masking into the architecture cost more up front and removed the conversation about trusting the provider entirely.",
    "stack": [
      "Python",
      "FastAPI",
      "Mistral AI",
      "Presidio",
      "pdfplumber",
      "Pydantic"
    ]
  }
};
