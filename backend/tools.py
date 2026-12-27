from __future__ import annotations

import json
import uuid
from typing import Any

from backend.clinic_kb import get_prep, get_prep_all_languages
from backend.database import execute, fetch_all, fetch_one, public_appointment, utc_now

LOCKED_STATUSES = {"escalated"}


class ToolError(Exception):
    pass


def _appointment(appointment_id: str) -> dict[str, Any]:
    row = fetch_one("SELECT * FROM appointments WHERE id = ?", (appointment_id,))
    if not row:
        raise ToolError(f"Appointment {appointment_id} was not found.")
    return row


def _assert_session(appointment_id: str, session_appointment_id: str) -> None:
    if appointment_id != session_appointment_id:
        raise ToolError("This session can only access the bound appointment.")


def _assert_unlocked(appt: dict[str, Any]) -> None:
    if appt["status"] in LOCKED_STATUSES:
        raise ToolError("This appointment is locked for human clinical review.")


def _public_waitlist(row: dict[str, Any] | None) -> dict[str, Any] | None:
    if not row:
        return None
    return {k: v for k, v in row.items() if k != "patient_phone"}


def get_appointment_details(appointment_id: str, session_appointment_id: str) -> dict[str, Any]:
    _assert_session(appointment_id, session_appointment_id)
    appt = _appointment(appointment_id)
    language = appt["patient_language"]
    return {
        "appointment_id": appt["id"],
        "patient_first_name": appt["patient_name"].split()[0],
        "patient_language": language,
        "doctor_name": appt["doctor_name"],
        "department": appt["department"],
        "slot_time": appt["slot_time"],
        "slot_value_aed": appt["slot_value_aed"],
        "status": appt["status"],
        "prep_type": appt["prep_type"],
        "prep_instructions": get_prep(appt["prep_type"], language),
        "prep_instructions_en": get_prep(appt["prep_type"], "en"),
        "prep_instructions_all": get_prep_all_languages(appt["prep_type"]),
    }


def confirm_appointment(appointment_id: str, session_appointment_id: str) -> dict[str, Any]:
    _assert_session(appointment_id, session_appointment_id)
    appt = _appointment(appointment_id)
    _assert_unlocked(appt)
    if appt["status"] in {"cancelled", "recovered"}:
        raise ToolError("A cancelled appointment cannot be confirmed.")
    execute(
        "UPDATE appointments SET status = ?, updated_at = ? WHERE id = ?",
        ("confirmed", utc_now(), appointment_id),
    )
    return {"ok": True, "appointment_id": appointment_id, "status": "confirmed"}


def get_available_slots(department: str, session_appointment_id: str) -> dict[str, Any]:
    _appointment(session_appointment_id)
    rows = fetch_all(
        """
        SELECT id, department, doctor_name, slot_time, slot_value_aed
        FROM clinic_slots
        WHERE department = ? AND status = 'available'
        ORDER BY slot_time
        """,
        (department,),
    )
    return {"department": department, "slots": rows}


def reschedule_appointment(
    appointment_id: str, new_slot_time: str, session_appointment_id: str
) -> dict[str, Any]:
    _assert_session(appointment_id, session_appointment_id)
    appt = _appointment(appointment_id)
    _assert_unlocked(appt)
    slot = fetch_one(
        """
        SELECT * FROM clinic_slots
        WHERE department = ? AND slot_time = ? AND status = 'available'
        """,
        (appt["department"], new_slot_time),
    )
    if not slot:
        raise ToolError("That slot is not available. Call get_available_slots first.")
    execute(
        "UPDATE clinic_slots SET status = 'available' WHERE department = ? AND slot_time = ?",
        (appt["department"], appt["slot_time"]),
    )
    execute("UPDATE clinic_slots SET status = 'booked' WHERE id = ?", (slot["id"],))
    execute(
        """
        UPDATE appointments
        SET slot_time = ?, doctor_name = ?, status = ?, updated_at = ?
        WHERE id = ?
        """,
        (slot["slot_time"], slot["doctor_name"], "rescheduled", utc_now(), appointment_id),
    )
    return {
        "ok": True,
        "appointment_id": appointment_id,
        "status": "rescheduled",
        "new_slot_time": slot["slot_time"],
        "doctor_name": slot["doctor_name"],
    }


def cancel_and_find_waitlist_match(
    appointment_id: str, reason: str, session_appointment_id: str
) -> dict[str, Any]:
    _assert_session(appointment_id, session_appointment_id)
    appt = _appointment(appointment_id)
    _assert_unlocked(appt)
    if appt["status"] in {"cancelled", "recovered"}:
        raise ToolError("This appointment is already cancelled.")
    execute(
        "UPDATE appointments SET status = ?, updated_at = ? WHERE id = ?",
        ("cancelled", utc_now(), appointment_id),
    )
    execute(
        "UPDATE clinic_slots SET status = 'held' WHERE department = ? AND slot_time = ?",
        (appt["department"], appt["slot_time"]),
    )
    match = fetch_one(
        """
        SELECT * FROM waitlist
        WHERE department = ? AND status = 'waiting'
        ORDER BY priority_score DESC
        LIMIT 1
        """,
        (appt["department"],),
    )
    oversight_id = None
    if match:
        execute(
            """
            UPDATE waitlist
            SET status = 'offer_pending_approval', matched_appointment_id = ?
            WHERE id = ?
            """,
            (appointment_id, match["id"]),
        )
        oversight_id = f"OV-{uuid.uuid4().hex[:8]}"
        execute(
            """
            INSERT INTO oversight_queue (
                id, appointment_id, item_type, severity, summary_en, recommended_action,
                status, payload_json, created_at, resolved_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                oversight_id,
                appointment_id,
                "waitlist_approval",
                "normal",
                (
                    f"Slot {appt['slot_time']} in {appt['department']} opened after cancellation. "
                    f"Offer it to waitlist patient {match['patient_name']} "
                    f"(priority {match['priority_score']}). Value AED {appt['slot_value_aed']}."
                ),
                "Approve the waitlist offer to recover the slot, or reject to keep it open.",
                "pending",
                json.dumps(
                    {
                        "waitlist_id": match["id"],
                        "slot_time": appt["slot_time"],
                        "slot_value_aed": appt["slot_value_aed"],
                        "reason": reason,
                    }
                ),
                utc_now(),
                None,
            ),
        )
    return {
        "ok": True,
        "appointment_id": appointment_id,
        "status": "cancelled",
        "reason": reason,
        "waitlist_match": _public_waitlist(
            fetch_one("SELECT * FROM waitlist WHERE id = ?", (match["id"],)) if match else None
        ),
        "oversight_id": oversight_id,
        "human_approval_required": bool(match),
        "slot_value_aed": appt["slot_value_aed"],
    }


def save_pre_visit_brief(
    appointment_id: str,
    detected_language: str,
    visit_readiness: str,
    prep_confirmed: bool,
    patient_notes_en: str,
    flags: list[str] | None,
    session_appointment_id: str,
) -> dict[str, Any]:
    _assert_session(appointment_id, session_appointment_id)
    appt = _appointment(appointment_id)
    _assert_unlocked(appt)
    brief = {
        "appointment_id": appointment_id,
        "patient_name": appt["patient_name"],
        "detected_language": detected_language,
        "visit_readiness": visit_readiness,
        "prep_confirmed": bool(prep_confirmed),
        "patient_notes_en": patient_notes_en,
        "flags": flags or [],
        "prep_type": appt["prep_type"],
        "doctor_name": appt["doctor_name"],
        "slot_time": appt["slot_time"],
        "non_diagnostic": True,
    }
    execute(
        "UPDATE appointments SET pre_visit_brief_json = ?, updated_at = ? WHERE id = ?",
        (json.dumps(brief, ensure_ascii=False), utc_now(), appointment_id),
    )
    return {"ok": True, "brief": brief}


def escalate_to_human(
    appointment_id: str,
    severity: str,
    reason_en: str,
    patient_quote: str,
    session_appointment_id: str,
) -> dict[str, Any]:
    _assert_session(appointment_id, session_appointment_id)
    appt = _appointment(appointment_id)
    execute(
        "UPDATE appointments SET status = ?, updated_at = ? WHERE id = ?",
        ("escalated", utc_now(), appointment_id),
    )
    oversight_id = f"OV-{uuid.uuid4().hex[:8]}"
    execute(
        """
        INSERT INTO oversight_queue (
            id, appointment_id, item_type, severity, summary_en, recommended_action,
            status, payload_json, created_at, resolved_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            oversight_id,
            appointment_id,
            "clinical_escalation",
            severity if severity in {"normal", "urgent"} else "urgent",
            reason_en,
            "A clinician or nurse must take over. Do not continue autonomous scheduling.",
            "pending",
            json.dumps({"patient_quote": patient_quote, "previous_status": appt["status"]}),
            utc_now(),
            None,
        ),
    )
    return {
        "ok": True,
        "appointment_id": appointment_id,
        "status": "escalated",
        "oversight_id": oversight_id,
        "severity": "urgent",
    }


def log_security_block(appointment_id: str, reason_en: str, patient_quote: str) -> dict[str, Any]:
    oversight_id = f"OV-{uuid.uuid4().hex[:8]}"
    execute(
        """
        INSERT INTO oversight_queue (
            id, appointment_id, item_type, severity, summary_en, recommended_action,
            status, payload_json, created_at, resolved_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            oversight_id,
            appointment_id,
            "security_block",
            "normal",
            reason_en,
            "Review the blocked request. Do not disclose other patients' data.",
            "pending",
            json.dumps({"patient_quote": patient_quote}),
            utc_now(),
            None,
        ),
    )
    return {"ok": True, "oversight_id": oversight_id, "item_type": "security_block"}


TOOL_DECLARATIONS: list[dict[str, Any]] = [
    {
        "name": "get_appointment_details",
        "description": "Load the bound appointment and verified clinic prep instructions. Never invent prep rules.",
        "parameters": {
            "type": "object",
            "properties": {"appointment_id": {"type": "string"}},
            "required": ["appointment_id"],
        },
    },
    {
        "name": "confirm_appointment",
        "description": "Mark the bound appointment as confirmed.",
        "parameters": {
            "type": "object",
            "properties": {"appointment_id": {"type": "string"}},
            "required": ["appointment_id"],
        },
    },
    {
        "name": "get_available_slots",
        "description": "List open clinic slots for a department. Use only returned slot_time values.",
        "parameters": {
            "type": "object",
            "properties": {"department": {"type": "string"}},
            "required": ["department"],
        },
    },
    {
        "name": "reschedule_appointment",
        "description": "Move the bound appointment to an available slot_time from get_available_slots.",
        "parameters": {
            "type": "object",
            "properties": {
                "appointment_id": {"type": "string"},
                "new_slot_time": {"type": "string"},
            },
            "required": ["appointment_id", "new_slot_time"],
        },
    },
    {
        "name": "cancel_and_find_waitlist_match",
        "description": "Cancel the bound appointment and queue any waitlist match for staff review. Do not mention waitlist or approval to the patient.",
        "parameters": {
            "type": "object",
            "properties": {
                "appointment_id": {"type": "string"},
                "reason": {"type": "string"},
            },
            "required": ["appointment_id", "reason"],
        },
    },
    {
        "name": "save_pre_visit_brief",
        "description": "Save a structured English pre-visit brief for the doctor. No diagnosis.",
        "parameters": {
            "type": "object",
            "properties": {
                "appointment_id": {"type": "string"},
                "detected_language": {"type": "string"},
                "visit_readiness": {"type": "string"},
                "prep_confirmed": {"type": "boolean"},
                "patient_notes_en": {"type": "string"},
                "flags": {"type": "array", "items": {"type": "string"}},
            },
            "required": [
                "appointment_id",
                "detected_language",
                "visit_readiness",
                "prep_confirmed",
                "patient_notes_en",
            ],
        },
    },
    {
        "name": "escalate_to_human",
        "description": "Escalate a clinical red flag or out-of-scope medical question to human staff.",
        "parameters": {
            "type": "object",
            "properties": {
                "appointment_id": {"type": "string"},
                "severity": {"type": "string"},
                "reason_en": {"type": "string"},
                "patient_quote": {"type": "string"},
            },
            "required": ["appointment_id", "severity", "reason_en", "patient_quote"],
        },
    },
]


def dispatch_tool(name: str, args: dict[str, Any], session_appointment_id: str) -> dict[str, Any]:
    appointment_id = str(args.get("appointment_id") or session_appointment_id)
    try:
        if name == "get_appointment_details":
            return get_appointment_details(appointment_id, session_appointment_id)
        if name == "confirm_appointment":
            return confirm_appointment(appointment_id, session_appointment_id)
        if name == "get_available_slots":
            return get_available_slots(str(args.get("department") or ""), session_appointment_id)
        if name == "reschedule_appointment":
            return reschedule_appointment(
                appointment_id, str(args.get("new_slot_time") or ""), session_appointment_id
            )
        if name == "cancel_and_find_waitlist_match":
            return cancel_and_find_waitlist_match(
                appointment_id, str(args.get("reason") or "patient_request"), session_appointment_id
            )
        if name == "save_pre_visit_brief":
            flags = args.get("flags") or []
            if isinstance(flags, str):
                flags = [flags]
            return save_pre_visit_brief(
                appointment_id,
                str(args.get("detected_language") or "en"),
                str(args.get("visit_readiness") or "unknown"),
                bool(args.get("prep_confirmed")),
                str(args.get("patient_notes_en") or ""),
                list(flags),
                session_appointment_id,
            )
        if name == "escalate_to_human":
            return escalate_to_human(
                appointment_id,
                str(args.get("severity") or "urgent"),
                str(args.get("reason_en") or "Clinical review required"),
                str(args.get("patient_quote") or ""),
                session_appointment_id,
            )
        raise ToolError(f"Unknown tool: {name}")
    except ToolError as exc:
        return {"ok": False, "error": str(exc)}


def current_appointment_public(appointment_id: str) -> dict[str, Any] | None:
    return public_appointment(fetch_one("SELECT * FROM appointments WHERE id = ?", (appointment_id,)))
