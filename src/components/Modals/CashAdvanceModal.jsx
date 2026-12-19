import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { HandCoins, Trash2, X } from "lucide-react";
import dashboardService from "../../services/dashboardService";
import useEscapeClose from "../../hooks/useEscapeClose";
import { toAmountInput } from "../../utils/formatUtils";
import { getTorontoTodayStr } from "../../utils/dateUtils";
import { getClientRefForKey, saveMayHaveLanded } from "../../utils/pendingSubmission";
import { checkCashAdvance, cashAdvanceToast, defaultAdvanceName } from "../../utils/cashAdvance";
import NotesTagsField from "./NotesTagsField";

// Records a cash advance from a card into Checking, or edits one (pass `existing`, a Ledger row).
// Mount it only while open.
const CashAdvanceModal = ({ card, existing, onClose, onSaved, onDelete }) => {
  const today = getTorontoTodayStr();
  const cardName = card?.name || existing?.fromAccount || "your card";
  const [amountRaw, setAmountRaw] = useState(existing ? toAmountInput(existing.amount) : "");
  const [date, setDate] = useState(String(existing?.date || existing?.due_date || today).slice(0, 10));
  const [name, setName] = useState(existing?.name || existing?.title || "");
  const [notes, setNotes] = useState(existing?.notes || "");
  const [tags, setTags] = useState(Array.isArray(existing?.tags) ? existing.tags : []);
  const [saving, setSaving] = useState(false);
  // The same clientRef on a retry, so a save that already landed isn't added twice
  const pendingRef = useRef(null);
  // A row from a list that didn't load its notes and tags leaves them alone
  const notesLoaded = !existing || existing.tags !== undefined || existing.notes !== undefined;

  const handleClose = () => {
    if (!saving) onClose();
  };
  useEscapeClose(true, handleClose);

  const check = checkCashAdvance({ amountRaw, date, today });

  const submit = async (e) => {
    e.preventDefault();
    if (!check.canSave || saving) return;
    setSaving(true);
    const payload = {
      amount: check.amount,
      // Cleared while editing: back to the default name (the server only defaults a new one)
      ...(name.trim() || existing ? { name: name.trim() || defaultAdvanceName(cardName) } : {}),
      ...(notesLoaded ? { notes: notes.trim() || null, tags } : {}),
    };
    try {
      if (existing) {
        await dashboardService.saveTransaction({ id: existing.id, ...payload, due_date: date }, true);
      } else {
        const body = { ...payload, date };
        const { pending, clientRef } = getClientRefForKey(pendingRef.current, JSON.stringify(body), () =>
          crypto.randomUUID()
        );
        pendingRef.current = pending;
        const saved = await dashboardService.addCashAdvance(card.id, { ...body, clientRef });
        toast.success(cashAdvanceToast(saved, cardName, check.amount));
      }
      onSaved?.();
      onClose();
    } catch (err) {
      // The request helper already showed the error; keep the form open to retry
      if (!saveMayHaveLanded(err)) pendingRef.current = null;
      setSaving(false);
    }
  };

  const inputClass =
    "w-full min-w-0 min-h-11 bg-zinc-950 border border-white/10 rounded-xl px-3 text-base text-zinc-100 focus:outline-none focus:border-white/25";

  return (
    <div
      className="fixed inset-0 bg-black/80 backdrop-blur-sm flex justify-center items-end sm:items-center p-3 sm:p-4 z-50"
      onClick={handleClose}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="advance-dialog-title"
        onSubmit={submit}
        className="bg-zinc-900 border border-white/[0.09] p-4 sm:p-5 rounded-2xl w-full max-w-md shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-300 flex-shrink-0">
              <HandCoins size={16} />
            </div>
            <div className="min-w-0">
              <h2 id="advance-dialog-title" className="text-sm font-semibold text-zinc-100">
                {existing ? "Edit cash advance" : "Cash advance"}
              </h2>
              <p className="text-xs text-zinc-400 truncate" title={cardName}>
                {cardName} to Checking
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="btn-ghost-icon w-10 h-10 flex items-center justify-center flex-shrink-0 -mr-2 -mt-2"
            aria-label="Close"
          >
            <X size={15} />
          </button>
        </div>

        <p className="text-xs text-zinc-400 mb-4">
          Raises Checking and what you owe on the card. It doesn&apos;t count as income or spending. Add any fee or
          interest as a separate expense on the card.
        </p>

        <div className="space-y-3">
          <div>
            <label htmlFor="advance-amount" className="block text-xs text-zinc-300 mb-1.5">
              Amount
            </label>
            <div className="flex items-center gap-2 bg-zinc-950 border border-white/10 rounded-xl px-3 min-h-11 focus-within:border-white/25">
              <span className="text-sm text-zinc-500">$</span>
              <input
                id="advance-amount"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={amountRaw}
                onChange={(e) => setAmountRaw(e.target.value)}
                className="w-full min-w-0 bg-transparent text-base text-zinc-100 tabular-nums focus:outline-none py-2"
                placeholder="0.00"
                autoFocus
                disabled={saving}
              />
            </div>
          </div>
          <div>
            <label htmlFor="advance-date" className="block text-xs text-zinc-300 mb-1.5">
              Date
            </label>
            <input
              id="advance-date"
              type="date"
              max={today}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={inputClass}
              disabled={saving}
            />
          </div>
          <div>
            <label htmlFor="advance-name" className="block text-xs text-zinc-300 mb-1.5">
              Name <span className="text-zinc-500">(optional)</span>
            </label>
            <input
              id="advance-name"
              type="text"
              maxLength={255}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
              placeholder={defaultAdvanceName(cardName)}
              disabled={saving}
            />
          </div>
          {notesLoaded && (
            <NotesTagsField notes={notes} onNotesChange={setNotes} tags={tags} onTagsChange={setTags} />
          )}
        </div>

        {check.error && (
          <p className="text-xs text-rose-300 mt-3" role="alert">
            {check.error}
          </p>
        )}

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 mt-5">
          {existing && onDelete && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onDelete(existing);
              }}
              disabled={saving}
              className="btn-secondary min-h-10 w-full sm:w-auto sm:mr-auto !text-rose-400 disabled:opacity-50"
            >
              <Trash2 size={13} />
              <span>Delete</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleClose}
            disabled={saving}
            className="btn-secondary min-h-10 w-full sm:w-auto disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!check.canSave || saving}
            className="btn-primary min-h-10 w-full sm:w-auto disabled:opacity-50"
          >
            {saving ? "Saving…" : existing ? "Save changes" : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CashAdvanceModal;
