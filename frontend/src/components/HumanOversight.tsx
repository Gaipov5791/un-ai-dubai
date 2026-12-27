import type { OversightItem } from "../types";

type Props = {
  items: OversightItem[];
  busy: boolean;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  onTakeOver: (id: string) => void;
};

export function HumanOversight({ items, busy, onApprove, onReject, onTakeOver }: Props) {
  const pending = items.filter((item) => item.status === "pending");
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="font-semibold text-slate-900">Human Oversight Queue</h3>
      {pending.length === 0 && (
        <p className="mt-2 text-sm text-slate-500">No pending approvals or escalations.</p>
      )}
      <div className="mt-3 space-y-3">
        {pending.map((item) => (
          <article
            key={item.id}
            className={`rounded-xl border p-3 ${
              item.severity === "urgent" ? "border-rose-200 bg-rose-50" : "border-slate-200 bg-slate-50"
            }`}
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {item.item_type.replaceAll("_", " ")} · {item.severity}
            </p>
            <p className="mt-1 text-sm text-slate-800">{item.summary_en}</p>
            <p className="mt-1 text-xs text-slate-600">{item.recommended_action}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {item.item_type === "waitlist_approval" && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onApprove(item.id)}
                    className="rounded-lg bg-teal-700 px-3 py-1.5 text-sm text-white disabled:opacity-50"
                  >
                    Approve Waitlist Offer
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onReject(item.id)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-50"
                  >
                    Reject
                  </button>
                </>
              )}
              {item.item_type !== "waitlist_approval" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onTakeOver(item.id)}
                  className="rounded-lg bg-rose-700 px-3 py-1.5 text-sm text-white disabled:opacity-50"
                >
                  Take Over Escalation
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
