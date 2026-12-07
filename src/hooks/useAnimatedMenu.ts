import { useEffect, useRef, useState } from "react";

const EXIT_DURATION_MS = 170;

export function useAnimatedMenu<T>() {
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
    }, EXIT_DURATION_MS);
  }

  useEffect(() => () => { if (exitTimer.current) clearTimeout(exitTimer.current); }, []);
  return { value, closing, show, hide };
}
