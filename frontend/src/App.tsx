import { useEffect, useMemo, useState } from "react";
import { Activity, ClipboardList, ShieldCheck } from "lucide-react";
import { api } from "./api";
import { EvalAgentCardTab } from "./components/EvalAgentCardTab";
import { ExecutionTracePane } from "./components/ExecutionTracePane";
import { HumanOversight } from "./components/HumanOversight";
import { JudgeScenarioBar } from "./components/JudgeScenarioBar";
import { PatientChatPane } from "./components/PatientChatPane";
import { PreVisitBriefCard } from "./components/PreVisitBriefCard";
import { ScheduleWaitlist } from "./components/ScheduleWaitlist";
import { speak, speechSupported, startListening, unlockAudio, type VoicePlaybackStatus } from "./speech";
import type {
  AgentCard,
  Appointment,
  ChatMessage,
  EvalResults,
  Language,
  RunTrace,
  Scenario,
  Snapshot,
  TabId,
} from "./types";

const TABS: Array<{ id: TabId; label: string; icon: typeof Activity }> = [
  { id: "workspace", label: "Live Agent Workspace", icon: Activity },
  { id: "oversight", label: "Clinic Schedule & Human Oversight", icon: ShieldCheck },
  { id: "eval", label: "Test Results & Agent Card", icon: ClipboardList },
];

export default function App() {
  const [tab, setTab] = useState<TabId>("workspace");
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [appointmentId, setAppointmentId] = useState("APT-1001");
  const [language, setLanguage] = useState<Language>("ar");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [trace, setTrace] = useState<RunTrace | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<VoicePlaybackStatus>("idle");
  const [voiceReplyLanguage, setVoiceReplyLanguage] = useState<Language>("ar");
  const [listening, setListening] = useState(false);
  const [evalResults, setEvalResults] = useState<EvalResults | null>(null);
  const [agentCard, setAgentCard] = useState<AgentCard | null>(null);
  const speechAvailable = useMemo(() => speechSupported(), []);

  function playReply(text: string, replyLanguage: Language, onError?: (message: string) => void) {
    setVoiceReplyLanguage(replyLanguage);
    speak(text, replyLanguage, onError, setVoiceStatus);
  }

  const appointment: Appointment | null =
    snapshot?.appointments.find((item) => item.id === appointmentId) ??
    trace?.appointment ??
    null;

  async function refreshSnapshot() {
    const next = await api.snapshot();
    setSnapshot(next);
  }

  useEffect(() => {
    void (async () => {
      try {
        const [scenarioPayload, snap, results, card] = await Promise.all([
          api.scenarios(),
          api.snapshot(),
          api.evalResults(),
          api.agentCard(),
        ]);
        setScenarios(scenarioPayload.scenarios);
        setSnapshot(snap);
        setEvalResults(results);
        setAgentCard(card);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load demo");
      }
    })();
  }, []);

  async function sendMessage(text: string, nextAppointmentId = appointmentId, nextLanguage = language) {
    const message = text.trim();
    if (!message) return;
    setBusy(true);
    setError(null);
    setMessages((current) => [...current, { role: "user", content: message, language: nextLanguage }]);
    setInput("");
    try {
      const response = await api.chat(nextAppointmentId, message, nextLanguage);
      setMessages((current) => [
        ...current,
        { role: "assistant", content: response.reply, language: response.language },
      ]);
      setTrace(response.trace);
      if (voiceEnabled) {
        playReply(response.reply, response.language, (message) => setError(message));
      }
      await refreshSnapshot();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Agent request failed");
    } finally {
      setBusy(false);
    }
  }

  async function runScenario(scenario: Scenario) {
    unlockAudio();
    setBusy(true);
    setError(null);
    try {
      await api.reset();
      setMessages([]);
      setTrace(null);
      setInput("");
      await refreshSnapshot();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reset failed");
      setBusy(false);
      return;
    }
    setAppointmentId(scenario.appointment_id);
    setLanguage(scenario.language);
    setTab("workspace");
    await sendMessage(scenario.message, scenario.appointment_id, scenario.language);
  }

  async function resetDemo() {
    setBusy(true);
    setError(null);
    try {
      await api.reset();
      setMessages([]);
      setTrace(null);
      setInput("");
      setAppointmentId("APT-1001");
      setLanguage("ar");
      await refreshSnapshot();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reset failed");
    } finally {
      setBusy(false);
    }
  }

  async function resolveOversight(action: "approve" | "reject" | "takeover", id: string) {
    setBusy(true);
    setError(null);
    try {
      if (action === "approve") await api.approve(id);
      if (action === "reject") await api.reject(id);
      if (action === "takeover") await api.takeover(id);
      await refreshSnapshot();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Oversight action failed");
    } finally {
      setBusy(false);
    }
  }

  function onMic() {
    unlockAudio();
    if (!voiceEnabled || listening) return;
    setListening(true);
    startListening(
      language,
      (text) => {
        setInput(text);
        void sendMessage(text);
      },
      () => setListening(false),
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="bg-amber-400 px-4 py-2 text-center text-sm font-semibold text-slate-950">
        Demo Environment — Simulated Dubai Clinic EMR (Sample Data)
      </div>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">UN-AI</h1>
            <p className="mt-1 text-lg text-slate-800">
              Multilingual AI agent for outpatient clinics in Dubai
            </p>
            <p className="mt-2 max-w-4xl text-sm text-slate-600">
              UN-AI confirms, reschedules and cancels appointments in English, Arabic and Russian,
              recovers cancelled slots from the waitlist with staff approval, and prepares an English
              pre-visit brief for the doctor.
            </p>
            <p className="mt-2 text-xs text-slate-500">Al Noor Medical Center, Dubai Healthcare City</p>
          </div>
          <details open className="rounded-xl border border-teal-100 bg-teal-50/60 px-4 py-3">
            <summary className="cursor-pointer text-sm font-semibold text-teal-900">
              How to test this demo
            </summary>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-700">
              <li>Click any scenario below to send a sample patient message.</li>
              <li>Watch the agent's reply on the left and its decisions and tool calls on the right.</li>
              <li>
                Open "Clinic Schedule & Human Oversight" to approve a waitlist offer or take over an
                escalation.
              </li>
            </ol>
            <p className="mt-2 text-sm text-slate-600">
              You can also type or speak your own message as the patient. Choose the patient language
              first.
            </p>
          </details>
          <JudgeScenarioBar
            scenarios={scenarios}
            busy={busy}
            onRun={(scenario) => void runScenario(scenario)}
            onReset={() => void resetDemo()}
          />
          <nav className="flex flex-wrap gap-2">
            {TABS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm ${
                    tab === item.id ? "bg-teal-700 text-white" : "bg-slate-100 text-slate-700"
                  }`}
                >
                  <Icon size={16} />
                  {item.label}
                </button>
              );
            })}
          </nav>
          {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>}
        </div>
      </header>

      <main className="mx-auto min-w-0 max-w-7xl px-4 py-5">
        {tab === "workspace" && (
          <div className="grid gap-4 lg:grid-cols-2">
            <PatientChatPane
              appointment={appointment}
              language={language}
              messages={messages}
              input={input}
              busy={busy}
              listening={listening}
              voiceEnabled={voiceEnabled}
              voiceStatus={voiceStatus}
              voiceReplyLanguage={voiceReplyLanguage}
              speechAvailable={speechAvailable}
              onLanguage={setLanguage}
              onInput={setInput}
              onSend={() => {
                unlockAudio();
                void sendMessage(input);
              }}
              onToggleVoice={() => {
                unlockAudio();
                setVoiceEnabled((value) => !value);
              }}
              onMic={onMic}
              onSpeak={(text, lang) => playReply(text, lang)}
            />
            <div className="space-y-4">
              <ExecutionTracePane trace={trace} busy={busy} />
              <PreVisitBriefCard
                brief={trace?.pre_visit_brief ?? appointment?.pre_visit_brief ?? null}
                alert={trace?.oversight_item ?? null}
                onOpenOversight={() => setTab("oversight")}
              />
            </div>
          </div>
        )}

        {tab === "oversight" && snapshot && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ["Appointments Confirmed", String(snapshot.kpis.appointments_confirmed)],
                ["Revenue Recovered (AED)", String(snapshot.kpis.revenue_recovered_aed)],
                ["Pending Human Approvals", String(snapshot.kpis.pending_human_approvals)],
                ["Avg Cost per Task ($)", snapshot.kpis.avg_cost_per_task_usd.toFixed(6)],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
                  <p className="mt-1 text-2xl font-semibold">{value}</p>
                </div>
              ))}
            </div>
            <HumanOversight
              items={snapshot.oversight_queue}
              busy={busy}
              onApprove={(id) => void resolveOversight("approve", id)}
              onReject={(id) => void resolveOversight("reject", id)}
              onTakeOver={(id) => void resolveOversight("takeover", id)}
            />
            <ScheduleWaitlist
              appointments={snapshot.appointments}
              waitlist={snapshot.waitlist}
              slots={snapshot.slots}
            />
          </div>
        )}

        {tab === "eval" && <EvalAgentCardTab results={evalResults} card={agentCard} />}
      </main>
    </div>
  );
}
