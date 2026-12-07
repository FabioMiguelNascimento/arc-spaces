import { useRef } from "react";
import type { BrowserTab, MenuPosition, TabMenu } from "./types";
import { useSpaces } from "./hooks/useSpaces";
import { useFirefoxTheme } from "./hooks/useFirefoxTheme";
import { useContainers } from "./hooks/useContainers";
import { useAnimatedPresence } from "./hooks/useAnimatedPresence";
import { PinnedHeader, SpacesFooter, TabContent } from "./components/SidebarSections";
import { TabContextMenu } from "./components/TabContextMenu";
import { NewTabContextMenu } from "./components/NewTabContextMenu";
import { SidebarDragProvider } from "./components/SidebarDragProvider";

export default function App() {
  useFirefoxTheme();
  const containers = useContainers();
  const { spaces, activeId, tabs, pinned, visibleTabs, navigationErrors, error, setError,
    showSpace, createSpace, updateSpace, reorderSpaces, reorderSpaceTabs, reorderPins,
    moveTabToSpace, setSpacePinned, unpinGlobalTab,
    exportSpaces, importSpaces, newTab, closeTab, unmuteTab, activateTab, openSearchResult, reopenClosedTab, menuAction } = useSpaces();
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

  return <SidebarDragProvider onStart={() => { tabMenu.hide(); newTabMenu.hide(); }}
    activeSpaceId={activeId}
    reorderSpaces={reorderSpaces} reorderSpaceTabs={reorderSpaceTabs} reorderPins={reorderPins}
    moveTabToSpace={moveTabToSpace} setSpacePinned={setSpacePinned} unpinGlobalTab={unpinGlobalTab}>
    <main className="app" onClick={() => { tabMenu.hide(); newTabMenu.hide(); }}
    onKeyDown={event => { if (event.key === "Escape") { tabMenu.hide(); newTabMenu.hide(); } }}>
    <PinnedHeader tabs={pinned} containers={containers} navigationErrors={navigationErrors}
      activate={activateTab} closeTab={closeTab} unmuteTab={unmuteTab} openMenu={openMenu} />
    <TabContent tabs={visibleTabs} allTabs={tabs} spaces={spaces} containers={containers} navigationErrors={navigationErrors}
      createTab={() => newTab()} closeTab={closeTab} unmuteTab={unmuteTab} activate={activateTab} openSearchResult={openSearchResult} openMenu={openMenu}
      openNewTabMenu={openNewTabMenu} newTabMenuOpen={newTabMenu.value !== null && !newTabMenu.closing} />
    <SpacesFooter spaces={spaces} activeId={activeId} createSpace={createSpace} updateSpace={updateSpace} selectSpace={showSpace}
      exportSpaces={exportSpaces} importSpaces={importSpaces} />
    <TabContextMenu menu={tabMenu.value} closing={tabMenu.closing} tabs={tabs} spaces={spaces} containers={containers} activeId={activeId}
      action={(action, tab) => { tabMenu.hide(); menuAction(action, tab); }} />
    <NewTabContextMenu position={newTabMenu.value} closing={newTabMenu.closing} containers={containers} spaces={spaces} activeId={activeId}
      createTab={newTab} reopenClosedTab={reopenClosedTab} dismiss={newTabMenu.hide} />
    {error && <div className="error" role="alert" onClick={() => setError("")}>{error}</div>}
    </main>
  </SidebarDragProvider>;
}
