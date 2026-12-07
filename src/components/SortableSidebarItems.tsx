import type { MouseEvent } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { SpeakerSlashIcon } from "@phosphor-icons/react";
import type { BrowserTab, ContainerIdentity, Space } from "../types";
import { defaultSpaceIcon, SpaceGlyph } from "../lib/spaceIcons";
import { globalPinDragId, spaceDragId, spacePinDragId, tabDragId } from "../lib/dragIds";
import { t } from "../lib/i18n";
import { FavIcon, tabState } from "./TabVisuals";
import { useSuckingTabId } from "./TabSuction";
import { Tooltip } from "./Tooltip";

export type OpenTabMenu = (tab: BrowserTab, event: MouseEvent<HTMLButtonElement>) => void;

type TabItemProps = {
  tab: BrowserTab; exiting: boolean; container?: ContainerIdentity;
  navigationErrors: Record<number, string>; activate: (id: number) => void;
  closeTab: (id: number) => void; unmuteTab: (id: number) => void; openMenu: OpenTabMenu;
};

export function SortablePin({ tab, exiting, container, navigationErrors, activate, closeTab, unmuteTab, openMenu }: TabItemProps) {
  const suckingTabId = useSuckingTabId();
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: tab.pinned ? globalPinDragId(tab.id) : spacePinDragId(tab.id),
    data: { kind: tab.pinned ? "pin-global" : "pin-space", tabId: tab.id, label: tab.title || t("newTab"), favIconUrl: tab.favIconUrl,
      muted: tab.mutedInfo?.muted === true },
    disabled: exiting || suckingTabId === tab.id
  });
  const state = tabState(tab, navigationErrors);
  const description = `${t("pinnedTab", tab.title)}${container ? ` — ${t("containerNamed", container.name)}` : ""}${state.label ? ` — ${state.label}` : ""}`;
  return <div ref={setNodeRef} className={`pin-item ${isDragging ? "dragging" : ""} ${suckingTabId === tab.id ? "sucking" : ""}`}
    style={{ transform: CSS.Translate.toString(transform), transition }}>
    <div className={`pin-visual ${exiting ? "tab-exiting" : "tab-entering"}`}>
    <Tooltip label={description} fill><button {...attributes} {...listeners} className={`pin ${tab.active ? "active" : ""}`}
      aria-label={description} disabled={exiting}
      onClick={event => { if (event.button === 0) activate(tab.id); }}
      onMouseDown={event => { if (event.button === 1) { event.preventDefault(); event.stopPropagation(); } }}
      onAuxClick={event => { if (event.button === 1) { event.preventDefault(); event.stopPropagation(); closeTab(tab.id); } }}
      onContextMenu={event => openMenu(tab, event)}><FavIcon tab={tab} navigationErrors={navigationErrors} container={container} /></button></Tooltip>
    {tab.mutedInfo?.muted && <Tooltip label={t("unmuteTab")} className="tooltip-anchor-overlay"><button className="tab-unmute pin-unmute" type="button" disabled={exiting}
      aria-label={t("unmuteTab")}
      onClick={event => { event.stopPropagation(); unmuteTab(tab.id); }}>
      <SpeakerSlashIcon size={13} weight="bold" aria-hidden="true" />
    </button></Tooltip>}
    </div>
  </div>;
}

export function SortableTab({ tab, exiting, container, navigationErrors, activate, closeTab, unmuteTab, openMenu }: TabItemProps) {
  const suckingTabId = useSuckingTabId();
  const { setNodeRef, attributes, listeners, transform, transition, isDragging, isOver } = useSortable({
    id: tabDragId(tab.id), data: { kind: "tab", tabId: tab.id, label: tab.title || t("newTab"), favIconUrl: tab.favIconUrl,
      muted: tab.mutedInfo?.muted === true }, disabled: exiting || suckingTabId === tab.id
  });
  const state = tabState(tab, navigationErrors);
  const description = `${tab.title || t("newTab")}${container ? ` — ${t("containerNamed", container.name)}` : ""}${state.label ? ` — ${state.label}` : ""}`;
  return <div ref={setNodeRef} className={`tab-sortable ${isDragging ? "dragging" : ""} ${isOver ? "drop-target" : ""} ${suckingTabId === tab.id ? "sucking" : ""}`}
    style={{ transform: CSS.Translate.toString(transform), transition }}>
    <div className={`tab-visual ${exiting ? "tab-exiting" : "tab-entering"}`}>
    <Tooltip label={description} fill><button {...attributes} {...listeners} className={`tab-row ${tab.active ? "active" : ""} ${tab.mutedInfo?.muted ? "has-unmute" : ""}`}
      aria-label={description} disabled={exiting}
      onClick={event => { if (event.button === 0) activate(tab.id); }}
      onMouseDown={event => { if (event.button === 1) { event.preventDefault(); event.stopPropagation(); } }}
      onAuxClick={event => { if (event.button === 1) { event.preventDefault(); event.stopPropagation(); closeTab(tab.id); } }}
      onContextMenu={event => openMenu(tab, event)}>
      <FavIcon tab={tab} navigationErrors={navigationErrors} container={container} /><span className="tab-title">{tab.title || t("newTab")}</span>
    </button></Tooltip>
    {tab.mutedInfo?.muted && <Tooltip label={t("unmuteTab")} className="tooltip-anchor-overlay"><button className="tab-unmute" type="button" disabled={exiting}
      aria-label={t("unmuteTab")}
      onClick={event => { event.stopPropagation(); unmuteTab(tab.id); }}>
      <SpeakerSlashIcon size={16} weight="bold" aria-hidden="true" />
    </button></Tooltip>}
    </div>
  </div>;
}

export function SortableSpace({ space, index, selected, onSelect, onEdit }: {
  space: Space; index: number; selected: boolean;
  onSelect: () => void; onEdit: () => void;
}) {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging, isOver } = useSortable({
    id: spaceDragId(space.id), data: { kind: "space", spaceId: space.id, label: space.title,
      spaceIcon: space.icon || defaultSpaceIcon(index), spaceColor: space.color }
  });
  return <div ref={setNodeRef} className={`space-sortable ${isDragging ? "dragging" : ""} ${isOver ? "drop-target" : ""}`}
    style={{ transform: CSS.Translate.toString(transform), transition }}>
    <Tooltip label={space.title} placement="top" fill><button {...attributes} {...listeners} className={`space-icon ${selected ? "selected" : ""}`}
      aria-label={t("spaceNamed", space.title)} aria-pressed={selected}
      onClick={onSelect} onContextMenu={event => { event.preventDefault(); onEdit(); }}>
      <SpaceGlyph icon={space.icon || defaultSpaceIcon(index)} className={`space-glyph ${space.color}`} />
    </button></Tooltip>
  </div>;
}
