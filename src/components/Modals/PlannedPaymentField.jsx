import { Wallet } from "lucide-react";
import { plannedPaymentHint } from "../../utils/planningAlerts";

/**
 * "Planned payment" on the Add/Edit card dialogs: how much Safe to Spend sets aside for each
 * statement. Empty means the full statement balance.
 */
const PlannedPaymentField = ({ id, value, onChange, hasStatement }) => (
  <div className="rounded-xl bg-zinc-950/60 border border-white/[0.06] px-3 py-2.5">
    <label
      htmlFor={id}
      className="text-[10px] font-medium text-zinc-500 uppercase tracking-wider flex items-center gap-1 mb-1"
    >
      <Wallet size={11} /> Planned Payment Per Statement
    </label>
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-1 shrink-0">
        <span className="text-xs font-medium text-zinc-500">$</span>
        <input
          type="number"
          inputMode="decimal"
          id={id}
          min="0.01"
          step="0.01"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby={`${id}-hint`}
          className="w-20 min-h-10 bg-transparent text-xs font-medium text-zinc-200 placeholder-zinc-600 focus:outline-none tabular-nums"
          placeholder="Full"
        />
      </div>
      <span id={`${id}-hint`} className="text-[11px] text-zinc-500 min-w-0">
        {plannedPaymentHint(value, hasStatement)}
      </span>
    </div>
  </div>
);

export default PlannedPaymentField;
