import { BrowserIcon, SpeakerSlashIcon } from "@phosphor-icons/react";
import { SpaceGlyph } from "../lib/spaceIcons";
import type { SpaceColor, SpaceIconId } from "../lib/spaceIcons";
import type { SidebarDragData } from "../lib/dragIds";

export type DragPreviewData = SidebarDragData & {
  label?: string;
  favIconUrl?: string;
  muted?: boolean;
  spaceIcon?: SpaceIconId;
  spaceColor?: SpaceColor;
};

export function SidebarDragPreview({ item }: { item: DragPreviewData }) {
  if (item.kind === "space") return <div className="drag-preview space-preview" aria-hidden="true">
    {item.spaceIcon && <SpaceGlyph icon={item.spaceIcon} className={`space-glyph ${item.spaceColor || ""}`} />}
  </div>;
  if (item.kind === "pin-zone" || item.kind === "tab-zone") return null;
  return <div className={`drag-preview ${item.kind === "tab" ? "tab-preview" : "pin-preview"}`} aria-hidden="true">
    {item.favIconUrl
      ? <img className="favicon" src={item.favIconUrl} alt="" />
      : <BrowserIcon className="favicon fallback" size={17} weight="bold" />}
    {item.kind === "tab" && <span className="tab-title">{item.label}</span>}
    {item.muted && <SpeakerSlashIcon className={`preview-mute ${item.kind === "tab" ? "" : "pin-preview-mute"}`}
      size={item.kind === "tab" ? 16 : 13} weight="bold" />}
  </div>;
}
