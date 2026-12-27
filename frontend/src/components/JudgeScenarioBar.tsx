import { RotateCcw } from "lucide-react";
import type { Scenario } from "../types";

type Props = {
  scenarios: Scenario[];
  busy: boolean;
  onRun: (scenario: Scenario) => void;
  onReset: () => void;
};

export function JudgeScenarioBar({ scenarios, busy, onRun, onReset }: Props) {
  return (
    <div className="flex flex-wrap items-start gap-3">
      {scenarios.map((scenario) => (
        <div key={scenario.id} className="max-w-[16rem]">
          <button
            type="button"
            disabled={busy}
            onClick={() => onRun(scenario)}
            className="w-full rounded-lg border border-teal-200 bg-white px-3 py-2 text-left text-sm font-medium text-slate-800 shadow-sm hover:border-teal-500 disabled:opacity-50"
          >
            {scenario.title}
          </button>
          <p className="mt-1 text-xs text-slate-500">{scenario.expect}</p>
        </div>
      ))}
      <button
        type="button"
        disabled={busy}
        onClick={onReset}
        className="ml-auto inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
      >
        <RotateCcw size={16} />
        Reset Demo Data
      </button>
    </div>
  );
}
