"""Currículo em inglês, no layout do PDF em português (ReportLab, Calibri do Windows, A4).
Uso: python -I scripts/curriculo-en.py public/Juliano-Andrade-AI-Analyst.pdf"""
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
    Paragraph("Juliano Andrade", nome),
    Paragraph("<b>AI Analyst</b> | LLM Workflows | AI Agents | RAG | MCP | Python", cab),
    Paragraph(f'Gravataí, RS, Brazil | <a href="mailto:juliano.andrade.cs@gmail.com" color="#1155cc">juliano.andrade.cs@gmail.com</a>', cab),
    Paragraph(f'{link("linkedin.com/in/jullianoandrade")} | {link("github.com/jullianoandrade")} | {link("julianoandrade.is-a.dev")}', cab),
]
s += secao("SUMMARY")
s.append(Paragraph(
    "AI Analyst who runs AI projects end to end, from design to deployment and continuous improvement: "
    "LLM workflows, agents integrated with company systems, RAG and context engineering, with evaluation, observability "
    "and security from day one. First automation hire at Grupo Studio, where I built the practice from scratch by "
    "automating real processes and delivered solutions across five departments, turning loosely defined problems into "
    "production systems. I also built, on my own, a WhatsApp customer-service agent that I sold to 3 companies, where it "
    "runs in production.", corpo))

s += secao("EXPERIENCE")
s += (bloco("Grupo Studio — AI Analyst", "Nov 2025 – present | Gravataí, RS, Brazil", [
    "First automation professional in the company: started by automating everything that was manual, with tools and "
    "libraries that worked and that the team still uses.",
    "Run each AI project end to end, with a Python back-end, data and interface: gather business rules with the "
    "department, design the solution, ship it to production and follow its evolution.",
    "Quarterly highlight of the technology team (Q1 2026), for the results of the tax automation project.",
    "Helped onboard the first colleagues who joined the automation team, passing on tools and business rules, and "
    "have run internal training sessions showing how the company's automations evolved.",
]))
s += subbloco("Tax department automation (project lead)", [
    "More than 10 RPAs in production that collect each client's documents from the Brazilian federal tax (Receita "
    "Federal) and payroll (eSocial) portals, which have no API, and deliver them in structured folders for analysis: "
    "more than 90% of the department's jobs automated, each client's diagnosis dropped from 4 days to 1 and the "
    "department doubled its output, an all-time record.",
    "Multimodal LLM monitoring: when a robot stops on an unexpected screen overnight, the model reads the error "
    "screenshot and decides whether to resume the run or flag the case, so the diagnosis is ready by morning.",
    "Robots in Python, Playwright and OpenCV, running on VMs and consuming the team's orchestrator queue, with "
    "standardized deployment and monitoring; more than 1,000 tax documents processed in 3 months.",
])
s += subbloco("Abusive interest analysis in bank loan contracts (legal)", [
    "System that reads bank loan contracts in PDF and flags possibly abusive interest, with every figure linked to the "
    "clause it came from: the specialist now reviews instead of searching.",
    "Personal data masked (Presidio) before any model call; the LLM extracts the clauses into a schema-validated object "
    "(Pydantic) and the effective rate is recomputed in code and compared with the published average for that loan "
    "type. Back-end in Python and FastAPI, interface and integration with Mistral AI.",
])
s += subbloco("Social security credit assessment platform (team project)", [
    "Owned the back-end and the ingestion architecture: thousands of payroll event XMLs converted to Parquet and "
    "cross-referenced out of memory with DuckDB.",
    "An import that took 2 weeks without finishing now runs in 6 hours; more than 16 million rows cross-referenced per "
    "run on the analyst's laptop, with no dedicated infrastructure. The conversion is persisted, so re-running does not "
    "start from scratch. Python, FastAPI, Polars, PyArrow and React.",
])
s += subbloco("Other deliveries", [
    "LLM-based generator of preliminary technical reports for Brazil's R&amp;D tax incentive law (Lei do Bem) "
    "(Next.js, OpenAI): a draft that took a specialist hours now comes out during the client meeting.",
    "Automated communication with more than 1,000 clients through individualized emails and reports on their legal "
    "cases; a workflow that took weeks became an automated pipeline.",
    "Integrated invoice issuing into the Omie ERP, eliminating manual entry.",
])
s += (bloco("RM Locações — Administrative Assistant", "Apr 2025 – Nov 2025 | Gravataí, RS, Brazil", [
    "Built automations for financial processes, reducing manual work and rework.",
    "Created dashboards to track indicators and KPIs.",
]))

s += secao("OWN PROJECT")
s += (bloco("WhatsApp customer-service agent — in production at 3 companies", None, [
    "Built a consultative customer-service agent on my own and sold it to 3 companies, which run it in production on "
    "the same architecture, adjusted per operation without rewrites.",
    "LangGraph architecture with a 9-node state graph, memory persisted in PostgreSQL, RAG combined with a "
    "deterministic catalog, and handoff to a human agent with a structured brief.",
    "Output guardrails against invented prices and promised dates, 14 evaluation scenarios with LLM-as-judge running "
    "in CI, and observability with Langfuse.",
    "Handling of message bursts and WhatsApp webhook redelivery (FastAPI, Docker).",
]))

s += secao("TECHNICAL SKILLS")
s.append(lista([
    "<b>AI &amp; LLMs:</b> LLM workflows, AI agents, LangGraph, LangChain, RAG, prompt and context engineering, MCP "
    "(tool integration and source unification), evals (LLM-as-judge), guardrails, Langfuse, fine-tuning, OpenAI, "
    "Gemini, Mistral AI",
    "<b>Back-end &amp; languages:</b> Python, FastAPI, Pydantic, TypeScript, Next.js, React, PostgreSQL, Supabase",
    "<b>Data:</b> DuckDB, Polars, Pandas, PyArrow, Parquet",
    "<b>Automation:</b> RPA, Playwright, OpenCV, API and webhook integration",
    "<b>Infra &amp; quality:</b> Docker, Git and GitHub, CI, Vercel, Google Cloud (project setup and Gemini API), "
    "automated testing (Vitest)",
    "<b>Privacy:</b> LGPD (Brazil's data protection law), personal data masking (Presidio)",
]))
s += secao("EDUCATION")
s.append(Paragraph("<b>Bachelor's in Computer Science</b> — Unisinos | 5th semester, expected graduation 2028", corpo))
s.append(Paragraph("Started in 2024 at Universidade La Salle, then transferred to Unisinos.", sub))
s += secao("LANGUAGES")
s.append(lista(["Portuguese: native", "English: basic (A2), improving"]))

doc = SimpleDocTemplate(
    sys.argv[1], pagesize=A4, leftMargin=54, rightMargin=54, topMargin=MARGEM_TOPO, bottomMargin=50,
    title="Juliano Andrade - AI Analyst", author="Juliano Andrade", subject="Résumé",
)
doc.build(s)
print("ok")
