from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field

Language = Literal["en", "ar", "ru"]
AppointmentStatus = Literal[
    "scheduled", "confirmed", "rescheduled", "cancelled", "recovered", "escalated"
]


class AgentChatRequest(BaseModel):
    appointment_id: str = Field(..., examples=["APT-1001"])
    message: str = Field(..., min_length=1, max_length=2000)
    language: Language | None = None


class TtsRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=4000)
    language: Language


class TraceStep(BaseModel):
    step_type: str
    label: str
    detail: str
    latency_ms: int = 0


class RunTrace(BaseModel):
    run_id: str
    appointment_id: str
    model_name: str
    steps: list[TraceStep]
    tokens_in: int
    tokens_out: int
    total_latency_ms: int
    estimated_cost_usd: float
    billed_cost_usd: float = 0.0
    cost_label: str = "Measured token usage × published API rate"
    human_oversight_triggered: bool
    appointment: dict[str, Any] | None = None
    waitlist_match: dict[str, Any] | None = None
    pre_visit_brief: dict[str, Any] | None = None
    oversight_item: dict[str, Any] | None = None


class AgentChatResponse(BaseModel):
    reply: str
    language: Language
    blocked: bool = False
    trace: RunTrace


class OversightActionResponse(BaseModel):
    ok: bool
    item: dict[str, Any]
    appointment: dict[str, Any] | None = None
    waitlist: dict[str, Any] | None = None
    revenue_recovered_aed: int = 0
