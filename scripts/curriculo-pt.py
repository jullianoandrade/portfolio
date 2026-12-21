"""Currículo em português (ReportLab, Calibri do Windows, A4), mesmo layout do inglês (curriculo-en.py).
Uso: python -I scripts/curriculo-pt.py public/Juliano-Andrade-Analista-de-IA.pdf"""
import sys
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, ListFlowable, ListItem, HRFlowable, KeepTogether
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

pdfmetrics.registerFont(TTFont("Calibri", "C:/Windows/Fonts/calibri.ttf"))
pdfmetrics.registerFont(TTFont("Calibri-Bold", "C:/Windows/Fonts/calibrib.ttf"))
pdfmetrics.registerFontFamily("Calibri", normal="Calibri", bold="Calibri-Bold")

PAD_NOME, PAD_SEC, PAD_TIT, PAD_ITEM, PAD_REGUA, PAD_REGUA2, MARGEM_TOPO = 3.4, 9, 5, 0.5, 2, 5, 45

TXT, GREY, RULE = HexColor("#1a1a1a"), HexColor("#555555"), HexColor("#b8b8b8")
# medidas do currículo original: margens de 60 pt, entrelinha 13,6, marcador de 9 pt, títulos de 11 pt
nome = ParagraphStyle("nome", fontName="Calibri-Bold", fontSize=21, leading=25, textColor=TXT, spaceAfter=PAD_NOME)
cab = ParagraphStyle("cab", fontName="Calibri", fontSize=10.5, leading=14, textColor=TXT)
sec = ParagraphStyle("sec", fontName="Calibri-Bold", fontSize=12.5, leading=15, textColor=TXT, spaceBefore=PAD_SEC)
tit = ParagraphStyle("tit", fontName="Calibri-Bold", fontSize=11, leading=13.8, textColor=TXT, spaceBefore=PAD_TIT)
sub = ParagraphStyle("sub", fontName="Calibri", fontSize=10, leading=13.8, textColor=GREY)
corpo = ParagraphStyle("corpo", fontName="Calibri", fontSize=10.5, leading=13.6, textColor=TXT)
item = ParagraphStyle("item", parent=corpo, spaceAfter=PAD_ITEM)


def link(url, txt=None):
    return f'<a href="https://{url}" color="#1155cc">{txt or url}</a>'


def secao(t):
    return [Paragraph(t, sec), HRFlowable(width="100%", thickness=0.6, color=RULE, spaceBefore=PAD_REGUA, spaceAfter=PAD_REGUA2)]


def lista(itens):
    return ListFlowable(
        [ListItem(Paragraph(i, item), leftIndent=11, value="•") for i in itens],
        bulletType="bullet", start="•", leftIndent=11, bulletFontName="Calibri", bulletFontSize=9,
        bulletColor=HexColor("#000000"),
    )


def bloco(titulo, linha, itens):
    partes = [Paragraph(titulo, tit)]
    if linha:
        partes.append(Paragraph(linha, sub))
    partes.append(lista(itens))
    return partes


proj = ParagraphStyle("proj", fontName="Calibri-Bold", fontSize=10.5, leading=13.6, textColor=TXT, spaceBefore=4, keepWithNext=1)


def subbloco(titulo, itens):
    """Projeto dentro de uma experiência: título menor e itens, no recuo da experiência."""
    return [KeepTogether([Paragraph(titulo, proj), lista(itens)])]


s = [
    Paragraph("Juliano Rodrigues de Andrade", nome),
    Paragraph("<b>Analista de IA</b> | Workflows com LLM | Agentes de IA | RAG | MCP | Python", cab),
    Paragraph('21 anos | Gravataí, RS | <a href="mailto:juliano.andrade.cs@gmail.com" color="#1155cc">juliano.andrade.cs@gmail.com</a>', cab),
    Paragraph(f'{link("linkedin.com/in/jullianoandrade")} | {link("github.com/jullianoandrade")} | {link("julianoandrade.is-a.dev")}', cab),
]
s += secao("RESUMO")
s.append(Paragraph(
    "Analista de IA que conduz projetos de IA de ponta a ponta, do desenho ao deploy e à melhoria "
    "contínua: workflows com LLM, agentes integrados aos sistemas da empresa, RAG e engenharia de contexto, com "
    "avaliação, observabilidade e segurança desde o início. Primeiro profissional de automação do Grupo Studio, onde "
    "comecei a área automatizando processos na prática e entreguei soluções em cinco setores, transformando problemas "
    "pouco definidos em sistemas em produção. Também criei por conta própria um agente de atendimento por WhatsApp que "
    "vendi a 3 empresas, onde roda em produção.", corpo))

s += secao("EXPERIÊNCIA")
s += (bloco("Grupo Studio — Analista de IA", "nov/2025 – atual | Gravataí, RS", [
    "Primeiro profissional de automação da empresa: comecei automatizando na prática tudo o que era manual, com "
    "ferramentas e bibliotecas que deram certo e que a área segue usando.",
    "Conduzo cada projeto de IA de ponta a ponta, com back-end em Python, dados e interface: levanto as regras de negócio "
    "com o setor, desenho a solução, coloco em produção e acompanho a evolução.",
    "Destaque trimestral do time de tecnologia (1º tri 2026), pelas entregas do projeto de automação do tributário.",
    "Ajudei na integração técnica dos primeiros colegas que chegaram à automação, repassando ferramentas e regras de "
    "negócio, e já realizei treinamentos internos mostrando como as automações da empresa evoluíram.",
]))
s += subbloco("Automação do setor tributário (encabecei o projeto)", [
    "Mais de 10 RPAs em produção que coletam os documentos de cada cliente nos portais da Receita Federal e do eSocial, "
    "onde não há API, e os entregam em pastas estruturadas para a análise: mais de 90% dos jobs do setor automatizados, "
    "o diagnóstico de cada cliente caiu de 4 dias para 1 e o setor dobrou as entregas, recorde histórico.",
    "Monitoramento com LLM multimodal: quando um robô para numa tela inesperada de madrugada, o modelo lê o print do "
    "erro e decide entre retomar a execução e sinalizar o caso, para o diagnóstico estar pronto pela manhã.",
    "Robôs em Python, Playwright e OpenCV, rodando em VMs e consumindo a fila do orquestrador da área, com deploy e "
    "monitoramento padronizados; mais de 1.000 documentos fiscais processados em 3 meses.",
])
s += subbloco("Análise de juros abusivos em contratos bancários (jurídico)", [
    "Sistema que lê contratos bancários em PDF e aponta possíveis juros abusivos, com cada número acompanhado da "
    "cláusula de origem: o especialista passou a revisar em vez de procurar.",
    "Dados pessoais mascarados (Presidio) antes de qualquer chamada ao modelo; o LLM extrai as cláusulas em objeto "
    "validado por schema (Pydantic) e a taxa efetiva é recalculada em código e comparada à média publicada para a "
    "modalidade. Back-end em Python e FastAPI, interface e integração com Mistral AI.",
])
s += subbloco("Plataforma de apuração de créditos previdenciários (em time)", [
    "Responsável pelo back-end e pela arquitetura de ingestão: milhares de XMLs de eventos trabalhistas convertidos para "
    "Parquet e cruzados com DuckDB fora da memória.",
    "A importação de uma empresa, que levava 2 semanas sem chegar ao fim, passou a rodar em 6 horas; mais de 16 milhões "
    "de linhas cruzadas por apuração no notebook do analista, sem infraestrutura dedicada. A conversão fica persistida, "
    "então refazer uma apuração não recomeça do zero. Python, FastAPI, Polars, PyArrow e React.",
])
s += subbloco("Outras entregas", [
    "Gerador de laudo técnico preliminar para a Lei do Bem com LLM (Next.js, OpenAI): o rascunho que levava horas de "
    "especialista passou a sair durante a reunião com o cliente.",
    "Comunicação automatizada com mais de 1.000 clientes, com e-mails e relatórios individualizados de processos "
    "judiciais; um fluxo que levava semanas virou pipeline automatizado.",
    "Integração da emissão de notas fiscais ao ERP Omie, eliminando o lançamento manual.",
])
s += (bloco("RM Locações — Auxiliar Administrativo", "abr/2025 – nov/2025 | Gravataí, RS", [
    "Desenvolvi automações para processos financeiros, reduzindo atividades manuais e retrabalho.",
    "Criei dashboards de acompanhamento de indicadores e KPIs.",
]))

s += secao("PROJETO PRÓPRIO")
s += (bloco("Agente de atendimento por WhatsApp — em produção em 3 empresas", None, [
    "Criei por conta própria um agente de atendimento consultivo e o vendi a 3 empresas, que o usam em produção sobre a "
    "mesma arquitetura, ajustada por operação e sem reescrita.",
    "Arquitetura em LangGraph com grafo de estado de 9 nós, memória persistida em PostgreSQL, RAG combinado com "
    "catálogo determinístico e transferência para atendente humano com briefing estruturado.",
    "Guardrails de saída contra preço inventado e promessa de prazo, 14 cenários de avaliação com LLM-as-judge rodando "
    "em CI e observabilidade com Langfuse.",
    "Tratamento de mensagens em rajada e de reentrega de webhook do WhatsApp (FastAPI, Docker).",
]))

s += secao("COMPETÊNCIAS TÉCNICAS")
s.append(lista([
    "<b>IA e LLMs:</b> workflows com LLM, agentes de IA, LangGraph, LangChain, RAG, engenharia de prompt e de contexto, "
    "MCP (integração de ferramentas e unificação de fontes), evals (LLM-as-judge), guardrails, Langfuse, fine-tuning, "
    "OpenAI, Gemini, Mistral AI",
    "<b>Back-end e linguagens:</b> Python, FastAPI, Pydantic, TypeScript, Next.js, React, PostgreSQL, Supabase",
    "<b>Dados:</b> DuckDB, Polars, Pandas, PyArrow, Parquet",
    "<b>Automação:</b> RPA, Playwright, OpenCV, integração de APIs e webhooks",
    "<b>Infra e qualidade:</b> Docker, Git e GitHub, CI, Vercel, Google Cloud (estrutura de projetos e API do Gemini), "
    "testes automatizados (Vitest)",
    "<b>Privacidade:</b> LGPD, mascaramento de dados pessoais (Presidio)",
]))
s += secao("FORMAÇÃO")
s.append(Paragraph("<b>Bacharelado em Ciência da Computação</b> — Unisinos | 5º semestre, conclusão prevista em 2028", corpo))
s.append(Paragraph("Iniciado em 2024 na Universidade La Salle, com transferência para a Unisinos.", sub))
s += secao("IDIOMAS")
s.append(lista(["Português: nativo", "Inglês: básico (A2), em desenvolvimento"]))

doc = SimpleDocTemplate(
    sys.argv[1], pagesize=A4, leftMargin=54, rightMargin=54, topMargin=MARGEM_TOPO, bottomMargin=50,
    title="Juliano Andrade - Analista de IA", author="Juliano Rodrigues de Andrade", subject="Currículo",
)
doc.build(s)
print("ok")
