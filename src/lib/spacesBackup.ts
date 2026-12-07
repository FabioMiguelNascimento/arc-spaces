import type { BrowserTab, Space } from "../types";
import { defaultSpaceIcon, isSpaceColor, isSpaceIconId, spaceColorOptions } from "./spaceIcons";
import { asSpaceTab } from "./tabs";
import { t } from "./i18n";

type SpacesBackup = { version: 1; spaces: Space[]; activeId: string };

export function downloadSpacesBackup(spaces: Space[], activeId: string) {
  const backup: SpacesBackup = { version: 1, spaces, activeId };
  const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "spaces-sidebar-backup.json";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadSpaceBackup(space: Space) {
  downloadSpacesBackup([space], space.id);
}

export async function readSpacesBackup(file: File, currentTabs: BrowserTab[]) {
  const backup: unknown = JSON.parse(await file.text());
  if (!backup || typeof backup !== "object" || !("version" in backup) || backup.version !== 1 ||
    !("spaces" in backup) || !Array.isArray(backup.spaces) ||
    !("activeId" in backup) || typeof backup.activeId !== "string") {
    throw new Error(t("invalidBackup"));
  }

  const savedSpaces = backup.spaces as unknown[];
  if (savedSpaces.some(space => !space || typeof space !== "object" ||
    !("id" in space) || typeof space.id !== "string" ||
    !("title" in space) || typeof space.title !== "string" ||
    !("color" in space) || typeof space.color !== "string" ||
    !("tabs" in space) || !Array.isArray(space.tabs))) {
    throw new Error(t("invalidBackup"));
  }

  const used = new Set<number>();
  const available = currentTabs.filter(tab => !tab.pinned);
  const spaces: Space[] = savedSpaces.map((raw, index) => {
    const saved = raw as Space;
    const restoredIds = new Map<number, number>();
    const tabs = saved.tabs.flatMap(item => {
      if (!item || typeof item.id !== "number" || typeof item.url !== "string") return [];
      const live = available.find(tab => !used.has(tab.id) && tab.id === item.id && tab.url === item.url)
        || available.find(tab => !used.has(tab.id) && tab.url === item.url && tab.title === item.title);
      if (!live) return [];
      used.add(live.id);
      restoredIds.set(item.id, live.id);
      return [{ ...asSpaceTab(live), spacePinned: item.spacePinned === true }];
    });
    return {
      id: saved.id,
      title: saved.title,
      color: isSpaceColor(saved.color) ? saved.color : spaceColorOptions[index % spaceColorOptions.length].id,
      icon: isSpaceIconId(saved.icon) ? saved.icon : defaultSpaceIcon(index),
      pinOrder: Array.isArray(saved.pinOrder) ? saved.pinOrder.flatMap<string | number>(id => {
        if (typeof id === "string" && !/^\d+$/.test(id)) return [id];
        if (typeof id !== "number" && typeof id !== "string") return [];
        const oldId = Number(id);
        const restored = restoredIds.get(oldId) ?? (currentTabs.some(tab => tab.pinned && tab.id === oldId) ? oldId : undefined);
        return restored === undefined ? [] : [restored];
      }) : undefined,
      tabs
    };
  });
  if (!spaces.length || new Set(spaces.map(space => space.id)).size !== spaces.length) {
    throw new Error(t("invalidBackup"));
  }
  return { spaces, activeId: spaces.some(space => space.id === backup.activeId) ? backup.activeId : spaces[0].id };
}
