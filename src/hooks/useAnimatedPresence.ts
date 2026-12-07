import { useEffect, useRef, useState } from "react";
import { MOTION_MS } from "../lib/motion";

export function useAnimatedPresence<T>() {
  const [value, setValue] = useState<T | null>(null);
  const [closing, setClosing] = useState(false);
  const exitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function show(next: T) {
    if (exitTimer.current) clearTimeout(exitTimer.current);
    exitTimer.current = null;
    setClosing(false);
    setValue(next);
  }

  function hide() {
    if (exitTimer.current || !value) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(null);
      setClosing(false);
      return;
    }
    setClosing(true);
    exitTimer.current = setTimeout(() => {
      setValue(null);
      setClosing(false);
      exitTimer.current = null;
    }, MOTION_MS);
  }

  useEffect(() => () => { if (exitTimer.current) clearTimeout(exitTimer.current); }, []);
  return { value, closing, show, hide };
}
