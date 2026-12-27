from __future__ import annotations

from backend.config import DISCLOSURE_BANNER, MODEL_NAME


def build_agent_card() -> dict:
    return {
        "agent_name": "UN-AI",
        "clinic": "Al Noor Medical Center — Dubai Healthcare City (Simulated)",
        "disclosure": DISCLOSURE_BANNER,
        "model_name": MODEL_NAME,
        "items": [
            {
                "id": 1,
                "title": "Defined task",
                "body": "Coordinate outpatient visit logistics in English, Arabic, or Russian: confirm, reschedule, or cancel; recover opened slots through a waitlist offer; and prepare a non-diagnostic English pre-visit brief for the doctor.",
            },
            {
                "id": 2,
                "title": "Trigger",
                "body": "A patient or judge sends a text or voice message about a bound demo appointment. Staff actions start from the Human Oversight panel.",
            },
            {
                "id": 3,
                "title": "Workflow",
                "body": "Receive the message → run deterministic safety checks → call clinic tools if needed → update the simulated EMR → return a patient reply plus an execution trace. Waitlist offers and clinical escalations wait for a human.",
            },
            {
                "id": 4,
                "title": "Tools and integrations",
                "body": f"Gemini model `{MODEL_NAME}` with function calling. Tools: get_appointment_details, confirm_appointment, get_available_slots, reschedule_appointment, cancel_and_find_waitlist_match, save_pre_visit_brief, escalate_to_human. Optional voice input uses the browser Web Speech API; voice output uses server-side text-to-speech.",
            },
            {
                "id": 5,
                "title": "Data sources",
                "body": "Simulated SQLite EMR: appointments, clinic slots, waitlist, oversight queue, and audit logs. Prep rules come only from the clinic knowledge base.",
            },
            {
                "id": 6,
                "title": "Shape",
                "body": "One clinic coordinator agent. A human receptionist or nurse takes over waitlist offers, clinical escalations, and security blocks.",
            },
            {
                "id": 7,
                "title": "Human approval points",
                "body": "Waitlist slot offers require Approve or Reject. Clinical red flags and medication questions require Take Over. The agent does not book a recovered slot on its own.",
            },
            {
                "id": 8,
                "title": "When unsure or it fails",
                "body": "Missing appointments return an error. Clinical red flags escalate immediately. Prompt-injection and PII requests are blocked. If the model cannot finish, the patient is told a receptionist will follow up.",
            },
            {
                "id": 9,
                "title": "Data handling",
                "body": "Demo uses sample patients only. Phone numbers stay in the database and are never returned by agent tools or chat replies. Free-tier Gemini prompts must not contain real patient data.",
            },
            {
                "id": 10,
                "title": "Cost per task",
                "body": "Each run reports measured tokens and estimated_cost_usd = measured tokens × published API rate. Free-tier billed cost is $0. Guardrail blocks cost $0 because the model is not called. Average measured cost across 25 test cases: $0.001092 per task.",
            },
            {
                "id": 11,
                "title": "Built and planned",
                "body": "Built: multilingual chat, 4 judge scenarios, waitlist recovery with human approval, English pre-visit brief, red-flag escalation, PII block, execution trace, a 25-case live eval harness, and public hosting through May 2027. Planned: optional WhatsApp after submission and real EMR integration.",
            },
            {
                "id": 12,
                "title": "Limitations",
                "body": "Simulated EMR, not a live hospital system. No diagnosis or medication advice. Voice input depends on browser support. Russian voice output relies on an external service and may be delayed or unavailable. The agent is not fully autonomous.",
            },
            {
                "id": 13,
                "title": "Links",
                "body": "Live prototype: https://un-ai-dubai.onrender.com — Source code: https://github.com/Gaipov5791/un-ai-dubai",
            },
        ],
    }
