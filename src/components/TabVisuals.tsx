import type { CSSProperties } from "react";
import { BrowserIcon, WarningCircleIcon } from "@phosphor-icons/react";
import type { BrowserTab, ContainerIdentity } from "../types";
import { t } from "../lib/i18n";

export function tabState(tab: BrowserTab, navigationErrors: Record<number, string>) {
  if (navigationErrors[tab.id]) return { className: "error-state", label: t("tabLoadFailed") };
  if (tab.status === "loading") return { className: "loading-state", label: t("tabLoading") };
  if (tab.discarded) return { className: "unloaded-state", label: t("tabUnloaded") };
  return { className: "", label: "" };
}

export function FavIcon({ tab, navigationErrors, container }: {
  tab: BrowserTab; navigationErrors: Record<number, string>; container?: ContainerIdentity;
}) {
  const state = tabState(tab, navigationErrors);
  return <span className={`tab-icon ${state.className} ${container ? "in-container" : ""}`}
    style={container ? { "--container-color": container.colorCode || "currentColor" } as CSSProperties : undefined} aria-hidden="true">
    {tab.favIconUrl
      ? <img className="favicon" src={tab.favIconUrl} alt="" />
      : <BrowserIcon className="favicon fallback" size={17} weight="bold" />}
    {navigationErrors[tab.id] && <WarningCircleIcon className="tab-status-error" size={13} weight="fill" />}
  </span>;
}
