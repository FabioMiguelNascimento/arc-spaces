import type { BrowserTab, SpaceTab } from "../types";
import { t } from "./i18n";

export function asSpaceTab(tab: BrowserTab): SpaceTab {
  return { id: tab.id, url: tab.url || "", title: tab.title || tab.url || t("newTab"), favIconUrl: tab.favIconUrl };
}

export async function currentTabs(): Promise<BrowserTab[]> {
  return browser.tabs.query({ currentWindow: true });
}
