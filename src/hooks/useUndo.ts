import { useCallback, useEffect, useRef, useState } from "react";

type UndoNotice = { id: number; label: string };

export function useUndo() {
  const [notice, setNotice] = useState<UndoNotice | null>(null);
  const actionRef = useRef<{ id: number; action: () => Promise<void> } | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idRef = useRef(0);

  const clear = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    actionRef.current = null;
    setNotice(null);
  }, []);

  const offer = useCallback((label: string, action: () => Promise<void>) => {
    clear();
    const id = ++idRef.current;
    actionRef.current = { id, action };
    setNotice({ id, label });
    timerRef.current = setTimeout(clear, 5000);
  }, [clear]);

  const undo = useCallback(async () => {
    const current = actionRef.current;
    if (!current) return;
    clear();
    await current.action();
  }, [clear]);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  return { notice, offer, undo, clear };
}
