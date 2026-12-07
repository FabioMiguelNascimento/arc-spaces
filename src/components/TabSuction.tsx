import { createContext, useContext } from "react";
import type { CSSProperties } from "react";
import { BrowserIcon, SpeakerSlashIcon } from "@phosphor-icons/react";
import type { ClientRect } from "@dnd-kit/core";

export type Suction = {
  tabId: number;
  destination: string;
  label: string;
  favIconUrl?: string;
  muted: boolean;
  pinned: boolean;
  source: ClientRect;
  target: ClientRect;
};

export const SuckingTabContext = createContext<number | null>(null);
export const useSuckingTabId = () => useContext(SuckingTabContext);

export function TabSuction({ suction }: { suction: Suction }) {
  const dx = suction.target.left + suction.target.width / 2 - suction.source.left - suction.source.width / 2;
  const dy = suction.target.top + suction.target.height / 2 - suction.source.top - suction.source.height / 2;
  const style = {
    left: suction.source.left,
    top: suction.source.top,
    width: suction.source.width,
    height: suction.source.height,
    "--suction-x": `${dx}px`,
    "--suction-y": `${dy}px`
  } as CSSProperties;
  return <div className={`tab-suction ${suction.pinned ? "pin-suction" : ""}`} style={style} aria-hidden="true">
    {suction.favIconUrl
      ? <img className="favicon" src={suction.favIconUrl} alt="" />
      : <BrowserIcon className="favicon fallback" size={17} weight="bold" />}
    {!suction.pinned && <span className="tab-title">{suction.label}</span>}
    {suction.muted && <SpeakerSlashIcon className={`preview-mute ${suction.pinned ? "pin-preview-mute" : ""}`}
      size={suction.pinned ? 13 : 16} weight="bold" />}
  </div>;
}
