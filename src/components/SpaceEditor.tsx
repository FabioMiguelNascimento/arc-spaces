import { useRef, useState } from "react";
import { CheckIcon, CopyIcon, DownloadSimpleIcon, PlusIcon, TrashIcon, UploadSimpleIcon, XIcon } from "@phosphor-icons/react";
import type { Space } from "../types";
import type { SpaceColor, SpaceIconId } from "../lib/spaceIcons";
import { defaultSpaceIcon, spaceColorOptions, spaceIconOptions, SpaceGlyph } from "../lib/spaceIcons";
import { t } from "../lib/i18n";
import { Tooltip } from "./Tooltip";

export function SpaceEditor({ space, nextIndex, onSubmit, onClose, exportSpaces, exportCurrentSpace, importSpaces, canDelete, onDelete, onDuplicate, onCloseTabs }: {
  space?: Space;
  nextIndex: number;
  onSubmit: (name: string, icon: SpaceIconId, color: SpaceColor) => void;
  onClose: () => void;
  exportSpaces: () => void; exportCurrentSpace: () => void; canDelete: boolean; onDelete: () => void; onDuplicate: () => void; onCloseTabs: () => void;
  importSpaces: (file: File) => void;
}) {
  const [name, setName] = useState(space?.title || "");
  const [icon, setIcon] = useState<SpaceIconId>(space?.icon || defaultSpaceIcon(nextIndex));
  const [color, setColor] = useState<SpaceColor>(space?.color || spaceColorOptions[nextIndex % spaceColorOptions.length].id);
  const importInput = useRef<HTMLInputElement>(null);

  return <form className="create-popover" role="dialog" aria-label={space ? t("editSpace") : t("createSpace")}
    onSubmit={event => { event.preventDefault(); onSubmit(name, icon, color); }}
    onKeyDown={event => { if (event.key === "Escape") { event.stopPropagation(); onClose(); } }}>
    <div className="space-picker-heading">
      <strong>{space ? t("editSpace") : t("newSpace")}</strong>
      <Tooltip label={t("close")}><button type="button" className="space-picker-close" aria-label={t("close")} onClick={onClose}>
        <XIcon size={16} weight="bold" aria-hidden="true" />
      </button></Tooltip>
    </div>
    <label htmlFor="space-name">{t("name")}</label>
    <input id="space-name" autoFocus value={name} onChange={event => setName(event.target.value)} placeholder={t("spaceNamed", nextIndex + 1)} />
    <span className="space-picker-label">{t("icon")}</span>
    <div className="space-icon-grid" role="group" aria-label={t("spaceIcon")}>{spaceIconOptions.map(option =>
      <Tooltip key={option.id} label={t(option.labelKey)} fill><button type="button" className={`space-choice ${icon === option.id ? "selected" : ""}`}
        aria-label={t(option.labelKey)} aria-pressed={icon === option.id} onClick={() => setIcon(option.id)}>
        <SpaceGlyph icon={option.id} size={20} />
      </button></Tooltip>
    )}</div>
    <span className="space-picker-label">{t("color")}</span>
    <div className="space-color-grid" role="group" aria-label={t("spaceColor")}>{spaceColorOptions.map(option =>
      <Tooltip key={option.id} label={t(option.labelKey)} fill><button type="button" className={`space-color-choice ${option.id} ${color === option.id ? "selected" : ""}`}
        aria-label={t(option.labelKey)} aria-pressed={color === option.id} onClick={() => setColor(option.id)}>
        <span />
      </button></Tooltip>
    )}</div>
    <button type="submit" className="space-submit">
      {space ? <CheckIcon size={16} weight="bold" aria-hidden="true" /> : <PlusIcon size={16} weight="bold" aria-hidden="true" />}
      {space ? t("save") : t("createSpace")}
    </button>
    {space && <div className="space-transfer">
      <button type="button" onClick={exportCurrentSpace}><DownloadSimpleIcon size={16} weight="bold" aria-hidden="true" />{t("exportSpace")}</button>
      <button type="button" onClick={onDuplicate}><CopyIcon size={16} weight="bold" aria-hidden="true" />{t("duplicateSpace")}</button>
    </div>}
    {space && canDelete && <button type="button" className="space-delete" onClick={() => {
      if (window.confirm(t("confirmDeleteSpace"))) onDelete();
    }}><TrashIcon size={16} weight="bold" aria-hidden="true" />{t("deleteSpace")}</button>}
    {space && <button type="button" className="space-delete" onClick={() => {
      if (window.confirm(t("confirmCloseSpaceTabs"))) onCloseTabs();
    }}><TrashIcon size={16} weight="bold" aria-hidden="true" />{t("closeSpaceTabs")}</button>}
    {!space && <div className="space-transfer">
      <button type="button" onClick={exportSpaces}><DownloadSimpleIcon size={16} weight="bold" aria-hidden="true" />{t("export")}</button>
      <button type="button" onClick={() => importInput.current?.click()}><UploadSimpleIcon size={16} weight="bold" aria-hidden="true" />{t("import")}</button>
      <input ref={importInput} type="file" accept=".json,application/json" hidden onChange={event => {
        const file = event.currentTarget.files?.[0];
        if (file) importSpaces(file);
        event.currentTarget.value = "";
      }} />
    </div>}
  </form>;
}
