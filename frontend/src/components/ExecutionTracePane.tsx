import type { RunTrace } from "../types";

type Props = {
  trace: RunTrace | null;
  busy: boolean;
};

export function ExecutionTracePane({ trace, busy }: Props) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-semibold text-slate-900">Live Agent Execution Trace</h3>
        {trace && (
          <span className="text-xs text-slate-500">{trace.model_name}</span>
        )}
      </div>
      {busy && (
        <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900" role="status">
          Agent is working…
        </p>
      )}
      {!trace && !busy && <p className="text-sm text-slate-500">Trace appears after the first agent run.</p>}
      {trace && (
        <>
          <ol className="space-y-2">
            {trace.steps.map((step, index) => (
              <li key={`${step.step_type}-${index}`} className="rounded-lg bg-slate-50 px-3 py-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-teal-800">
                  {step.step_type} · {step.label}
                </p>
                <p className="mt-1 break-words text-xs text-slate-600">{step.detail}</p>
              </li>
            ))}
          </ol>
          <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-lg bg-slate-50 p-2">
              <p className="text-xs text-slate-500">Tokens in / out</p>
              <p className="font-semibold">
                {trace.tokens_in} / {trace.tokens_out}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-2">
              <p className="text-xs text-slate-500">Latency</p>
              <p className="font-semibold">{trace.total_latency_ms} ms</p>
            </div>
            <div className="col-span-2 rounded-lg bg-teal-50 p-2">
              <p className="text-xs text-teal-800">Cost per Task</p>
              <p className="font-semibold text-teal-950">${trace.estimated_cost_usd.toFixed(6)}</p>
              <p className="text-xs text-teal-800">{trace.cost_label}. Free-tier billed cost $0.</p>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
