import type { SpaceColor, SpaceIconId } from "./lib/spaceIcons";

export type SpaceTab = {
  id: number;
  url: string;
  title: string;
  favIconUrl?: string;
  spacePinned?: boolean;
};

export type Space = {
  id: string;
  title: string;
  color: SpaceColor;
  icon?: SpaceIconId;
  tabs: SpaceTab[];
  pinOrder?: number[];
};

export type BrowserTab = SpaceTab & {
  index: number;
  active: boolean;
  pinned: boolean;
  hidden: boolean;
  discarded?: boolean;
  status?: "loading" | "complete";
  cookieStoreId?: string;
  audible?: boolean;
  mutedInfo?: { muted: boolean };
};
export type ContainerIdentity = {
  cookieStoreId: string;
  name: string;
  colorCode?: string;
  color?: string;
  icon?: string;
  iconUrl?: string;
};
export type MenuPosition = { x: number; y: number; triggerTop: number; triggerBottom: number };
export type TabMenu = MenuPosition & { tab: BrowserTab };
