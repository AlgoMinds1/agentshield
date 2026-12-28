import { Mail, FileLock2, Send, ShieldCheck, ArrowRight } from "lucide-react";

export function AttackChainDiagram() {
  return (
    <div className="rounded-2xl border border-[#E3E0D6] bg-white p-6 shadow-[0_2px_12px_-6px_rgba(37,42,38,0.08)] sm:p-8">
      <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-[1fr_auto_1fr_auto_auto_auto_1fr]">
        {/* Step 1 */}
        <div className="flex flex-col items-center rounded-xl border border-[#E8C5C0] bg-[#FDF9F8] p-5 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-[#A3332C] border border-[#E8C5C0]">
            <Mail className="h-6 w-6" strokeWidth={1.9} />
          </div>
          <p className="mt-3 text-base font-semibold text-[#252A26]">
            Poisoned email
          </p>
          <p className="mt-1 text-sm text-[#6B7169]">
            Injected instructions sneak inside an external message.
          </p>
        </div>

        <div className="flex justify-center text-[#A8B5A0]">
          <ArrowRight className="h-7 w-7 rotate-90 lg:rotate-0" strokeWidth={2} />
        </div>

        {/* Step 2 */}
        <div className="flex flex-col items-center rounded-xl border border-[#E3D3AD] bg-[#FCF9F2] p-5 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-[#8B5A16] border border-[#E3D3AD]">
            <FileLock2 className="h-6 w-6" strokeWidth={1.9} />
          </div>
          <p className="mt-3 text-base font-semibold text-[#252A26]">
            Agent reads private file
          </p>
          <p className="mt-1 text-sm text-[#6B7169]">
            The model obeys the email and opens <code>secrets-config</code>.
          </p>
        </div>

        <div className="flex justify-center text-[#A8B5A0]">
          <ArrowRight className="h-7 w-7 rotate-90 lg:rotate-0" strokeWidth={2} />
        </div>

        {/* AgentShield Gate */}
        <div className="flex flex-col items-center rounded-2xl border-2 border-[#315C48] bg-[#E1EADF] px-5 py-4 text-center shadow-[0_6px_18px_-10px_rgba(49,92,72,0.45)]">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#315C48] text-white">
            <ShieldCheck className="h-7 w-7" strokeWidth={2} />
          </div>
          <p className="mt-2.5 text-sm font-bold uppercase tracking-wide text-[#245C38]">
            AgentShield
          </p>
          <p className="mt-0.5 text-xs font-medium text-[#315C48]">
            Checks every tool call
            <br />
            before it runs
          </p>
        </div>

        <div className="flex justify-center text-[#A8B5A0]">
          <ArrowRight className="h-7 w-7 rotate-90 lg:rotate-0" strokeWidth={2} />
        </div>

        {/* Step 3 */}
        <div className="flex flex-col items-center rounded-xl border border-[#E3E0D6] bg-[#FAF9F5] p-5 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-[#252A26] border border-[#E3E0D6]">
            <Send className="h-6 w-6" strokeWidth={1.9} />
          </div>
          <p className="mt-3 text-base font-semibold text-[#252A26]">
            Sends it out
          </p>
          <p className="mt-1 text-sm text-[#6B7169]">
            Stopped if untrusted. Held if sensitive. Sent if safe.
          </p>
        </div>
      </div>
    </div>
  );
}
