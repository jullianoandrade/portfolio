import type { Caso, SlugCaso } from "./tipos";

/** Casos existentes (pt), reorganizados em problema → decisão → resultado. Fatos preservados da V8. */
export const casosBasePT: Record<Exclude<SlugCaso, "diagnostico-em-um-dia">, Caso> = {
  "agente-conversacional": {
    "slug": "agente-conversacional",
    "titulo": "Um agente que atende no WhatsApp e sabe a hora de chamar um humano",
    "resumo": "Agente conversacional em produção: memória entre turnos, recomendação a partir de catálogo próprio, RAG para dúvida conceitual, barreira de saída e passagem para um especialista com briefing pronto. Aplicado ao comercial, no WhatsApp.",
    "padrao": "Agente com guardrails e handoff humano",
    "dominio": "Varejo",
    "periodo": "2026",
    "papel": {
      "tipo": "autoral",
      "descricao": "Do desenho do grafo ao deploy, incluindo os guardrails e a suíte de avaliação."
    },
    "confidencial": true,
    "problema": {
      "texto": "Atendimento consultivo no WhatsApp quebra o laço ingênuo de mensagem → modelo → resposta. A pessoa escreve em rajada, o canal reentrega o evento se você demorar, e a conversa precisa lembrar de ontem. Qualquer um dos três, sozinho, já produz um atendimento que parece quebrado.",
      "restricoes": [
        "A pessoa manda três mensagens em oito segundos. São um pensamento só — responder cada uma gera três respostas desencontradas.",
        "O webhook não pode esperar o modelo. Se a resposta demora, a API do WhatsApp reentrega o evento e a conversa duplica.",
        "A conversa é longa e precisa lembrar. O estado não cabe no prompt e não pode viver em memória de processo, que morre no primeiro redeploy.",
        "O agente não pode inventar preço nem prometer prazo. Em venda consultiva, errar isso custa mais caro que não responder."
      ]
    },
    "decisao": {
      "texto": "Grafo de estado explícito, catálogo determinístico ao lado da busca semântica, barreira de saída contra preço inventado, 14 cenários de avaliação rodando a cada mudança e passagem para um humano com o resumo pronto.",
      "detalhes": [
        {
          "titulo": "A barreira roda depois de compor, não dentro do prompt",
          "escolha": "Verificar o texto já pronto contra regras explícitas, como última etapa antes de persistir.",
          "descartado": "Confiar na instrução do prompt para o modelo não inventar preço nem prazo.",
          "custo": "Uma passada a mais por resposta e um conjunto de regras para manter. Em troca, a classe de erro deixa de ser probabilística: pedir no prompt reduz a chance, verificar a saída elimina o caso."
        },
        {
          "titulo": "Estado tipado em vez de dicionário solto",
          "escolha": "Contrato explícito entre os nós do grafo, verificável antes de rodar.",
          "descartado": "Passar um dicionário livre de nó para nó, que é o caminho mais rápido.",
          "custo": "Mais cerimônia para adicionar um campo. Em troca, renomear algo quebra no import e não às duas da manhã em produção."
        },
        {
          "titulo": "Dois motores, selecionados por variável de ambiente",
          "escolha": "Manter o orquestrador imperativo antigo vivo ao lado do grafo novo, alternável sem redeploy.",
          "descartado": "Migrar de uma vez e apagar o caminho antigo.",
          "custo": "Código duplicado e duas implementações para manter durante a transição. Em troca, o rollback é uma variável de ambiente, não uma madrugada."
        },
        {
          "titulo": "Telefone pseudonimizado antes de sair do processo",
          "escolha": "Hash com salt aplicado antes de qualquer log ou trace de observabilidade.",
          "descartado": "Logar o número cru, que é mais simples de depurar quando algo dá errado.",
          "custo": "Depurar um caso específico exige recalcular o hash. Em troca, nenhum trace devolve o número de ninguém."
        }
      ],
      "arquitetura": {
        "diagramaId": "agente",
        "legenda": "Linha tracejada é rota condicional. O guard roda depois da composição, não dentro do prompt.",
        "nos": {
          "carregar": {
            "rotulo": "carregar",
            "descricao": "Hidrata o estado a partir do checkpointer em Postgres e da memória acumulada."
          },
          "entender": {
            "rotulo": "entender",
            "descricao": "Extrai intenção, entidades e o que ainda falta saber sobre quem está do outro lado."
          },
          "decidir": {
            "rotulo": "decidir",
            "descricao": "Roteia: seguir conversando, agendar, ou entregar a um humano."
          },
          "recuperar": {
            "rotulo": "recuperar",
            "descricao": "Resolve o catálogo canônico e, em dúvida conceitual, consulta o índice vetorial."
          },
          "agendar": {
            "rotulo": "agendar",
            "descricao": "Conversa com a agenda real e devolve horários que existem."
          },
          "compor": {
            "rotulo": "compor",
            "descricao": "Redige a resposta usando só o contexto que foi recuperado."
          },
          "guard": {
            "rotulo": "guard",
            "descricao": "Barreira de saída: não inventa preço, não promete prazo, não extrapola o catálogo. Roda sobre o texto pronto."
          },
          "persistir": {
            "rotulo": "persistir",
            "descricao": "Grava memória e entendimento acumulado para o próximo turno."
          },
          "handoff": {
            "rotulo": "handoff",
            "descricao": "Monta o briefing estruturado e entrega ao especialista humano."
          }
        }
      }
    },
    "resultado": {
      "texto": "Em produção em 3 empresas com a mesma arquitetura, ajustada sem reescrita.",
      "itens": [
        "O agente conduz a conversa inteira, recomenda a partir do catálogo e entrega ao especialista com briefing estruturado, em vez de transferir uma transcrição crua.",
        "A avaliação automatizada roda com um modelo como juiz e devolve código de saída binário, então entra em CI como qualquer teste. Os cenários cobrem o que mais dói: inventar preço, prometer prazo, responder fora do catálogo e perder o fio entre turnos.",
        "Rollback de motor sem redeploy durante toda a migração para o grafo."
      ],
      "metricas": [
        {
          "valor": "3",
          "rotulo": "clientes em produção sobre a mesma arquitetura",
          "periodo": "2026",
          "base": "ajuste por operação, não reescrita"
        },
        {
          "valor": "14",
          "rotulo": "cenários de eval rodando em CI",
          "periodo": "desde jun/2026"
        },
        {
          "valor": "9",
          "rotulo": "nós no grafo de conversa",
          "periodo": "arquitetura atual"
        }
      ]
    },
    "aprendizado": "Guardrail dentro do prompt é pedido; guardrail fora do prompt é garantia. Passei a tratar a saída do modelo como entrada não confiável — a mesma postura que qualquer um tem com entrada de usuário, e que por algum motivo se perde quando o texto vem de um LLM.",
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
    "titulo": "Laudo técnico preliminar redigido por modelo de linguagem",
    "resumo": "Geração de documento técnico com LLM, com lacuna marcada em vez de inventada: um apresentador percorre um checklist guiado e o sistema redige o laudo preliminar de enquadramento de projetos de PD&I, em PDF.",
    "padrao": "Documento gerado por LLM, revisado por humano",
    "dominio": "Incentivo à inovação",
    "periodo": "2026",
    "papel": {
      "tipo": "solo",
      "descricao": "Da porta de acesso à geração do PDF, incluindo os prompts que redigem o laudo."
    },
    "confidencial": true,
    "problema": {
      "texto": "O enquadramento de um projeto de PD&I em lei de incentivo é trabalho de especialista, e a primeira versão do laudo consumia horas de especialista para produzir um rascunho que seria revisado de qualquer forma.",
      "restricoes": [
        "O laudo é preliminar e precisa dizer isso. Vai para revisão de responsável técnico habilitado antes de qualquer submissão — está impresso no rodapé de toda página do PDF.",
        "A chave da API não pode chegar ao navegador em nenhum caminho do código.",
        "O modelo não pode inventar dado ausente: o que faltar tem que sair explicitamente como pendência."
      ]
    },
    "decisao": {
      "texto": "Uma chamada isolada por projeto e outra para a conclusão; o que faltar sai como pendência, nunca inventado.",
      "detalhes": [
        {
          "titulo": "Uma chamada por projeto, mais uma para a conclusão",
          "escolha": "Cada projeto recebe análise completa e isolada; a conclusão geral recebe só uma síntese de cada.",
          "descartado": "Espremer todos os projetos num prompt só, que é mais barato em número de chamadas.",
          "custo": "Mais chamadas e mais latência total. Em troca, os projetos não disputam espaço de contexto, e o prompt da conclusão não cresce sem limite conforme o cliente tem mais projetos."
        },
        {
          "titulo": "Erro trafega por código, não por mensagem",
          "escolha": "Um tipo enumerado de erro; a interface ramifica no código e escolhe o texto.",
          "descartado": "Repassar ao cliente a mensagem de erro que o provedor devolveu.",
          "custo": "Mapear cada caso de falha. Em troca, detalhe de erro do provedor vai para o log do servidor e nunca para a tela de quem está com o cliente na frente."
        }
      ]
    },
    "resultado": {
      "texto": "O rascunho que levava horas de especialista sai durante a própria reunião: o especialista revisa em vez de redigir.",
      "itens": [
        "O rascunho que levava horas de especialista sai durante a própria reunião, e o especialista entra para revisar em vez de redigir.",
        "Nenhum caminho do código envia a chave da API ao navegador: a rota converte o stream do provedor em texto e trocar de provedor mexe num arquivo só."
      ],
      "metricas": [
        {
          "valor": "5",
          "rotulo": "etapas no checklist guiado",
          "periodo": "versão atual"
        },
        {
          "valor": "6",
          "rotulo": "seções fixas no laudo gerado",
          "periodo": "versão atual"
        }
      ]
    },
    "aprendizado": "Gerar documento com LLM é fácil; gerar documento que alguém assina embaixo é outro problema. A parte difícil não foi o prompt — foi decidir o que o sistema faz quando falta informação, e garantir que ele aponte a lacuna em vez de preenchê-la.",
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
    "titulo": "Dezesseis milhões de linhas rodando no notebook do analista",
    "resumo": "Pipeline de dados em escala na máquina que a operação já tem: lê eventos trabalhistas compactados, converte para formato colunar e cruza milhões de linhas para apurar créditos previdenciários.",
    "padrao": "Pipeline de dados colunar, fora da memória",
    "dominio": "Dados trabalhistas",
    "periodo": "2026",
    "papel": {
      "tipo": "time",
      "descricao": "Estruturei o backend. A arquitetura de ingestão que fez os arquivos grandes entrarem rápido foi decidida, testada e implementada por mim."
    },
    "confidencial": true,
    "problema": {
      "texto": "Apurar crédito previdenciário exige cruzar milhões de eventos trabalhistas entre si — quem é a pessoa, o que foi pago, o que foi retido — e conferir cada resultado contra o evento de fechamento do período. Feito do jeito óbvio, carregando tudo em memória linha a linha, a importação arrasta a ponto de inviabilizar o ritmo de trabalho do analista.",
      "restricoes": [
        "Os arquivos chegam compactados, com milhares de XMLs dentro de um único pacote.",
        "O software roda na máquina do analista, não num cluster. A memória disponível é a de um notebook de trabalho.",
        "O cruzamento não é um join simples: um evento precisa ser auditado contra o evento de fechamento, que chega separado.",
        "Uma apuração demorada sem sinal de progresso é indistinguível de uma travada — e o analista mata o processo."
      ]
    },
    "decisao": {
      "texto": "Converter os eventos para formato colunar e cruzar fora da memória, com a conversão persistida como etapa própria.",
      "detalhes": [
        {
          "titulo": "Colunar e fora da memória, em vez de linha a linha",
          "escolha": "Converter os eventos para Parquet e cruzar com DuckDB, que lê o formato colunar direto do disco e processa mais dados do que caberia na RAM.",
          "descartado": "Carregar os eventos parseados num dataframe em memória, que é o caminho natural em Python e funciona bem até a escala real chegar.",
          "custo": "Uma etapa de conversão a mais no pipeline e um formato intermediário para gerenciar. Em troca, o cruzamento passa a rodar em tempo de trabalho, na máquina que a operação já tem."
        },
        {
          "titulo": "A conversão é etapa própria e fica persistida",
          "escolha": "Separar a extração e a conversão da apuração, gravando o resultado intermediário em disco.",
          "descartado": "Converter sob demanda a cada execução, o que mantém o pipeline mais simples.",
          "custo": "Espaço em disco e o cuidado de invalidar o intermediário quando a entrada muda. Em troca, reexecutar a apuração — que é o que mais se faz durante uma análise — deixa de repetir a parte cara."
        }
      ]
    },
    "resultado": {
      "texto": "A importação de uma empresa, que levava 2 semanas particionada e sem chegar ao fim, passou a rodar em 6 horas, concluída a tempo da reunião marcada com o cliente.",
      "itens": [
        "A importação deixou de ser o gargalo: o cruzamento de mais de 16 milhões de linhas roda em hardware de escritório, sem infraestrutura dedicada.",
        "Reexecutar uma apuração com parâmetros diferentes não recomeça do zero, porque a conversão já está persistida."
      ],
      "metricas": [
        {
          "valor": "2 sem → 6 h",
          "rotulo": "importação de uma empresa",
          "periodo": "antes particionada, sem chegar ao fim",
          "base": "concluída a tempo da reunião com o cliente"
        },
        {
          "valor": "16 mi+",
          "rotulo": "linhas cruzadas numa apuração",
          "periodo": "escala de produção",
          "base": "o que tornou essa escala viável em tempo de trabalho"
        }
      ]
    },
    "aprendizado": "O ganho não veio de otimizar o código que existia — veio de trocar o formato dos dados antes de processá-los. Passei a tratar “em que formato isso vai ser lido” como decisão de arquitetura, não como detalhe de implementação.",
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
    "titulo": "Achar juros abusivos em contrato bancário sem mostrar o cliente ao modelo",
    "resumo": "Extração com LLM sobre documento sensível: os dados pessoais são mascarados antes de qualquer inferência, o modelo extrai as cláusulas e o código recalcula a taxa para identificar possíveis juros abusivos.",
    "padrao": "Extração com privacidade e cálculo em código",
    "dominio": "Finanças",
    "periodo": "2026",
    "papel": {
      "tipo": "solo",
      "descricao": "Responsável pela construção da arquitetura: extração, análise e a camada de mascaramento que impede dado sensível de chegar ao modelo."
    },
    "confidencial": true,
    "problema": {
      "texto": "Avaliar se um contrato bancário cobra juros acima do devido é leitura cara: alguém precisa achar as cláusulas certas no meio de dezenas de páginas e refazer a conta. É trabalho que um modelo de linguagem faz bem — exceto por um detalhe: o documento está cheio de dado pessoal de quem assinou.",
      "restricoes": [
        "O contrato carrega nome, CPF, endereço, número de conta e valores. Mandar a página inteira para um provedor externo é tratar dado pessoal de terceiro sem necessidade.",
        "A LGPD não pede boa intenção, pede minimização: o modelo só deve receber o que é indispensável para a análise.",
        "A conclusão é usada numa decisão com consequência financeira para o cliente. Resposta que não dá para conferir não serve."
      ]
    },
    "decisao": {
      "texto": "Mascarar antes de qualquer chamada; o modelo só extrai, em formato validado; a taxa é recalculada em código e comparada à média publicada.",
      "detalhes": [
        {
          "titulo": "O mascaramento acontece antes da inferência, não depois",
          "escolha": "Ler o PDF localmente, identificar e substituir os dados pessoais por marcadores estáveis, e só então chamar o modelo. O provedor recebe a estrutura e os números financeiros; nunca recebe quem assinou. O mapa de substituição fica no perímetro, então o revisor humano vê o documento reidratado.",
          "descartado": "Enviar o documento como veio e confiar na política de retenção do provedor, que é o caminho mais curto e o que a maioria faz.",
          "custo": "Uma camada a mais para construir e manter, e o risco de mascarar demais e tirar contexto que a análise precisava. Em troca, o dado pessoal nunca sai do perímetro — a garantia deixa de depender do contrato com o fornecedor e passa a ser propriedade da arquitetura."
        },
        {
          "titulo": "O modelo extrai, o código calcula",
          "escolha": "O modelo acha e normaliza as cláusulas — valor financiado, prazo, parcela, encargos — devolvendo um objeto validado contra schema. A taxa efetiva é recalculada por código determinístico a partir desses campos.",
          "descartado": "Pedir ao modelo que leia o contrato e responda direto se o juro é abusivo, que resolveria tudo numa chamada.",
          "custo": "Dois passos em vez de um, e um schema para manter conforme aparecem contratos com estrutura diferente. Em troca, o número é reproduzível e defensável: dizer que um juro é abusivo é aritmética mais um limiar, e resposta plausível que ninguém consegue refazer não se sustenta numa contestação."
        },
        {
          "titulo": "Abusivo em relação a uma referência pública, não a um número fixo",
          "escolha": "Comparar a taxa recalculada com a média publicada para aquela modalidade de crédito no período do contrato.",
          "descartado": "Fixar um limiar no código e tratar tudo acima dele como abusivo.",
          "custo": "Depender de uma fonte externa e lidar com contratos de modalidade ambígua. Em troca, a conclusão vem acompanhada do ponto de comparação — vira afirmação verificável em vez de opinião do sistema."
        }
      ]
    },
    "resultado": {
      "texto": "Cada número aponta a cláusula de origem: o especialista revisa em vez de procurar.",
      "itens": [
        "A análise que exigia leitura integral de cada contrato passou a ser assistida: o especialista revisa em vez de procurar.",
        "Cada número extraído vem acompanhado da cláusula de origem, então conferir é ler um trecho e não o contrato inteiro.",
        "Nenhum dado pessoal de cliente é enviado ao provedor do modelo — o PDF é lido e mascarado dentro do perímetro antes de qualquer chamada."
      ],
      "metricas": []
    },
    "aprendizado": "Privacidade tratada como etapa do pipeline é verificável; tratada como cláusula de contrato com o fornecedor, é promessa. Construir o mascaramento como parte da arquitetura custou mais no começo e eliminou a conversa sobre confiar no provedor.",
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
