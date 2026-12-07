import { useState } from "react";
import { CheckIcon } from "@phosphor-icons/react";
import type { ContainerIdentity, MenuPosition, Space } from "../types";
import { defaultSpaceIcon, SpaceGlyph } from "../lib/spaceIcons";
import { t } from "../lib/i18n";
import { ContainerGlyph } from "./ContainerGlyph";
import { MenuExpander } from "./MenuExpander";
import { MenuIcon } from "./MenuIcon";
import { PositionedMenu } from "./PositionedMenu";
import { useRestorableTab } from "../hooks/useRestorableTab";
import { Tooltip } from "./Tooltip";

export function NewTabContextMenu({ position, closing, containers, spaces, activeId, createTab, reopenClosedTab, dismiss }: {
  position: MenuPosition | null; closing: boolean; containers: ContainerIdentity[];
  spaces: Space[]; activeId: string;
  createTab: (cookieStoreId?: string, spaceId?: string) => void; reopenClosedTab: () => void; dismiss: () => void;
}) {
  if (!position) return null;
  return <NewTabMenu position={position} closing={closing} containers={containers} spaces={spaces}
    activeId={activeId} createTab={createTab} reopenClosedTab={reopenClosedTab} dismiss={dismiss} />;
}

function NewTabMenu({ position, closing, containers, spaces, activeId, createTab, reopenClosedTab, dismiss }: {
  position: MenuPosition; closing: boolean; containers: ContainerIdentity[];
  spaces: Space[]; activeId: string;
  createTab: (cookieStoreId?: string, spaceId?: string) => void; reopenClosedTab: () => void; dismiss: () => void;
}) {
  const [vaultId, setVaultId] = useState<string>();
  const [spaceId, setSpaceId] = useState(activeId);
  const vault = containers.find(item => item.cookieStoreId === vaultId);
  const selectedSpace = spaces.find(space => space.id === spaceId) || spaces.find(space => space.id === activeId);
  const canReopen = useRestorableTab(true);

  return <PositionedMenu position={position} closing={closing} className="new-tab-menu">
    <button role="menuitem" onClick={() => { createTab(vaultId, selectedSpace?.id); dismiss(); }}>
      <MenuIcon name="new-tab" />{t("createTab")}
    </button>
    <button role="menuitem" disabled={!canReopen} onClick={() => { reopenClosedTab(); dismiss(); }}>
      <MenuIcon name="reopen" />{t("reopenClosedTab")}
    </button>
    <div className="menu-divider" />
    <MenuExpander label={<>{vault ? <ContainerGlyph container={vault} /> : <MenuIcon name="container" />}<span className="menu-label">{t("vault")}</span>
      <Tooltip label={vault?.name || t("defaultVault")}><span className="menu-choice">{vault?.name || t("defaultVault")}</span></Tooltip></>}>
        <button role="menuitemradio" aria-checked={!vaultId} onClick={() => setVaultId(undefined)}>
          <MenuIcon name="container" /><span className="menu-option-label">{t("defaultVault")}</span>
          {!vaultId && <CheckIcon className="menu-check" size={15} weight="bold" aria-hidden="true" />}
        </button>
        {containers.map(container => <button role="menuitemradio" aria-checked={vaultId === container.cookieStoreId}
          key={container.cookieStoreId} onClick={() => setVaultId(container.cookieStoreId)}>
          <ContainerGlyph container={container} />
          <span className="menu-option-label">{container.name}</span>
          {vaultId === container.cookieStoreId && <CheckIcon className="menu-check" size={15} weight="bold" aria-hidden="true" />}
        </button>)}
    </MenuExpander>
    <MenuExpander label={<><MenuIcon name="space" /><span className="menu-label">{t("space")}</span>
      <Tooltip label={selectedSpace?.title || t("space")}><span className="menu-choice">{selectedSpace?.title}</span></Tooltip></>}>
      {spaces.map((space, index) => <button role="menuitemradio" aria-checked={space.id === selectedSpace?.id}
        key={space.id} onClick={() => setSpaceId(space.id)}>
        <SpaceGlyph icon={space.icon || defaultSpaceIcon(index)} size={16} className={`space-glyph ${space.color}`} />
        <span className="menu-option-label">{space.title}</span>
        {space.id === selectedSpace?.id && <CheckIcon className="menu-check" size={15} weight="bold" aria-hidden="true" />}
      </button>)}
    </MenuExpander>
  </PositionedMenu>;
}
