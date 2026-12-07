import { CheckIcon } from "@phosphor-icons/react";
import { MenuIcon } from "./MenuIcon";
import type { MenuIconName } from "./MenuIcon";

export function ToggleMenuItem({ checked, icon, label, onClick }: {
  checked: boolean; icon: MenuIconName; label: string; onClick: () => void;
}) {
  return <button role="menuitemcheckbox" aria-checked={checked} onClick={onClick}>
    <MenuIcon name={icon} active={checked} /><span className="menu-item-label" title={label}>{label}</span>
    {checked && <CheckIcon className="menu-state-check" size={15} weight="bold" aria-hidden="true" />}
  </button>;
}
