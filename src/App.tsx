import { useRef } from "react";
import type { KeyboardEvent } from "react";
import type { BrowserTab, MenuPosition, TabMenu } from "./types";
import { useSpaces } from "./hooks/useSpaces";
import { useFirefoxTheme } from "./hooks/useFirefoxTheme";
import { useContainers } from "./hooks/useContainers";
import { useAnimatedPresence } from "./hooks/useAnimatedPresence";
import { PinnedHeader, SpacesFooter, TabContent } from "./components/SidebarSections";
import { TabContextMenu } from "./components/TabContextMenu";
import { NewTabContextMenu } from "./components/NewTabContextMenu";
import { SidebarDragProvider } from "./components/SidebarDragProvider";
import { t } from "./lib/i18n";

export default function App() {
  useFirefoxTheme();
  const containers = useContainers();
  const { spaces, activeId, tabs, pinned, visibleTabs, navigationErrors, error, setError, loading,
    undoNotice, undo, dismissUndo,
    showSpace, createSpace, updateSpace, deleteSpace, duplicateSpace, closeSpaceTabs, reorderSpaces, reorderSpaceTabs, reorderPins,
    moveTabToSpace, setSpacePinned, unpinGlobalTab,
    exportSpaces, exportCurrentSpace, importSpaces, newTab, closeTab, unmuteTab, activateTab, openSearchResult, reopenClosedTab, menuAction } = useSpaces();
  const tabMenu = useAnimatedPresence<TabMenu>();
  const newTabMenu = useAnimatedPresence<MenuPosition>();
  const newTabMenuTrigger = useRef<HTMLButtonElement | null>(null);

  function menuPosition(event: React.MouseEvent<HTMLButtonElement>): MenuPosition {
    const trigger = event.currentTarget.getBoundingClientRect();
    return {
      x: event.detail === 0 ? trigger.left + trigger.width / 2 : event.clientX,
      y: event.detail === 0 ? trigger.bottom : event.clientY,
      triggerTop: trigger.top,
      triggerBottom: trigger.bottom
    };
  }

  function openMenu(tab: BrowserTab, event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    newTabMenu.hide();
    if (tabMenu.value?.tab.id === tab.id && !tabMenu.closing) {
      tabMenu.hide();
      return;
    }
    tabMenu.show({ tab, ...menuPosition(event) });
  }

  function openNewTabMenu(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    tabMenu.hide();
    if (newTabMenu.value && !newTabMenu.closing && newTabMenuTrigger.current === event.currentTarget) {
      newTabMenu.hide();
      return;
    }
    newTabMenuTrigger.current = event.currentTarget;
    newTabMenu.show(menuPosition(event));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    const target = event.target as HTMLElement;
    if (target.matches("input, textarea, [contenteditable='true']")) return;
    const modifier = event.ctrlKey || event.metaKey;
    const activeTab = tabs.find(tab => tab.active && !tab.pinned) || tabs.find(tab => tab.active);
    if (modifier && event.key.toLowerCase() === "k") {
      event.preventDefault();
      document.querySelector<HTMLButtonElement>(".tab-search-toggle")?.click();
      return;
    }
    if (modifier && event.key.toLowerCase() === "t") {
      event.preventDefault();
      void newTab();
      return;
    }
    if (modifier && event.key.toLowerCase() === "w" && activeTab) {
      event.preventDefault();
      void closeTab(activeTab.id);
      return;
    }
    if (modifier && event.shiftKey && event.key.toLowerCase() === "t") {
      event.preventDefault();
      void reopenClosedTab();
      return;
    }
    if (event.altKey && (event.key === "ArrowLeft" || event.key === "ArrowRight") && spaces.length > 1) {
      event.preventDefault();
      const currentIndex = Math.max(0, spaces.findIndex(space => space.id === activeId));
      const nextIndex = (currentIndex + (event.key === "ArrowRight" ? 1 : -1) + spaces.length) % spaces.length;
      void showSpace(spaces[nextIndex]);
    }
  }

  return <SidebarDragProvider onStart={() => { tabMenu.hide(); newTabMenu.hide(); }}
    activeSpaceId={activeId}
    reorderSpaces={reorderSpaces} reorderSpaceTabs={reorderSpaceTabs} reorderPins={reorderPins}
    moveTabToSpace={moveTabToSpace} setSpacePinned={setSpacePinned} unpinGlobalTab={unpinGlobalTab}>
    <main className="app" onClick={() => { tabMenu.hide(); newTabMenu.hide(); }}
    onKeyDown={event => { handleKeyDown(event); if (event.key === "Escape") { tabMenu.hide(); newTabMenu.hide(); } }}>
    {loading ? <div className="sidebar-loading" role="status">{t("loadingSidebar")}</div> : <>
    <PinnedHeader tabs={pinned} containers={containers} navigationErrors={navigationErrors}
      activate={activateTab} closeTab={closeTab} unmuteTab={unmuteTab} openMenu={openMenu} />
    <TabContent tabs={visibleTabs} allTabs={tabs} spaces={spaces} containers={containers} navigationErrors={navigationErrors}
      createTab={() => newTab()} closeTab={closeTab} unmuteTab={unmuteTab} activate={activateTab} openSearchResult={openSearchResult} openMenu={openMenu}
      openNewTabMenu={openNewTabMenu} newTabMenuOpen={newTabMenu.value !== null && !newTabMenu.closing} />
    <SpacesFooter spaces={spaces} activeId={activeId} createSpace={createSpace} updateSpace={updateSpace} deleteSpace={deleteSpace} duplicateSpace={duplicateSpace} closeSpaceTabs={closeSpaceTabs} selectSpace={showSpace}
      exportSpaces={exportSpaces} exportCurrentSpace={exportCurrentSpace} importSpaces={importSpaces} />
    <TabContextMenu menu={tabMenu.value} closing={tabMenu.closing} tabs={tabs} spaces={spaces} containers={containers} activeId={activeId}
      action={(action, tab) => { tabMenu.hide(); menuAction(action, tab); }} />
    <NewTabContextMenu position={newTabMenu.value} closing={newTabMenu.closing} containers={containers} spaces={spaces} activeId={activeId}
      createTab={newTab} reopenClosedTab={reopenClosedTab} dismiss={newTabMenu.hide} />
    </>}
    {undoNotice && <div className="undo-toast" role="status">
      <span>{undoNotice.label}</span>
      <button type="button" onClick={() => void undo()}>{t("undo")}</button>
      <button type="button" className="undo-dismiss" aria-label={t("close")} onClick={dismissUndo}>×</button>
    </div>}
    {error && <div className="error" role="alert" onClick={() => setError("")}>{error}</div>}
    </main>
  </SidebarDragProvider>;
}
