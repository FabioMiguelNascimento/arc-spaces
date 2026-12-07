import { useState } from "react";
import type { CSSProperties, MouseEvent } from "react";
import { SortableContext, horizontalListSortingStrategy, rectSortingStrategy, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useDroppable } from "@dnd-kit/core";
import { CaretDownIcon, MagnifyingGlassIcon, PlusIcon, XIcon } from "@phosphor-icons/react";
import type { BrowserTab, ContainerIdentity, Space } from "../types";
import type { SpaceColor, SpaceIconId } from "../lib/spaceIcons";
import { globalPinDragId, spaceDragId, spacePinDragId, tabDragId } from "../lib/dragIds";
import { t } from "../lib/i18n";
import { useAnimatedTabs } from "../hooks/useAnimatedTabs";
import { SpaceEditor } from "./SpaceEditor";
import { SortablePin, SortableSpace, SortableTab } from "./SortableSidebarItems";
import { TabSearch } from "./TabSearch";
import { useAnimatedPresence } from "../hooks/useAnimatedPresence";
import { Tooltip } from "./Tooltip";

type OpenMenu = (tab: BrowserTab, event: MouseEvent<HTMLButtonElement>) => void;

export function PinnedHeader({ tabs, containers, navigationErrors, activate, closeTab, unmuteTab, openMenu }: {
  tabs: BrowserTab[]; containers: ContainerIdentity[]; navigationErrors: Record<number, string>;
  activate: (id: number) => void; closeTab: (id: number) => void; unmuteTab: (id: number) => void; openMenu: OpenMenu;
}) {
  const renderedTabs = useAnimatedTabs(tabs);
  const pinDrop = useDroppable({ id: "pin-zone", data: { kind: "pin-zone", label: t("pinnedTabs") }, disabled: renderedTabs.length > 0 });
  const rows = Math.max(1, Math.ceil(renderedTabs.length / 5));
  const columns = Math.max(1, Math.ceil(renderedTabs.length / rows));
  const renderPin = ({ tab, exiting }: (typeof renderedTabs)[number]) =>
    <SortablePin key={tab.id} tab={tab} exiting={exiting}
      container={containers.find(item => item.cookieStoreId === tab.cookieStoreId)}
      navigationErrors={navigationErrors} activate={activate} closeTab={closeTab} unmuteTab={unmuteTab} openMenu={openMenu} />;
  return <header className="pinned-header" aria-label={t("pinnedTabs")}>
    <div ref={pinDrop.setNodeRef} className={`pin-group ${renderedTabs.length > 5 ? "wrapped" : ""} ${pinDrop.isOver ? "drop-target" : ""}`}
      style={{ "--pin-basis": `calc(${100 / columns}% - 1px)` } as CSSProperties}>
    <SortableContext items={renderedTabs.map(item => item.tab.pinned ? globalPinDragId(item.tab.id) : spacePinDragId(item.tab.id))} strategy={rectSortingStrategy}>
      {renderedTabs.map(renderPin)}
    </SortableContext>
    {!renderedTabs.length && <span className="pin-empty">{t("pinnedEmpty")}</span>}
  </div></header>;
}

export function TabContent({ tabs, allTabs, spaces, containers, navigationErrors, createTab, closeTab, unmuteTab, activate, openSearchResult, openMenu, openNewTabMenu, newTabMenuOpen }: {
  tabs: BrowserTab[]; allTabs: BrowserTab[]; spaces: Space[]; containers: ContainerIdentity[]; navigationErrors: Record<number, string>;
  createTab: () => void; closeTab: (id: number) => void; unmuteTab: (id: number) => void; activate: (id: number) => void;
  openSearchResult: (tabId: number, spaceId?: string) => void;
  openMenu: OpenMenu; openNewTabMenu: (event: MouseEvent<HTMLButtonElement>) => void; newTabMenuOpen: boolean;
}) {
  const search = useAnimatedPresence<true>();
  const searchOpen = search.value !== null && !search.closing;
  const renderedTabs = useAnimatedTabs(tabs);
  const tabDrop = useDroppable({ id: "tab-zone", data: { kind: "tab-zone", label: t("currentSpaceTabs") }, disabled: search.value !== null || renderedTabs.length > 0 });
  return <section ref={tabDrop.setNodeRef} className={`tab-content ${tabDrop.isOver ? "drop-target" : ""}`} aria-label={search.value !== null ? t("searchTabs") : t("currentSpaceTabs")}
    onDoubleClick={event => {
      if (search.value === null && (event.target === event.currentTarget ||
        (event.target instanceof HTMLElement && event.target.classList.contains("tab-list")))) createTab();
    }}>
    <div className="new-tab-row">
    <Tooltip label={t("newTabHint")} placement="bottom" fill><button className="new-tab" onClick={createTab} onContextMenu={openNewTabMenu}
        aria-label={t("newTabHint")}><PlusIcon size={20} weight="bold" aria-hidden="true" /> {t("newTab")}</button></Tooltip>
      <Tooltip label={t("chooseNewTab")} placement="bottom"><button className="new-tab-picker" aria-label={t("chooseNewTab")}
        aria-haspopup="menu" aria-expanded={newTabMenuOpen}
        onClick={event => { event.stopPropagation(); openNewTabMenu(event); }}><CaretDownIcon size={16} weight="bold" aria-hidden="true" /></button></Tooltip>
      <Tooltip label={t("searchTabs")} placement="bottom"><button className="tab-search-toggle" type="button" aria-label={t("searchTabs")}
        aria-expanded={searchOpen} onClick={() => searchOpen ? search.hide() : search.show(true)}>
        {searchOpen ? <XIcon size={16} weight="bold" aria-hidden="true" />
          : <MagnifyingGlassIcon size={16} weight="bold" aria-hidden="true" />}
      </button></Tooltip>
    </div>
    {search.value !== null ? <div className={`search-module ${search.closing ? "closing" : ""}`}
      aria-hidden={search.closing} inert={search.closing}>
      <TabSearch tabs={allTabs} spaces={spaces} containers={containers} navigationErrors={navigationErrors}
        onSelect={openSearchResult} onClose={search.hide} />
    </div>
    : <SortableContext items={renderedTabs.map(item => tabDragId(item.tab.id))} strategy={verticalListSortingStrategy}>
      <div className="tab-list">{renderedTabs.map(({ tab, exiting }) =>
        <SortableTab key={tab.id} tab={tab} exiting={exiting}
          container={containers.find(item => item.cookieStoreId === tab.cookieStoreId)}
          navigationErrors={navigationErrors} activate={activate} closeTab={closeTab} unmuteTab={unmuteTab} openMenu={openMenu} />
      )}</div>
    </SortableContext>}
  </section>;
}

type SpacePicker = { mode: "create" } | { mode: "edit"; spaceId: string };

export function SpacesFooter({ spaces, activeId, createSpace, updateSpace, deleteSpace, duplicateSpace, closeSpaceTabs, selectSpace, exportSpaces, exportCurrentSpace, importSpaces }: {
  spaces: Space[]; activeId: string;
  createSpace: (name: string, icon: SpaceIconId, color: SpaceColor) => Promise<void>;
  updateSpace: (id: string, name: string, icon: SpaceIconId, color: SpaceColor) => Promise<void>;
  deleteSpace: (id: string) => Promise<void>;
  duplicateSpace: (id: string) => Promise<void>;
  closeSpaceTabs: (id: string) => Promise<void>;
  selectSpace: (space: Space) => void;
  exportSpaces: () => void; exportCurrentSpace: (space: Space) => void; importSpaces: (file: File) => void;
}) {
  const [picker, setPicker] = useState<SpacePicker | null>(null);
  const editingSpace = picker?.mode === "edit" ? spaces.find(space => space.id === picker.spaceId) : undefined;
  return <footer className="space-footer">
    <SortableContext items={spaces.map(space => spaceDragId(space.id))} strategy={horizontalListSortingStrategy}>
      <div className="space-strip" aria-label="Spaces">{spaces.map((space, index) =>
        <SortableSpace key={space.id} space={space} index={index} selected={space.id === activeId}
          onSelect={() => { setPicker(null); selectSpace(space); }}
          onEdit={() => setPicker({ mode: "edit", spaceId: space.id })} />
      )}</div>
    </SortableContext>
    <Tooltip label={t("createSpace")} placement="top"><button className="add-space" aria-label={t("createSpace")} aria-expanded={picker?.mode === "create"}
      onClick={() => setPicker(current => current?.mode === "create" ? null : { mode: "create" })}>
      <PlusIcon size={19} weight="bold" aria-hidden="true" />
    </button></Tooltip>
    {picker && (picker.mode === "create" || editingSpace) &&
      <SpaceEditor key={picker.mode === "edit" ? picker.spaceId : "new"} space={editingSpace}
        nextIndex={picker.mode === "edit" ? spaces.findIndex(space => space.id === picker.spaceId) : spaces.length}
        onClose={() => setPicker(null)}
        onSubmit={(name, icon, color) => {
          if (picker.mode === "edit") void updateSpace(picker.spaceId, name, icon, color);
          else void createSpace(name, icon, color);
          setPicker(null);
        }} exportSpaces={exportSpaces} exportCurrentSpace={() => editingSpace && exportCurrentSpace(editingSpace)}
        importSpaces={importSpaces} canDelete={spaces.length > 1}
        onDelete={() => { if (picker.mode === "edit") void deleteSpace(picker.spaceId); setPicker(null); }}
        onDuplicate={() => { if (picker.mode === "edit") void duplicateSpace(picker.spaceId); setPicker(null); }}
        onCloseTabs={() => { if (picker.mode === "edit") void closeSpaceTabs(picker.spaceId); setPicker(null); }} />}
  </footer>;
}
