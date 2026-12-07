import { useEffect, useState } from "react";

export function useRestorableTab(menuOpen: boolean): boolean {
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    let active = true;
    const refresh = async () => {
      try {
        const windowId = (await browser.windows.getCurrent()).id;
        const recent: Array<{ tab?: { windowId?: number; sessionId?: string } }> =
          await browser.sessions.getRecentlyClosed({ maxResults: 25 });
        if (active) setAvailable(recent.some(item => item.tab?.windowId === windowId && !!item.tab?.sessionId));
      } catch {
        if (active) setAvailable(false);
      }
    };
    void refresh();
    browser.sessions.onChanged.addListener(refresh);
    return () => { active = false; browser.sessions.onChanged.removeListener(refresh); };
  }, [menuOpen]);

  return available;
}
