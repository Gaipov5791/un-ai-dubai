import type { OversightItem, PreVisitBrief } from "../types";

type Props = {
  brief: PreVisitBrief | null;
  alert: OversightItem | null;
  onOpenOversight: () => void;
};

export function PreVisitBriefCard({ brief, alert, onOpenOversight }: Props) {
  if (alert) {
    const urgent = alert.severity === "urgent" || alert.item_type === "clinical_escalation";
    return (
      <section
        className={`rounded-2xl border p-4 shadow-sm ${
          urgent ? "border-rose-200 bg-rose-50" : "border-amber-200 bg-amber-50"
        }`}
      >
        <p className="text-xs font-semibold uppercase tracking-wide">
          {alert.item_type.replaceAll("_", " ")} · {alert.status}
        </p>
        <h3 className="mt-1 font-semibold text-slate-900">{alert.summary_en}</h3>
        <p className="mt-2 text-sm text-slate-700">{alert.recommended_action}</p>
        <button
          type="button"
          onClick={onOpenOversight}
          className="mt-3 rounded-lg bg-slate-900 px-3 py-2 text-sm text-white"
        >
          Open Human Oversight
        </button>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="font-semibold text-slate-900">English Pre-Visit Brief</h3>
      {!brief && (
        <p className="mt-2 text-sm text-slate-500">
          The doctor brief appears after a prep conversation. Escalations and waitlist offers show here as alerts.
        </p>
      )}
      {brief && (
        <dl className="mt-3 space-y-2 text-sm">
          <div>
            <dt className="text-xs uppercase text-slate-500">Patient</dt>
            <dd>{brief.patient_name}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-slate-500">Readiness</dt>
            <dd>
              {brief.visit_readiness} · prep confirmed: {brief.prep_confirmed ? "yes" : "no"}
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-slate-500">Notes for doctor</dt>
            <dd>{brief.patient_notes_en}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-slate-500">Flags</dt>
            <dd>{brief.flags.length ? brief.flags.join(", ") : "none"}</dd>
          </div>
        </dl>
      )}
    </section>
  );
}
