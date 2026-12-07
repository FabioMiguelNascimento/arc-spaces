import {
  BookOpenIcon, BriefcaseIcon, ChatCircleIcon, CodeIcon, GameControllerIcon,
  GlobeHemisphereWestIcon, HouseIcon, MusicNotesIcon, PaletteIcon,
  ShoppingBagIcon, SquaresFourIcon, StarIcon, UserCircleIcon
} from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";
import type { MessageKey } from "./i18n";

export const spaceIconOptions = [
  { id: "house", labelKey: "iconHouse", component: HouseIcon },
  { id: "briefcase", labelKey: "iconBriefcase", component: BriefcaseIcon },
  { id: "person", labelKey: "iconPerson", component: UserCircleIcon },
  { id: "code", labelKey: "iconCode", component: CodeIcon },
  { id: "palette", labelKey: "iconPalette", component: PaletteIcon },
  { id: "game", labelKey: "iconGame", component: GameControllerIcon },
  { id: "book", labelKey: "iconBook", component: BookOpenIcon },
  { id: "shopping", labelKey: "iconShopping", component: ShoppingBagIcon },
  { id: "chat", labelKey: "iconChat", component: ChatCircleIcon },
  { id: "globe", labelKey: "iconGlobe", component: GlobeHemisphereWestIcon },
  { id: "music", labelKey: "iconMusic", component: MusicNotesIcon },
  { id: "star", labelKey: "iconStar", component: StarIcon }
] as const satisfies readonly { id: string; labelKey: MessageKey; component: Icon }[];

export const spaceColorOptions = [
  { id: "purple", labelKey: "colorPurple" },
  { id: "blue", labelKey: "colorBlue" },
  { id: "green", labelKey: "colorGreen" },
  { id: "yellow", labelKey: "colorYellow" },
  { id: "orange", labelKey: "colorOrange" },
  { id: "red", labelKey: "colorRed" },
  { id: "pink", labelKey: "colorPink" },
  { id: "turquoise", labelKey: "colorTurquoise" }
] as const;

export type SpaceIconId = typeof spaceIconOptions[number]["id"];
export type SpaceColor = typeof spaceColorOptions[number]["id"];

export function isSpaceIconId(value: unknown): value is SpaceIconId {
  return typeof value === "string" && spaceIconOptions.some(option => option.id === value);
}

export function defaultSpaceIcon(index: number): SpaceIconId {
  return spaceIconOptions[index % spaceIconOptions.length].id;
}

export function isSpaceColor(value: unknown): value is SpaceColor {
  return typeof value === "string" && spaceColorOptions.some(option => option.id === value);
}

export function SpaceGlyph({ icon, size = 19, className }: { icon?: SpaceIconId; size?: number; className?: string }) {
  const Component = spaceIconOptions.find(option => option.id === icon)?.component || SquaresFourIcon;
  return <Component className={className} size={size} weight="bold" aria-hidden="true" />;
}
