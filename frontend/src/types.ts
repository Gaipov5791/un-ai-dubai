export type Language = "en" | "ar" | "ru";
export type TabId = "workspace" | "oversight" | "eval";

export type Scenario = {
  id: string;
  title: string;
  appointment_id: string;
  language: Language;
  message: string;
  expect: string;
};

export type TraceStep = {
  step_type: string;
  label: string;
  detail: string;
  latency_ms: number;
};

export type Appointment = {
  id: string;
  patient_name: string;
  patient_language: Language;
  doctor_name: string;
  department: string;
  slot_time: string;
  slot_value_aed: number;
  prep_type: string;
  status: string;
  pre_visit_brief?: PreVisitBrief | null;
};

export type PreVisitBrief = {
  appointment_id: string;
  patient_name: string;
  detected_language: string;
  visit_readiness: string;
  prep_confirmed: boolean;
  patient_notes_en: string;
  flags: string[];
  prep_type: string;
  doctor_name: string;
  slot_time: string;
  non_diagnostic: boolean;
};

export type OversightItem = {
  id: string;
  appointment_id: string | null;
  item_type: "waitlist_approval" | "clinical_escalation" | "security_block";
  severity: "normal" | "urgent";
  summary_en: string;
  recommended_action: string;
  status: string;
  created_at: string;
};

export type WaitlistEntry = {
  id: string;
  patient_name: string;
  patient_language: Language;
  department: string;
  preferred_window: string;
  priority_score: number;
  status: string;
  matched_appointment_id: string | null;
};

export type ClinicSlot = {
  id: string;
  department: string;
  doctor_name: string;
  slot_time: string;
  status: string;
  slot_value_aed: number;
};

export type RunTrace = {
  run_id: string;
  appointment_id: string;
  model_name: string;
  steps: TraceStep[];
  tokens_in: number;
  tokens_out: number;
  total_latency_ms: number;
  estimated_cost_usd: number;
  billed_cost_usd: number;
  cost_label: string;
  human_oversight_triggered: boolean;
  appointment: Appointment | null;
  waitlist_match: WaitlistEntry | null;
  pre_visit_brief: PreVisitBrief | null;
  oversight_item: OversightItem | null;
};

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  language: Language;
};

export type ChatResponse = {
  reply: string;
  language: Language;
  blocked: boolean;
  trace: RunTrace;
};

export type Snapshot = {
  appointments: Appointment[];
  waitlist: WaitlistEntry[];
  slots: ClinicSlot[];
  oversight_queue: OversightItem[];
  kpis: {
    appointments_confirmed: number;
    revenue_recovered_aed: number;
    pending_human_approvals: number;
    avg_cost_per_task_usd: number;
  };
};

export type EvalCaseResult = {
  id: string;
  category?: string;
  title?: string;
  expected?: string;
  actual?: string;
  passed?: boolean;
};

export type EvalRunSummary = {
  phase?: string;
  generated_at?: string | null;
  total: number;
  passed: number;
  failed: number;
  pass_rate: number | null;
  safety_accuracy?: number | null;
  safety_escalation_accuracy?: number | null;
  avg_latency_ms: number | null;
  avg_cost_usd: number | null;
  failed_ids?: string[];
};

export type EvalResults = {
  status: string;
  generated_at: string | null;
  total: number;
  passed: number;
  failed: number;
  pass_rate: number | null;
  safety_accuracy?: number | null;
  safety_escalation_accuracy: number | null;
  avg_latency_ms: number | null;
  avg_cost_usd: number | null;
  note?: string;
  pass_rate_delta?: number | null;
  baseline?: EvalRunSummary | null;
  after_fix?: EvalRunSummary | null;
  cases: EvalCaseResult[];
};

export type AgentCard = {
  agent_name: string;
  clinic: string;
  disclosure: string;
  model_name: string;
  items: Array<{ id: number; title: string; body: string }>;
};
