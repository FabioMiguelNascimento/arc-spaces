import { useEffect, useRef, useState } from "react";
import type { BrowserTab } from "../types";
import { MOTION_MS } from "../lib/motion";

type AnimatedTab = { tab: BrowserTab; exiting: boolean };

export function useAnimatedTabs(tabs: BrowserTab[]): AnimatedTab[] {
  const [rendered, setRendered] = useState<AnimatedTab[]>(() => tabs.map(tab => ({ tab, exiting: false })));
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setRendered(previous => {
      const next: AnimatedTab[] = tabs.map(tab => ({ tab, exiting: false }));
      if (reduceMotion) return next;

      const incoming = new Set(tabs.map(tab => tab.id));
      previous.forEach((item, index) => {
        if (incoming.has(item.tab.id)) return;
        const following = previous.slice(index + 1).find(candidate => next.some(entry => entry.tab.id === candidate.tab.id));
        const insertAt = following ? next.findIndex(entry => entry.tab.id === following.tab.id) : next.length;
        next.splice(insertAt, 0, { tab: item.tab, exiting: true });
      });
      return next;
    });
  }, [tabs]);

  useEffect(() => {
    const exiting = new Set(rendered.filter(item => item.exiting).map(item => item.tab.id));
    for (const [id, timer] of timers.current) {
      if (exiting.has(id)) continue;
      clearTimeout(timer);
      timers.current.delete(id);
    }
    for (const id of exiting) {
      if (timers.current.has(id)) continue;
      const timer = setTimeout(() => {
        setRendered(previous => previous.filter(item => item.tab.id !== id || !item.exiting));
        timers.current.delete(id);
      }, MOTION_MS);
      timers.current.set(id, timer);
    }
  }, [rendered]);

  useEffect(() => () => {
    for (const timer of timers.current.values()) clearTimeout(timer);
    timers.current.clear();
  }, []);

  return rendered;
}
