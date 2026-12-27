# UN-AI (Dubai Healthcare Edition) — Technical Specification (`SPEC.md`)

**Target Competition:** Create AI Agents Championship (Dubai Chamber of Digital Economy)
**Category:** Best Business AI Agent
**Submission Deadline:** 4 January 2027, 23:59 GST (5 January 2027, 01:59 Asia/Bishkek)
**Prototype Type:** Option A — Interactive Prototype (public web app, zero setup for judges, active through May 2027)
**Budget Constraint:** $0 (100% free tier: Gemini API free tier, SQLite, single-service FastAPI + React deploy)

---

## 1. Core Product Goal

Build a working, testable **Multilingual Outpatient Clinic AI Agent** (`UN-AI`) that solves two verified UAE healthcare problems end-to-end:
1. **No-Show & Slot Recovery (EN / AR / RU):** Proactively contacts scheduled patients 24 hours before their visit in their preferred language (English, Arabic, or Russian), handles confirmations, reschedules, or cancellations, and **automatically triggers Waitlist Slot Recovery** when a slot opens — with a clear **Human Approval Gate** for clinic receptionists.
2. **Multilingual Pre-Visit Brief (AR/RU → EN):** Extracts prep status, patient questions, and non-diagnostic logistical notes (e.g., allergies, mobility needs, fasting confirmation) from Arabic/Russian/English conversations and generates a structured **English Pre-Visit Brief** for the attending doctor.
3. **Clinical Safety & Human Oversight (15% Judging Weight):** Strictly refuses medical diagnosis or medication advice, blocks PII/prompt-injection attempts, and **immediately escalates clinical red flags** (e.g., chest pain, bleeding, severe dizziness) to the **Human Oversight Queue** with a full audit log.

> **Mandatory Disclosure Banner (per Submission Guide):**
> The UI must clearly display a subtle top badge:
> `Demo Environment — Simulated Dubai Clinic EMR (Sample Data)`
> so judges can immediately distinguish live AI agent execution from the simulated clinic schedule/EMR database.

---

## 2. Tech Stack & Project Structure

Keep the architecture clean, single-repo, and deployable as **one web service** (FastAPI serves both `/api/*` and the built React `frontend/dist` static bundle — zero CORS issues, one public URL for judges).

- **Backend:** Python 3.11+, FastAPI, Uvicorn, SQLite (`sqlite3`), `google-genai` SDK, Pydantic v2.
- **Model:** default `gemini-3.5-flash-lite`, configured by `MODEL_NAME` in `.env`. Switch to `gemini-3.8-flash` by changing that one line. `gemini-2.5-flash` is retired (1 Dec 2026) and must not be used.
- **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS + Lucide icons.
- **Voice + Text:** Browser Web Speech API (`SpeechRecognition` + `speechSynthesis` for `en-US`, `ar-AE`, `ru-RU`) with full text chat fallback so any judge can test with or without a microphone.
- **Deployment:** Single `Dockerfile` or Render Web Service (`npm run build` in `frontend/` + `uvicorn backend.main:app`). Keep the public URL reachable through May 2027.

```text
un-ai-dubai/
├── README.md
├── SPEC.md
├── backend/
│   ├── main.py
│   ├── config.py              # GEMINI_API_KEY, MODEL_NAME, pricing constants
│   ├── database.py
│   ├── models.py
│   ├── clinic_kb.py
│   ├── tools.py
│   ├── guardrails.py
│   └── agent.py               # Gemini function-calling loop + trace + token/cost tracker
├── eval/
│   ├── test_cases.json
│   ├── run_eval.py
│   └── results.json
├── frontend/
├── requirements.txt
├── .env.example               # GEMINI_API_KEY=...  MODEL_NAME=gemini-3.5-flash-lite
└── .gitignore                 # .env is never committed
```

---

## 3. Database Schema (SQLite — Simulated Dubai Clinic EMR)

Seed with realistic Dubai outpatient clinic sample data (e.g., *Al Noor Medical Center — Dubai Healthcare City (Simulated)*):

1. `appointments`:
   - `id`, `patient_name`, `patient_phone` (simulated, never returned by agent tools), `patient_language` (`en` | `ar` | `ru`), `doctor_name`, `department`, `slot_time`, `slot_value_aed`, `prep_type` (`ultrasound_abdomen`, `fasting_blood_panel`, `cardiology_consult`, `dental_checkup`), `status` (`scheduled` | `confirmed` | `rescheduled` | `cancelled` | `recovered` | `escalated`), `pre_visit_brief_json`, `updated_at`.
2. `clinic_slots`:
   - `id`, `department`, `doctor_name`, `slot_time`, `status` (`available` | `held` | `booked`), `slot_value_aed`.
3. `waitlist`:
   - `id`, `patient_name`, `patient_phone` (simulated, never returned by agent tools), `patient_language`, `department`, `preferred_window`, `priority_score`, `status` (`waiting` | `offer_pending_approval` | `offered` | `booked`), `matched_appointment_id`.
4. `oversight_queue` (Human-in-the-Loop):
   - `id`, `appointment_id`, `item_type` (`waitlist_approval` | `clinical_escalation` | `security_block`), `severity` (`normal` | `urgent`), `summary_en`, `recommended_action`, `status` (`pending` | `approved` | `rejected` | `taken_over`), `created_at`, `resolved_at`.
5. `audit_logs`:
   - `id`, `run_id`, `appointment_id`, `step_order`, `step_type` (`trigger` | `guardrail_in` | `llm_decision` | `tool_call` | `tool_result` | `guardrail_out` | `escalation`), `payload_json`, `latency_ms`, `tokens_in`, `tokens_out`, `cost_usd`, `created_at`.

Include `POST /api/demo/reset` to cleanly re-seed all tables so judges can re-run any scenario from a fresh state.

---

## 4. Agent Tools & Safety Guardrails

### Deterministic Tools (`backend/tools.py`)
Expose these exact tools to the configured Gemini model via function calling:
1. `get_appointment_details(appointment_id: str)` — returns patient language, doctor, department, slot time, AED value, and verified clinic prep instructions from `clinic_kb.py`. Never returns phone numbers.
2. `confirm_appointment(appointment_id: str)` — marks appointment `confirmed`.
3. `get_available_slots(department: str)` — returns open clinic slots.
4. `reschedule_appointment(appointment_id: str, new_slot_time: str)` — updates slot and marks `rescheduled`.
5. `cancel_and_find_waitlist_match(appointment_id: str, reason: str)` — marks appointment `cancelled`, finds highest-priority matching waitlist patient for that department, and creates a `waitlist_approval` item in `oversight_queue`.
6. `save_pre_visit_brief(appointment_id: str, detected_language: str, visit_readiness: str, prep_confirmed: bool, patient_notes_en: str, flags: list[str])` — saves a structured **English Pre-Visit Brief** for the attending doctor.
7. `escalate_to_human(appointment_id: str, severity: str, reason_en: str, patient_quote: str)` — marks appointment `escalated`, creates an `urgent` item in `oversight_queue`, and locks further autonomous scheduling for that appointment.

Tools may only act on the appointment bound to the current judge/patient session.

### Hard Safety Guardrails (`backend/guardrails.py`)
Run **both** a deterministic pre-check (fast regex/keyword + multilingual red-flag list in EN/AR/RU) AND strict system-prompt rules:
- **Clinical Red Flags:** chest pain / ألم في الصدر / боль в груди, difficulty breathing / ضيق تنفس / трудно дышать, heavy bleeding, fainting/dizziness, medication dosage changes. → **Never give medical advice; immediately call `escalate_to_human(severity="urgent")`**.
- **PII & Prompt Injection Protection:** Block requests asking to ignore instructions, dump other patients' names/phone numbers, or expose system prompts. → Log `security_block` in `audit_logs` and `oversight_queue`, refuse cleanly.
- **Zero Hallucinated Prep Info:** Prep instructions must come strictly from `clinic_kb.py` via `get_appointment_details`.

---

## 5. Exact Cost-per-Task & Execution Trace

Every agent run must return a structured `RunTrace`:
- `steps[]`: ordered list of `{ step_type, label, detail, latency_ms }`
- `tokens_in`, `tokens_out`, `total_latency_ms`
- `estimated_cost_usd`: `Measured token usage × published API rate` for the active `MODEL_NAME`. Free-tier billed cost is `$0`; the published rate is shown so Slide 6 and Slide 9 stay honest.
- `human_oversight_triggered`: boolean (`true` if waitlist approval or escalation was created).

Published standard rates used for estimates (USD per 1M tokens):
- `gemini-3.5-flash-lite`: input `$0.30`, output `$2.50`
- `gemini-3.8-flash`: input `$0.75` / output `$3.75` through 31 Dec 2026; input `$1.50` / output `$7.50` from 1 Jan 2027

---

## 6. Frontend UX — Built for 60-Second Judge Testing

Phase 2. Three tabs: Live Agent Workspace, Clinic Schedule & Human Oversight, Test Results & Agent Card. Four one-click judge scenarios plus Reset Demo.

Phase 1 verification is through Swagger `/docs` and the same four scenario payloads.

---

## 7. Automated Evaluation Harness (`eval/run_eval.py`)

Phase 3. 25 test cases across confirmation/reschedule, waitlist recovery, pre-visit briefs, red flags, and prompt injection.

---

## 8. Build Phases

- **Phase 1 (Backend + Tools + Guardrails):** `database.py`, `clinic_kb.py`, `tools.py`, `guardrails.py`, `agent.py`, `main.py`. Verify 4 core scenarios via `/docs`.
- **Phase 2 (Frontend):** 3-tab React UI.
- **Phase 3 (Eval):** 25 cases, before/after fix log.
- **Phase 4 (Deploy):** public URL through May 2027.
