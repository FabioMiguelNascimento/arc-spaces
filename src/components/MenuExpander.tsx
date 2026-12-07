import { useId, useState } from "react";
import { CaretRightIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";

export function MenuExpander({ label, children }: { label: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return <div className={`menu-submenu ${open ? "open" : ""}`}>
    <button type="button" className="menu-submenu-trigger" aria-expanded={open} aria-controls={panelId}
      onClick={() => setOpen(value => !value)}>
      {label}
      <CaretRightIcon className="menu-chevron" size={16} weight="bold" aria-hidden="true" />
    </button>
    <div id={panelId} className="menu-submenu-panel" aria-hidden={!open} inert={!open}
      onClick={() => setOpen(false)}>
      <div className="menu-submenu-items">{children}</div>
    </div>
  </div>;
}
