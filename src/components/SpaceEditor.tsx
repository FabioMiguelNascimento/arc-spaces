import { useRef, useState } from "react";
import { CheckIcon, DownloadSimpleIcon, PlusIcon, TrashIcon, UploadSimpleIcon, XIcon } from "@phosphor-icons/react";
import type { Space } from "../types";
import type { SpaceColor, SpaceIconId } from "../lib/spaceIcons";
import { defaultSpaceIcon, spaceColorOptions, spaceIconOptions, SpaceGlyph } from "../lib/spaceIcons";
import { t } from "../lib/i18n";

export function SpaceEditor({ space, nextIndex, onSubmit, onClose, exportSpaces, importSpaces, canDelete, onDelete }: {
  space?: Space;
  nextIndex: number;
  onSubmit: (name: string, icon: SpaceIconId, color: SpaceColor) => void;
  onClose: () => void;
  exportSpaces: () => void; canDelete: boolean; onDelete: () => void;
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
      <button type="button" className="space-picker-close" title={t("close")} aria-label={t("close")} onClick={onClose}>
        <XIcon size={16} weight="bold" aria-hidden="true" />
      </button>
    </div>
    <label htmlFor="space-name">{t("name")}</label>
    <input id="space-name" autoFocus value={name} onChange={event => setName(event.target.value)} placeholder={t("spaceNamed", nextIndex + 1)} />
    <span className="space-picker-label">{t("icon")}</span>
    <div className="space-icon-grid" role="group" aria-label={t("spaceIcon")}>{spaceIconOptions.map(option =>
      <button key={option.id} type="button" className={`space-choice ${icon === option.id ? "selected" : ""}`}
        title={t(option.labelKey)} aria-label={t(option.labelKey)} aria-pressed={icon === option.id} onClick={() => setIcon(option.id)}>
        <SpaceGlyph icon={option.id} size={20} />
      </button>
    )}</div>
    <span className="space-picker-label">{t("color")}</span>
    <div className="space-color-grid" role="group" aria-label={t("spaceColor")}>{spaceColorOptions.map(option =>
      <button key={option.id} type="button" className={`space-color-choice ${option.id} ${color === option.id ? "selected" : ""}`}
        title={t(option.labelKey)} aria-label={t(option.labelKey)} aria-pressed={color === option.id} onClick={() => setColor(option.id)}>
        <span />
      </button>
    )}</div>
    <button type="submit" className="space-submit">
      {space ? <CheckIcon size={16} weight="bold" aria-hidden="true" /> : <PlusIcon size={16} weight="bold" aria-hidden="true" />}
      {space ? t("save") : t("createSpace")}
    </button>
    {space && canDelete && <button type="button" className="space-delete" onClick={() => {
      if (window.confirm(t("confirmDeleteSpace"))) onDelete();
    }}><TrashIcon size={16} weight="bold" aria-hidden="true" />{t("deleteSpace")}</button>}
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
