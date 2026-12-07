import type { BrowserTab, Space } from "../types";

export type SearchResult = { tab: BrowserTab; space?: Space; spaceIndex?: number };

export function searchTabsAcrossSpaces(tabs: BrowserTab[], spaces: Space[], query: string): SearchResult[] {
  const normalized = query.trim().toLocaleLowerCase();
  if (!normalized) return [];
  const byId = new Map(tabs.map(tab => [tab.id, tab]));
  const results: SearchResult[] = tabs.filter(tab => tab.pinned).map(tab => ({ tab }));
  const seen = new Set(results.map(result => result.tab.id));
  spaces.forEach((space, spaceIndex) => space.tabs.forEach(item => {
    const tab = byId.get(item.id);
    if (tab && !seen.has(tab.id)) {
      results.push({ tab, space, spaceIndex });
      seen.add(tab.id);
    }
  }));
  return results.filter(({ tab }) => `${tab.title} ${tab.url}`.toLocaleLowerCase().includes(normalized));
}
