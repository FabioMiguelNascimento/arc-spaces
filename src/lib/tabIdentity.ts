import type { BrowserTab } from "../types";

const TAB_PIN_KEY = "spacesSidebar.pinKey";

export async function attachPinKeys(
  tabs: BrowserTab[], useSessions: boolean, cache: Map<number, Promise<string>>
): Promise<BrowserTab[]> {
  if (!useSessions) return tabs.map(tab => ({ ...tab, pinKey: String(tab.id) }));
  const keyed = await Promise.all(tabs.map(async tab => {
    let pending = cache.get(tab.id);
    if (!pending) {
      pending = (async () => {
        const stored: unknown = await browser.sessions.getTabValue(tab.id, TAB_PIN_KEY).catch(() => undefined);
        if (typeof stored === "string" && stored) return stored;
        const key = crypto.randomUUID();
        await browser.sessions.setTabValue(tab.id, TAB_PIN_KEY, key).catch(() => {});
        return key;
      })();
      cache.set(tab.id, pending);
    }
    return { tab, key: await pending };
  }));
  const seen = new Set<string>();
  return Promise.all(keyed.map(async ({ tab, key }) => {
    if (seen.has(key)) {
      key = crypto.randomUUID();
      cache.set(tab.id, Promise.resolve(key));
      await browser.sessions.setTabValue(tab.id, TAB_PIN_KEY, key).catch(() => {});
    }
    seen.add(key);
    return { ...tab, pinKey: key };
  }));
}
