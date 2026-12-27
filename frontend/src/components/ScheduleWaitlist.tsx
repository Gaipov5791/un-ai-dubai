import type { Appointment, ClinicSlot, WaitlistEntry } from "../types";

type Props = {
  appointments: Appointment[];
  waitlist: WaitlistEntry[];
  slots: ClinicSlot[];
};

export function ScheduleWaitlist({ appointments, waitlist, slots }: Props) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h3 className="font-semibold text-slate-900">Simulated Clinic Schedule</h3>
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-3">ID</th>
                <th className="py-2 pr-3">Patient</th>
                <th className="py-2 pr-3">Dept</th>
                <th className="py-2 pr-3">Slot</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((item) => (
                <tr key={item.id} className="border-t border-slate-100">
                  <td className="py-2 pr-3">{item.id}</td>
                  <td className="py-2 pr-3">{item.patient_name}</td>
                  <td className="py-2 pr-3">{item.department}</td>
                  <td className="py-2 pr-3">{item.slot_time}</td>
                  <td className="py-2">{item.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Open slots: {slots.filter((slot) => slot.status === "available").length} · Held:{" "}
          {slots.filter((slot) => slot.status === "held").length}
        </p>
      </section>
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h3 className="font-semibold text-slate-900">Waitlist</h3>
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-3">Patient</th>
                <th className="py-2 pr-3">Dept</th>
                <th className="py-2 pr-3">Priority</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {waitlist.map((item) => (
                <tr key={item.id} className="border-t border-slate-100">
                  <td className="py-2 pr-3">{item.patient_name}</td>
                  <td className="py-2 pr-3">{item.department}</td>
                  <td className="py-2 pr-3">{item.priority_score}</td>
                  <td className="py-2">{item.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
