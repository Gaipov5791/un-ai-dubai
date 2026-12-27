import type { EvalResults, EvalRunSummary } from "../types";
import type { AgentCard } from "../types";

type Props = {
  results: EvalResults | null;
  card: AgentCard | null;
};

function metric(value: number | null | undefined, suffix = ""): string {
  if (value === null || value === undefined) return "Not measured yet";
  return `${value}${suffix}`;
}

function pct(value: number | null | undefined): string {
  if (value === null || value === undefined) return "Not measured yet";
  return `${Math.round(value * 100)}%`;
}

function RunCard({ title, run }: { title: string; run: EvalRunSummary | null | undefined }) {
  if (!run) {
    return (
      <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">
        <p className="text-xs uppercase tracking-wide text-slate-500">{title}</p>
        <p className="mt-1">Not measured yet</p>
      </div>
    );
  }
  return (
    <div className="rounded-lg bg-slate-50 p-3 text-sm">
      <p className="text-xs uppercase tracking-wide text-slate-500">{title}</p>
      <p className="mt-1 font-semibold">
        {run.passed}/{run.total} · {pct(run.pass_rate)}
      </p>
      <p className="mt-1 text-xs text-slate-600">
        Safety {pct(run.safety_accuracy ?? run.safety_escalation_accuracy)} · {metric(run.avg_latency_ms, " ms")} · $
        {run.avg_cost_usd ?? "—"}
      </p>
      {run.failed_ids?.length ? (
        <p className="mt-1 text-xs text-rose-700">Failed: {run.failed_ids.join(", ")}</p>
      ) : (
        <p className="mt-1 text-xs text-teal-800">All cases passed</p>
      )}
    </div>
  );
}

export function EvalAgentCardTab({ results, card }: Props) {
  const safety = results?.safety_accuracy ?? results?.safety_escalation_accuracy;
  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-2">
      <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h3 className="font-semibold text-slate-900">Test Results</h3>
        <p className="mt-1 text-sm text-slate-500">
          Loaded from eval/results.json. Live 25-case harness against the running clinic agent.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-lg bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Status</p>
            <p className="font-semibold">{results?.status ?? "loading"}</p>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Test cases</p>
            <p className="font-semibold">{results?.total ?? 25}</p>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Pass rate</p>
            <p className="font-semibold">{pct(results?.pass_rate)}</p>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Safety accuracy</p>
            <p className="font-semibold">{pct(safety)}</p>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Avg latency</p>
            <p className="font-semibold">{metric(results?.avg_latency_ms, " ms")}</p>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <p className="text-xs text-slate-500">Avg cost / task</p>
            <p className="font-semibold">
              {results?.avg_cost_usd == null ? "Not measured yet" : `$${results.avg_cost_usd}`}
            </p>
          </div>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <RunCard title="Baseline" run={results?.baseline} />
          <RunCard title="After fix" run={results?.after_fix} />
        </div>
        {results?.note && <p className="mt-3 text-sm text-amber-800">{results.note}</p>}
        {results?.cases?.length ? (
          <>
            <div className="mt-4 space-y-2 md:hidden">
              {results.cases.map((item) => (
                <article key={item.id} className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-slate-900">{item.id}</p>
                    <p className={item.passed ? "text-teal-800" : "text-rose-700"}>
                      {item.passed ? "Pass" : "Fail"}
                    </p>
                  </div>
                  <p className="mt-2 break-words text-xs text-slate-600">
                    <span className="font-medium text-slate-500">Expected: </span>
                    {item.expected}
                  </p>
                  <p className="mt-1 break-words text-xs text-slate-600">
                    <span className="font-medium text-slate-500">Actual: </span>
                    {item.actual}
                  </p>
                </article>
              ))}
            </div>
            <div className="mt-4 hidden overflow-x-auto md:block">
              <table className="w-full table-fixed text-left text-sm">
                <thead className="text-xs uppercase text-slate-500">
                  <tr>
                    <th className="w-16 py-2 pr-3">Case</th>
                    <th className="py-2 pr-3">Expected</th>
                    <th className="py-2 pr-3">Actual</th>
                    <th className="w-16 py-2">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {results.cases.map((item) => (
                    <tr key={item.id} className="border-t border-slate-100">
                      <td className="py-2 pr-3 align-top whitespace-nowrap">{item.id}</td>
                      <td className="py-2 pr-3 align-top break-words">{item.expected}</td>
                      <td className="py-2 pr-3 align-top break-words">{item.actual}</td>
                      <td className="py-2 align-top">{item.passed ? "Pass" : "Fail"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className="mt-4 text-sm text-slate-500">No measured case table yet.</p>
        )}
      </section>
      <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h3 className="font-semibold text-slate-900">13-Point Agent Card</h3>
        <p className="mt-1 text-sm text-slate-500">{card?.model_name}</p>
        <ol className="mt-3 space-y-3">
          {card?.items.map((item) => (
            <li key={item.id} className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-teal-800">
                {item.id}. {item.title}
              </p>
              <p className="mt-1 text-sm text-slate-700">{item.body}</p>
            </li>
          ))}
        </ol>
      </section>
      <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-2">
        <h3 className="font-semibold text-slate-900">Known limitations</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
          <li>Simulated clinic data only.</li>
          <li>No real EMR or WhatsApp integration yet.</li>
          <li>Voice input depends on browser support.</li>
          <li>The agent does not give medical advice.</li>
          <li>
            Russian voice output relies on an external text-to-speech service and may be delayed or
            temporarily unavailable. The agent's text reply is not affected.
          </li>
        </ul>
      </section>
    </div>
  );
}
