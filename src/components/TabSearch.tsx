import { useState } from "react";
import { SquaresFourIcon } from "@phosphor-icons/react";
import type { BrowserTab, ContainerIdentity, Space } from "../types";
import { defaultSpaceIcon, SpaceGlyph } from "../lib/spaceIcons";
import { t } from "../lib/i18n";
import { searchTabsAcrossSpaces } from "../lib/tabSearch";
import { FavIcon } from "./TabVisuals";
import { Tooltip } from "./Tooltip";

export function TabSearch({ tabs, spaces, containers, navigationErrors, onSelect, onClose }: {
  tabs: BrowserTab[]; spaces: Space[]; containers: ContainerIdentity[];
  navigationErrors: Record<number, string>;
  onSelect: (tabId: number, spaceId?: string) => void; onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLocaleLowerCase();
  const matches = searchTabsAcrossSpaces(tabs, spaces, query);

  return <div className="tab-search-panel" onKeyDown={event => { if (event.key === "Escape") { event.stopPropagation(); onClose(); } }}>
    <input autoFocus className="tab-search-input" type="search" value={query}
      placeholder={t("searchPlaceholder")} aria-label={t("searchTabs")}
      onChange={event => setQuery(event.target.value)} />
    {!normalized ? <p className="search-empty">{t("searchHint")}</p>
      : !matches.length ? <p className="search-empty">{t("noSearchResults")}</p>
      : <div className="search-results">{matches.map(({ tab, space, spaceIndex }) =>
        <Tooltip key={tab.id} label={`${tab.title} — ${space?.title || t("allSpaces")}`} fill><button type="button" className="search-result"
          onClick={() => { onClose(); onSelect(tab.id, space?.id); }}>
          <FavIcon tab={tab} navigationErrors={navigationErrors}
            container={containers.find(item => item.cookieStoreId === tab.cookieStoreId)} />
          <span className="search-result-body">
            <span className="search-result-title">{tab.title || t("newTab")}</span>
            <span className="search-result-meta">
              <span className="search-result-url">{tab.url}</span>
              <span className="search-result-space">
                {space ? <SpaceGlyph icon={space.icon || defaultSpaceIcon(spaceIndex || 0)} size={13}
                  className={`space-glyph ${space.color}`} /> : <SquaresFourIcon size={13} weight="bold" aria-hidden="true" />}
                <span>{space?.title || t("allSpaces")}</span>
              </span>
            </span>
          </span>
        </button></Tooltip>)}</div>}
  </div>;
}
