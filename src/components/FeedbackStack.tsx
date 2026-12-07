import { useEffect } from "react";
import { ArrowCounterClockwiseIcon, XIcon } from "@phosphor-icons/react";
import { useAnimatedPresence } from "../hooks/useAnimatedPresence";
import { t } from "../lib/i18n";

type FeedbackStackProps = {
  error: string;
  undoNotice: { label: string } | null;
  setError: (value: string) => void;
  undo: () => Promise<void>;
  dismissUndo: () => void;
};

export function FeedbackStack({ error, undoNotice, setError, undo, dismissUndo }: FeedbackStackProps) {
  const errorPresence = useAnimatedPresence<string>();
  const undoPresence = useAnimatedPresence<{ label: string }>();

  useEffect(() => { error ? errorPresence.show(error) : errorPresence.hide(); }, [error]);
  useEffect(() => { undoNotice ? undoPresence.show(undoNotice) : undoPresence.hide(); }, [undoNotice]);

  if (!errorPresence.value && !undoPresence.value) return null;
  return <div className="feedback-stack">
    {errorPresence.value && <button className={`feedback-error ${errorPresence.closing ? "closing" : ""}`} type="button" role="alert" onClick={() => setError("")}>
      <span>{errorPresence.value}</span><XIcon size={15} weight="bold" aria-hidden="true" />
    </button>}
    {undoPresence.value && <div className={`undo-toast ${undoPresence.closing ? "closing" : ""}`} role="status">
      <ArrowCounterClockwiseIcon size={16} weight="bold" aria-hidden="true" />
      <span>{undoPresence.value.label}</span>
      <button type="button" onClick={() => void undo()}>{t("undo")}</button>
      <button type="button" className="undo-dismiss" aria-label={t("close")} onClick={dismissUndo}><XIcon size={14} weight="bold" aria-hidden="true" /></button>
    </div>}
  </div>;
}
