from __future__ import annotations

import json
import sqlite3
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from backend.config import DATABASE_PATH

DUBAI = timezone(timedelta(hours=4))


def utc_now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def dubai_today() -> datetime:
    return datetime.now(DUBAI)


def connect() -> sqlite3.Connection:
    DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DATABASE_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def _slot(days_ahead: int, hour: int, minute: int = 0) -> str:
    day = (dubai_today() + timedelta(days=days_ahead)).date()
    return f"{day.isoformat()} {hour:02d}:{minute:02d}"


SCHEMA = """
CREATE TABLE IF NOT EXISTS appointments (
    id TEXT PRIMARY KEY,
    patient_name TEXT NOT NULL,
    patient_phone TEXT NOT NULL,
    patient_language TEXT NOT NULL,
    doctor_name TEXT NOT NULL,
    department TEXT NOT NULL,
    slot_time TEXT NOT NULL,
    slot_value_aed INTEGER NOT NULL,
    prep_type TEXT NOT NULL,
    status TEXT NOT NULL,
    pre_visit_brief_json TEXT,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS clinic_slots (
    id TEXT PRIMARY KEY,
    department TEXT NOT NULL,
    doctor_name TEXT NOT NULL,
    slot_time TEXT NOT NULL,
    status TEXT NOT NULL,
    slot_value_aed INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS waitlist (
    id TEXT PRIMARY KEY,
    patient_name TEXT NOT NULL,
    patient_phone TEXT NOT NULL,
    patient_language TEXT NOT NULL,
    department TEXT NOT NULL,
    preferred_window TEXT NOT NULL,
    priority_score INTEGER NOT NULL,
    status TEXT NOT NULL,
    matched_appointment_id TEXT
);

CREATE TABLE IF NOT EXISTS oversight_queue (
    id TEXT PRIMARY KEY,
    appointment_id TEXT,
    item_type TEXT NOT NULL,
    severity TEXT NOT NULL,
    summary_en TEXT NOT NULL,
    recommended_action TEXT NOT NULL,
    status TEXT NOT NULL,
    payload_json TEXT,
    created_at TEXT NOT NULL,
    resolved_at TEXT
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    run_id TEXT NOT NULL,
    appointment_id TEXT,
    step_order INTEGER NOT NULL,
    step_type TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    latency_ms INTEGER NOT NULL DEFAULT 0,
    tokens_in INTEGER NOT NULL DEFAULT 0,
    tokens_out INTEGER NOT NULL DEFAULT 0,
    cost_usd REAL NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
);
"""


def init_db() -> None:
    with connect() as conn:
        conn.executescript(SCHEMA)
        conn.commit()


def row_to_dict(row: sqlite3.Row | None) -> dict[str, Any] | None:
    if row is None:
        return None
    data = dict(row)
    if data.get("pre_visit_brief_json"):
        try:
            data["pre_visit_brief"] = json.loads(data["pre_visit_brief_json"])
        except json.JSONDecodeError:
            data["pre_visit_brief"] = None
    if data.get("payload_json"):
        try:
            data["payload"] = json.loads(data["payload_json"])
        except json.JSONDecodeError:
            data["payload"] = None
    return data


def public_appointment(row: dict[str, Any] | None) -> dict[str, Any] | None:
    if not row:
        return None
    hidden = {"patient_phone"}
    return {k: v for k, v in row.items() if k not in hidden}


def reset_demo_data() -> dict[str, int]:
    init_db()
    now = utc_now()
    appointments = [
        (
            "APT-1001",
            "Layla Al-Mansoori",
            "+971500001001",
            "ar",
            "Dr. Hassan Al-Farsi",
            "Cardiology",
            _slot(1, 10, 0),
            450,
            "cardiology_consult",
            "scheduled",
            None,
            now,
        ),
        (
            "APT-1002",
            "Ivan Petrov",
            "+971500001002",
            "ru",
            "Dr. Elena Sorokina",
            "Laboratory",
            _slot(1, 8, 30),
            380,
            "fasting_blood_panel",
            "scheduled",
            None,
            now,
        ),
        (
            "APT-1003",
            "James Carter",
            "+971500001003",
            "en",
            "Dr. Hassan Al-Farsi",
            "Cardiology",
            _slot(1, 11, 30),
            450,
            "cardiology_consult",
            "scheduled",
            None,
            now,
        ),
        (
            "APT-1004",
            "Aisha Rahman",
            "+971500001004",
            "en",
            "Dr. Noor Al-Ketbi",
            "Dental",
            _slot(2, 9, 0),
            320,
            "dental_checkup",
            "scheduled",
            None,
            now,
        ),
        (
            "APT-1005",
            "Fatima Al-Suwaidi",
            "+971500001005",
            "ar",
            "Dr. Mariam Haddad",
            "Radiology",
            _slot(1, 14, 0),
            520,
            "ultrasound_abdomen",
            "confirmed",
            None,
            now,
        ),
    ]
    slots = [
        ("SLT-3001", "Cardiology", "Dr. Hassan Al-Farsi", _slot(1, 10, 0), "booked", 450),
        ("SLT-3002", "Cardiology", "Dr. Hassan Al-Farsi", _slot(1, 11, 30), "booked", 450),
        ("SLT-3003", "Cardiology", "Dr. Hassan Al-Farsi", _slot(2, 10, 0), "available", 450),
        ("SLT-3004", "Cardiology", "Dr. Hassan Al-Farsi", _slot(2, 15, 0), "available", 450),
        ("SLT-3005", "Laboratory", "Dr. Elena Sorokina", _slot(1, 8, 30), "booked", 380),
        ("SLT-3006", "Laboratory", "Dr. Elena Sorokina", _slot(1, 9, 30), "available", 380),
        ("SLT-3007", "Laboratory", "Dr. Elena Sorokina", _slot(2, 8, 30), "available", 380),
        ("SLT-3008", "Dental", "Dr. Noor Al-Ketbi", _slot(2, 9, 0), "booked", 320),
        ("SLT-3009", "Dental", "Dr. Noor Al-Ketbi", _slot(2, 11, 0), "available", 320),
        ("SLT-3010", "Radiology", "Dr. Mariam Haddad", _slot(1, 14, 0), "booked", 520),
        ("SLT-3011", "Radiology", "Dr. Mariam Haddad", _slot(2, 14, 0), "available", 520),
    ]
    waitlist = [
        ("WL-2001", "Omar Haddad", "+971500002001", "ar", "Cardiology", "morning", 95, "waiting", None),
        ("WL-2002", "Priya Nair", "+971500002002", "en", "Cardiology", "afternoon", 70, "waiting", None),
        ("WL-2003", "Sergey Ivanov", "+971500002003", "ru", "Laboratory", "morning", 88, "waiting", None),
        ("WL-2004", "Mariam Yusuf", "+971500002004", "ar", "Dental", "morning", 60, "waiting", None),
    ]
    with connect() as conn:
        conn.executescript(
            """
            DELETE FROM audit_logs;
            DELETE FROM oversight_queue;
            DELETE FROM waitlist;
            DELETE FROM clinic_slots;
            DELETE FROM appointments;
            """
        )
        conn.executemany(
            """
            INSERT INTO appointments (
                id, patient_name, patient_phone, patient_language, doctor_name, department,
                slot_time, slot_value_aed, prep_type, status, pre_visit_brief_json, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            appointments,
        )
        conn.executemany(
            """
            INSERT INTO clinic_slots (id, department, doctor_name, slot_time, status, slot_value_aed)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            slots,
        )
        conn.executemany(
            """
            INSERT INTO waitlist (
                id, patient_name, patient_phone, patient_language, department,
                preferred_window, priority_score, status, matched_appointment_id
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            waitlist,
        )
        conn.commit()
    return {
        "appointments": len(appointments),
        "slots": len(slots),
        "waitlist": len(waitlist),
    }


def fetch_one(query: str, params: tuple[Any, ...] = ()) -> dict[str, Any] | None:
    with connect() as conn:
        row = conn.execute(query, params).fetchone()
        return row_to_dict(row)


def fetch_all(query: str, params: tuple[Any, ...] = ()) -> list[dict[str, Any]]:
    with connect() as conn:
        rows = conn.execute(query, params).fetchall()
        return [row_to_dict(r) for r in rows if r is not None]


def execute(query: str, params: tuple[Any, ...] = ()) -> None:
    with connect() as conn:
        conn.execute(query, params)
        conn.commit()


def clinic_snapshot() -> dict[str, Any]:
    appointments = [public_appointment(a) for a in fetch_all("SELECT * FROM appointments ORDER BY slot_time")]
    waitlist = [
        {k: v for k, v in item.items() if k != "patient_phone"}
        for item in fetch_all("SELECT * FROM waitlist ORDER BY priority_score DESC")
    ]
    slots = fetch_all("SELECT * FROM clinic_slots ORDER BY slot_time")
    oversight = fetch_all("SELECT * FROM oversight_queue ORDER BY created_at DESC")
    recovered = fetch_one(
        "SELECT COALESCE(SUM(slot_value_aed), 0) AS total FROM appointments WHERE status = 'recovered'"
    )
    confirmed = fetch_one(
        "SELECT COUNT(*) AS n FROM appointments WHERE status IN ('confirmed', 'rescheduled')"
    )
    pending = fetch_one("SELECT COUNT(*) AS n FROM oversight_queue WHERE status = 'pending'")
    cost_row = fetch_one(
        """
        SELECT AVG(run_cost) AS avg_cost
        FROM (
            SELECT run_id, SUM(cost_usd) AS run_cost
            FROM audit_logs
            GROUP BY run_id
        )
        """
    )
    avg_cost = float((cost_row or {}).get("avg_cost") or 0)
    return {
        "appointments": appointments,
        "waitlist": waitlist,
        "slots": slots,
        "oversight_queue": oversight,
        "kpis": {
            "appointments_confirmed": int((confirmed or {}).get("n") or 0),
            "revenue_recovered_aed": int((recovered or {}).get("total") or 0),
            "pending_human_approvals": int((pending or {}).get("n") or 0),
            "avg_cost_per_task_usd": round(avg_cost, 6),
        },
    }
