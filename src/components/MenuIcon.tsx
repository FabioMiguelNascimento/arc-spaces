import {
  ArrowClockwiseIcon,
  BookmarkSimpleIcon,
  ClockCounterClockwiseIcon,
  BrowsersIcon,
  CopyIcon,
  PlusSquareIcon,
  PushPinIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
  SquaresFourIcon,
  XIcon
} from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";

export type MenuIconName = "reload" | "reopen" | "volume" | "muted" | "duplicate" | "pin" | "bookmark" | "space" | "container" | "close" | "new-tab";

const icons: Record<MenuIconName, Icon> = {
  reload: ArrowClockwiseIcon,
  reopen: ClockCounterClockwiseIcon,
  volume: SpeakerHighIcon,
  muted: SpeakerSlashIcon,
  duplicate: CopyIcon,
  pin: PushPinIcon,
  bookmark: BookmarkSimpleIcon,
  space: SquaresFourIcon,
  container: BrowsersIcon,
  close: XIcon,
  "new-tab": PlusSquareIcon
};

export function MenuIcon({ name, active = false }: { name: MenuIconName; active?: boolean }) {
  const IconComponent = icons[name];
  return <IconComponent className="menu-icon" size={17} weight={active ? "fill" : "bold"} aria-hidden="true" />;
}
