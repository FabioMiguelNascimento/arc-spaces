import type { BrowserTab, ContainerIdentity, Space, TabMenu } from "../types";
import { ContainerGlyph } from "./ContainerGlyph";
import { t } from "../lib/i18n";
import { defaultSpaceIcon, SpaceGlyph } from "../lib/spaceIcons";
import { MenuExpander } from "./MenuExpander";
import { MenuIcon } from "./MenuIcon";
import { PositionedMenu } from "./PositionedMenu";
import { ToggleMenuItem } from "./ToggleMenuItem";
import { useBookmarkState } from "../hooks/useBookmarkState";
import { useRestorableTab } from "../hooks/useRestorableTab";

export function TabContextMenu({ menu, closing, tabs, spaces, containers, activeId, action }: {
  menu: TabMenu | null; closing: boolean; tabs: BrowserTab[]; spaces: Space[]; containers: ContainerIdentity[]; activeId: string;
  action: (action: string, tab: BrowserTab) => void;
}) {
  const tab = menu ? tabs.find(item => item.id === menu.tab.id) : undefined;
  const bookmarked = useBookmarkState(tab?.url);
  const canReopen = useRestorableTab(Boolean(menu));
  if (!menu) return null;
  if (!tab) return null;
  const spacePinned = spaces.find(space => space.id === activeId)?.tabs.some(item => item.id === tab.id && item.spacePinned) === true;
  return <PositionedMenu position={menu} closing={closing} className="tab-context-menu">
    <button role="menuitem" onClick={() => action("reload", tab)}><MenuIcon name="reload" />{t("reloadTab")}</button>
    <ToggleMenuItem checked={tab.mutedInfo?.muted === true} icon={tab.mutedInfo?.muted ? "muted" : "volume"}
      label={tab.mutedInfo?.muted ? t("unmuteTab") : t("muteTab")} onClick={() => action("mute", tab)} />
    <button role="menuitem" onClick={() => action("duplicate", tab)}><MenuIcon name="duplicate" />{t("duplicateTab")}</button>
    {!tab.pinned && <ToggleMenuItem checked={spacePinned} icon="pin"
      label={spacePinned ? t("unpinFromSpace") : t("pinToSpace")} onClick={() => action("pin-space", tab)} />}
    <ToggleMenuItem checked={tab.pinned} icon="pin"
      label={tab.pinned ? t("unpinAllSpaces") : t("pinAllSpaces")} onClick={() => action("pin", tab)} />
    {/^https?:\/\//i.test(tab.url) && <ToggleMenuItem checked={bookmarked === true} icon="bookmark"
      label={bookmarked ? t("removeBookmark") : t("bookmarkTab")} onClick={() => action("bookmark", tab)} />}
    {!tab.pinned && spaces.length > 1 && <MenuExpander label={<><MenuIcon name="space" />{t("moveToSpace")}</>}>
      {spaces.map((space, index) => space.id === activeId ? null :
        <button role="menuitem" key={space.id} onClick={() => action(`move:${space.id}`, tab)}>
          <SpaceGlyph icon={space.icon || defaultSpaceIcon(index)} size={16} className={`space-glyph ${space.color}`} />
          {space.title}
        </button>)}
    </MenuExpander>}
    {/^https?:\/\//i.test(tab.url) && containers.length > 0 && <MenuExpander label={<><MenuIcon name="container" />{t("openInContainer")}</>}>
      {containers.map(container => <button role="menuitem" key={container.cookieStoreId}
        onClick={() => action(`container:${container.cookieStoreId}`, tab)}>
        <ContainerGlyph container={container} />
        {container.name}</button>)}
    </MenuExpander>}
    <button role="menuitem" disabled={!canReopen} onClick={() => action("reopen", tab)}>
      <MenuIcon name="reopen" />{t("reopenClosedTab")}
    </button>
    <div className="menu-divider" />
    <button role="menuitem" className="danger" onClick={() => action("close", tab)}><MenuIcon name="close" />{t("closeTab")}</button>
  </PositionedMenu>;
}

