import { useCallback, useEffect, useRef, useState } from "react";
import type { BrowserTab, Space } from "../types";
import type { SpaceColor, SpaceIconId } from "../lib/spaceIcons";
import { defaultSpaceIcon, isSpaceColor, isSpaceIconId, spaceColorOptions } from "../lib/spaceIcons";
import { asSpaceTab, currentTabs } from "../lib/tabs";
import { downloadSpaceBackup, downloadSpacesBackup, readSpacesBackup } from "../lib/spacesBackup";
import { t } from "../lib/i18n";
import { reorderById, reorderSubsetById } from "../lib/reorder";
import { attachPinKeys } from "../lib/tabIdentity";
import { migratePinOrder, orderedPinIds, orderedPins } from "../lib/pinOrder";
import { useUndo } from "./useUndo";

const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const TAB_SPACE_KEY = "spacesSidebar.spaceId";
const WINDOW_SPACES_KEY = "spacesSidebar.windowState";
const canUseSessionValues = !browser.runtime.id.endsWith("@temporary-addon");
type WindowSpaces = { spaces: Omit<Space, "tabs">[]; activeId: string };
type TabAssignment = { spaceId: string; spacePinned: boolean };

function tabAssignment(value: unknown): TabAssignment | undefined {
  if (typeof value === "string") return { spaceId: value, spacePinned: false };
  if (value && typeof value === "object" && "spaceId" in value && typeof value.spaceId === "string") {
    return { spaceId: value.spaceId, spacePinned: "spacePinned" in value && value.spacePinned === true };
  }
  return undefined;
}

function tabAboveOrBelow(closingId: number, space: Space, before: BrowserTab[], live: BrowserTab[]): number | undefined {
  const order = [
    ...orderedPinIds(before, space),
    ...space.tabs.filter(tab => !tab.spacePinned).map(tab => tab.id)
  ];
  const closingIndex = order.indexOf(closingId);
  if (closingIndex < 0) return undefined;
  const liveIds = new Set(live.map(tab => tab.id));
  return order.slice(0, closingIndex).reverse().find(id => liveIds.has(id))
    ?? order.slice(closingIndex + 1).find(id => liveIds.has(id));
}

export function useSpaces() {
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [activeId, setActiveId] = useState("");
  const [tabs, setTabs] = useState<BrowserTab[]>([]);
  const tabsRef = useRef<BrowserTab[]>([]);
  const pinKeysRef = useRef(new Map<number, Promise<string>>());
  const [navigationErrors, setNavigationErrors] = useState<Record<number, string>>({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const undoState = useUndo();
  const spacesRef = useRef<Space[]>([]);
  const activeRef = useRef("");
  const keyRef = useRef("");
  const windowIdRef = useRef<number | null>(null);
  const assignmentsRef = useRef(new Map<number, string>());
  const lastActiveTabRef = useRef<number | null>(null);
  const revisionRef = useRef(0);
  const writeRef = useRef<Promise<void>>(Promise.resolve());
  const suppressReplacementRef = useRef(false);

  const persist = useCallback(async (next: Space[], selected = activeRef.current) => {
    revisionRef.current += 1;
    spacesRef.current = next;
    activeRef.current = selected;
    setSpaces(next);
    setActiveId(selected);
    const windowState: WindowSpaces = {
      spaces: next.map(({ tabs: _tabs, ...space }) => space),
      activeId: selected
    };
    const assignments = next.flatMap(space => space.tabs.map(tab => [tab.id, {
      spaceId: space.id,
      spacePinned: tab.spacePinned === true
    } as TabAssignment] as const));
    const changed = assignments.filter(([tabId, assignment]) =>
      assignmentsRef.current.get(tabId) !== JSON.stringify(assignment));
    for (const [tabId, assignment] of changed) assignmentsRef.current.set(tabId, JSON.stringify(assignment));
    const liveIds = new Set(assignments.map(([tabId]) => tabId));
    for (const tabId of assignmentsRef.current.keys()) if (!liveIds.has(tabId)) assignmentsRef.current.delete(tabId);
    const write = writeRef.current.catch(() => {}).then(async () => {
      await Promise.all([
        browser.storage.local.set({ [keyRef.current]: { spaces: next, activeId: selected } }),
        ...(canUseSessionValues && windowIdRef.current !== null
          ? [browser.sessions.setWindowValue(windowIdRef.current, WINDOW_SPACES_KEY, windowState)] : []),
        ...(canUseSessionValues
          ? changed.map(([tabId, assignment]) => browser.sessions.setTabValue(tabId, TAB_SPACE_KEY, assignment).catch(() => {})) : [])
      ]);
    });
    writeRef.current = write;
    await write;
  }, []);

  const refresh = useCallback(async (): Promise<void> => {
    if (!keyRef.current) return;
    const revision = revisionRef.current;
    const current = await attachPinKeys(await currentTabs(), canUseSessionValues, pinKeysRef.current);
    if (revision !== revisionRef.current) return refresh();
    const live = new Map(current.filter(tab => !tab.pinned).map(tab => [tab.id, tab]));
    let next: Space[] = spacesRef.current.map((space, index) => ({
      ...space,
      pinOrder: migratePinOrder(space.pinOrder, current),
      icon: isSpaceIconId(space.icon) ? space.icon : defaultSpaceIcon(index),
      color: isSpaceColor(space.color) ? space.color : spaceColorOptions[index % spaceColorOptions.length].id,
      tabs: space.tabs.filter(tab => live.has(tab.id)).map(tab => ({
        ...asSpaceTab(live.get(tab.id)!),
        spacePinned: tab.spacePinned
      }))
    }));
    if (!next.length) next = [{ id: makeId(), title: t("primarySpace"), color: spaceColorOptions[0].id, icon: defaultSpaceIcon(0), tabs: [] }];
    const assigned = new Set(next.flatMap(space => space.tabs.map(tab => tab.id)));
    const additions = await Promise.all(current.filter(tab => !tab.pinned && !assigned.has(tab.id)).map(async tab => ({
      tab: asSpaceTab(tab),
      assignment: canUseSessionValues
        ? tabAssignment(await browser.sessions.getTabValue(tab.id, TAB_SPACE_KEY).catch(() => undefined))
        : undefined
    })));
    const selected = next.some(space => space.id === activeRef.current) ? activeRef.current : next[0].id;
    if (additions.length) next = next.map(space => ({
      ...space,
      tabs: [...space.tabs, ...additions.filter(item => item.assignment?.spaceId === space.id ||
        (space.id === selected && !next.some(other => other.id === item.assignment?.spaceId)))
        .map(item => ({ ...item.tab, spacePinned: item.assignment?.spacePinned }))]
    }));
    if (revision !== revisionRef.current) return refresh();
    tabsRef.current = current;
    setTabs(current);
    if (lastActiveTabRef.current === null) lastActiveTabRef.current = current.find(tab => tab.active)?.id ?? null;
    await persist(next, selected);
  }, [persist]);

  const createTabInSpace = useCallback(async (spaceId: string) => {
    const created: BrowserTab = await browser.tabs.create({ windowId: windowIdRef.current, active: true });
    lastActiveTabRef.current = created.id;
    const next = spacesRef.current.map(space => space.id === spaceId
      ? { ...space, tabs: space.tabs.some(tab => tab.id === created.id)
        ? space.tabs : [...space.tabs, asSpaceTab(created)] }
      : space);
    await persist(next, spaceId);
    return created;
  }, [persist]);

  useEffect(() => {
    let cancelled = false;
    let ready = false;
    (async () => {
      const win = await browser.windows.getCurrent();
      if (cancelled) return;
      windowIdRef.current = win.id;
      keyRef.current = `sidebarSpaces:window:${win.id}`;
      const restoredKey = `sidebarSpaces:uiOnlyRestored:${win.id}`;
      const stored = await browser.storage.local.get([keyRef.current, restoredKey, "sidebarSpaces", "activeSidebarSpace"]);
      const saved = stored[keyRef.current];
      const session = canUseSessionValues
        ? await browser.sessions.getWindowValue(win.id, WINDOW_SPACES_KEY) as WindowSpaces | undefined
        : undefined;
      if (cancelled) return;
      const initial: Space[] = session?.spaces?.length
        ? session.spaces.map(space => ({ ...space, tabs: [] }))
        : saved?.spaces || stored.sidebarSpaces || [];
      spacesRef.current = initial;
      activeRef.current = session?.activeId || saved?.activeId || stored.activeSidebarSpace || initial[0]?.id || "";
      if (!stored[restoredKey]) {
        // Restore only tabs tracked by this extension; other add-ons may hide their own tabs.
        const owned = new Set(initial.flatMap(space => space.tabs.map(tab => tab.id)));
        const hidden = (await currentTabs()).filter(tab => tab.hidden && owned.has(tab.id)).map(tab => tab.id);
        if (hidden.length) await browser.tabs.show(hidden);
        await browser.storage.local.set({ [restoredKey]: true });
      }
      await refresh();
      ready = true;
    })().catch(err => setError(String(err))).finally(() => setLoading(false));
    let refreshTimer: ReturnType<typeof setTimeout> | null = null;
    const onChange = () => {
      if (!ready) return;
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        refreshTimer = null;
        refresh().catch(err => setError(String(err)));
      }, 50);
    };
    browser.tabs.onCreated.addListener(onChange);
    browser.tabs.onUpdated.addListener(onChange);
    browser.tabs.onMoved.addListener(onChange);
    const onRemoved = (tabId: number, info: { windowId: number; isWindowClosing: boolean }) => {
      if (!ready || info.isWindowClosing || keyRef.current !== `sidebarSpaces:window:${info.windowId}`) return;
      const wasActive = lastActiveTabRef.current === tabId;
      const before = tabsRef.current;
      const selected = spacesRef.current.find(space => space.tabs.some(tab => tab.id === tabId))
        ?? spacesRef.current.find(space => space.id === activeRef.current);
      const sync = async () => {
        if (!suppressReplacementRef.current && wasActive && selected) {
          const current = await currentTabs();
          const replacementId = tabAboveOrBelow(tabId, selected, before, current);
          if (replacementId !== undefined) {
            lastActiveTabRef.current = replacementId;
            await browser.tabs.update(replacementId, { active: true });
          } else {
            await createTabInSpace(selected.id);
          }
        }
        if (!suppressReplacementRef.current) await refresh();
      };
      sync().catch(err => setError(String(err)));
    };
    browser.tabs.onRemoved.addListener(onRemoved);
    const onActivated = ({ tabId, windowId }: { tabId: number; windowId: number }) => {
      if (!ready || keyRef.current !== `sidebarSpaces:window:${windowId}`) return;
      const previousId = lastActiveTabRef.current;
      const selectedAtActivation = activeRef.current;
      const sync = async () => {
        // A close can activate a neighboring tab before onRemoved arrives.
        await new Promise(resolve => setTimeout(resolve, 30));
        if (cancelled || activeRef.current !== selectedAtActivation) return;
        const current = await currentTabs();
        if (!current.some(tab => tab.id === tabId && tab.active) ||
          (previousId !== null && !current.some(tab => tab.id === previousId))) return;
        lastActiveTabRef.current = tabId;
        const owner = spacesRef.current.find(space => space.tabs.some(tab => tab.id === tabId));
        if (owner && owner.id !== activeRef.current) await persist(spacesRef.current, owner.id);
        await refresh();
      };
      sync().catch(err => setError(String(err)));
    };
    browser.tabs.onActivated.addListener(onActivated);
    return () => {
      cancelled = true;
      browser.tabs.onCreated.removeListener(onChange);
      browser.tabs.onUpdated.removeListener(onChange);
      browser.tabs.onMoved.removeListener(onChange);
      browser.tabs.onRemoved.removeListener(onRemoved);
      browser.tabs.onActivated.removeListener(onActivated);
      if (refreshTimer) clearTimeout(refreshTimer);
    };
  }, [createTabInSpace, persist, refresh]);

  useEffect(() => {
    let disposed = false;
    const onNavigationState = (message: { type?: string; tabId?: number; error?: string | null }) => {
      if (message.type !== "tab-navigation-state" || message.tabId === undefined) return;
      setNavigationErrors(previous => {
        const next = { ...previous };
        if (message.error) next[message.tabId!] = message.error;
        else delete next[message.tabId!];
        return next;
      });
    };
    browser.runtime.onMessage.addListener(onNavigationState);
    browser.runtime.sendMessage({ type: "get-tab-navigation-errors" })
      .then((errors: Record<number, string> | undefined) => {
        if (!disposed && errors) setNavigationErrors(errors);
      }).catch(() => {});
    return () => { disposed = true; browser.runtime.onMessage.removeListener(onNavigationState); };
  }, []);

  async function showSpace(space: Space) {
    setError("");
    try {
      if (space.id !== activeRef.current) await persist(spacesRef.current, space.id);
    } catch (err) { setError(t("cannotSwitchSpace", String(err))); }
  }

  async function createSpace(name: string, icon: SpaceIconId, color: SpaceColor) {
    try {
      const title = name.trim() || t("spaceNamed", spacesRef.current.length + 1);
      const space: Space = { id: makeId(), title, color, icon, tabs: [] };
      await persist([...spacesRef.current, space], space.id);
    } catch (err) { setError(t("cannotCreateSpace", String(err))); }
  }

  async function updateSpace(id: string, name: string, icon: SpaceIconId, color: SpaceColor) {
    try {
      const next = spacesRef.current.map(space => space.id === id
        ? { ...space, title: name.trim() || space.title, icon, color } : space);
      await persist(next);
    } catch (err) { setError(t("cannotUpdateSpace", String(err))); }
  }

  async function deleteSpace(id: string) {
    try {
      const previousSpaces = spacesRef.current;
      const previousActive = activeRef.current;
      if (previousSpaces.length <= 1) return;
      const index = previousSpaces.findIndex(space => space.id === id);
      if (index < 0) return;
      const destination = previousSpaces[index - 1] || previousSpaces[index + 1];
      const source = previousSpaces[index];
      const next = previousSpaces.filter(space => space.id !== id).map(space => space.id === destination.id
        ? { ...space, tabs: [...space.tabs, ...source.tabs.filter(sourceTab => !space.tabs.some(tab => tab.id === sourceTab.id))] }
        : space);
      const selected = activeRef.current === id ? destination.id : activeRef.current;
      await persist(next, selected);
      undoState.offer(t("spaceDeleted"), async () => { await persist(previousSpaces, previousActive); });
    } catch (err) { setError(String(err)); }
  }

  async function duplicateSpace(id: string) {
    try {
      const source = spacesRef.current.find(space => space.id === id);
      if (!source) return;
      const createdIds: number[] = [];
      const duplicatedTabs = [];
      try {
        for (const item of source.tabs) {
          const duplicated = await browser.tabs.duplicate(item.id, { active: false });
          createdIds.push(duplicated.id);
          duplicatedTabs.push({ ...asSpaceTab(duplicated), spacePinned: item.spacePinned });
        }
      } catch (error) {
        if (createdIds.length) await browser.tabs.remove(createdIds).catch(() => {});
        throw error;
      }
      const duplicate: Space = {
        id: makeId(), title: `${source.title} ${t("copySuffix")}`,
        color: source.color, icon: source.icon, tabs: duplicatedTabs
      };
      const previousSpaces = spacesRef.current;
      await persist([...previousSpaces, duplicate], duplicate.id);
      await refresh();
      undoState.offer(t("spaceDuplicated"), async () => {
        await browser.tabs.remove(createdIds).catch(() => {});
        await persist(previousSpaces, activeRef.current);
        await refresh();
      });
    } catch (err) { setError(String(err)); }
  }

  async function closeSpaceTabs(id: string) {
    try {
      const source = spacesRef.current.find(space => space.id === id);
      if (!source) return;
      const current = await currentTabs();
      const ids = new Set(source.tabs.map(tab => tab.id));
      const closeIds = current.filter(tab => ids.has(tab.id)).map(tab => tab.id);
      if (!closeIds.length) return;
      const nonPinned = current.filter(tab => !tab.pinned);
      if (!current.some(tab => tab.pinned) && closeIds.length === nonPinned.length) {
        await browser.tabs.create({ active: false });
      }
      const previousSpaces = spacesRef.current;
      const previousActive = activeRef.current;
      suppressReplacementRef.current = true;
      try { await browser.tabs.remove(closeIds); }
      finally { suppressReplacementRef.current = false; }
      await refresh();
      undoState.offer(t("spaceTabsClosed"), async () => {
        const currentSource = spacesRef.current.find(space => space.id === id);
        const currentIds = currentSource?.tabs.map(tab => tab.id) || [];
        if (currentIds.length) await browser.tabs.remove(currentIds).catch(() => {});
        const restoredTabs: Space["tabs"] = [];
        for (const item of source.tabs) {
          const options = item.url && !/^about:newtab$/i.test(item.url) ? { url: item.url, active: false } : { active: false };
          const restored = await browser.tabs.create(options);
          restoredTabs.push({ ...asSpaceTab(restored), spacePinned: item.spacePinned });
        }
        const restoredSpaces = previousSpaces.map(space => space.id === id ? { ...space, tabs: restoredTabs } : space);
        await persist(restoredSpaces, previousActive);
        await refresh();
      });
    } catch (err) { setError(String(err)); }
  }

  async function reorderSpaces(sourceId: string, targetId: string) {
    try {
      const next = reorderById(spacesRef.current, sourceId, targetId);
      if (next !== spacesRef.current) await persist(next);
    } catch (err) { setError(String(err)); }
  }

  async function reorderSpaceTabs(sourceId: number, targetId: number, pinned: boolean) {
    try {
      const selected = activeRef.current;
      const next = spacesRef.current.map(space => space.id === selected
        ? { ...space, tabs: reorderSubsetById(space.tabs, tab => Boolean(tab.spacePinned) === pinned, sourceId, targetId) }
        : space);
      await persist(next);
    } catch (err) { setError(String(err)); }
  }

  async function reorderPins(sourceId: number, targetId: number) {
    try {
      const selected = spacesRef.current.find(space => space.id === activeRef.current);
      if (!selected) return;
      const ordered = orderedPins(tabsRef.current, selected);
      if (!ordered.some(tab => tab.id === sourceId) || !ordered.some(tab => tab.id === targetId)) return;
      const nextOrder = reorderById(ordered, sourceId, targetId).map(tab => tab.pinKey ?? String(tab.id));
      await persist(spacesRef.current.map(space => space.id === selected.id
        ? { ...space, pinOrder: nextOrder } : space));
    } catch (err) { setError(String(err)); }
  }

  async function moveTabToSpace(tabId: number, destination: string) {
    try {
      if (!spacesRef.current.some(space => space.id === destination)) return;
      const tab = (await currentTabs()).find(item => item.id === tabId);
      if (!tab || tab.pinned) return;
      const previous = spacesRef.current.flatMap(space => space.tabs).find(item => item.id === tabId);
      const previousSpaces = spacesRef.current;
      const previousActive = activeRef.current;
      if (!previous || spacesRef.current.find(space => space.tabs.some(item => item.id === tabId))?.id === destination) return;
      const next = spacesRef.current.map(space => ({
        ...space,
        tabs: space.id === destination
          ? [...space.tabs.filter(item => item.id !== tabId), { ...asSpaceTab(tab), spacePinned: previous.spacePinned }]
          : space.tabs.filter(item => item.id !== tabId)
      }));
      await persist(next, tab.active ? destination : activeRef.current);
      await refresh();
      undoState.offer(t("tabMoved"), async () => {
        await persist(previousSpaces, previousActive);
        await refresh();
      });
    } catch (err) { setError(String(err)); }
  }

  async function setSpacePinned(tabId: number, pinned: boolean) {
    try {
      const selected = activeRef.current;
      const space = spacesRef.current.find(item => item.id === selected);
      if (!space?.tabs.some(tab => tab.id === tabId)) return;
      const previousSpaces = spacesRef.current;
      const next = spacesRef.current.map(item => item.id === selected
        ? { ...item, tabs: item.tabs.map(tab => tab.id === tabId ? { ...tab, spacePinned: pinned } : tab) }
        : item);
      await persist(next);
      undoState.offer(pinned ? t("tabPinned") : t("tabUnpinned"), async () => {
        await persist(previousSpaces);
      });
    } catch (err) { setError(String(err)); }
  }

  async function unpinGlobalTab(tabId: number) {
    try {
      const previousSpaces = spacesRef.current;
      await browser.tabs.update(tabId, { pinned: false });
      await refresh();
      undoState.offer(t("tabUnpinned"), async () => {
        await browser.tabs.update(tabId, { pinned: true });
        await persist(previousSpaces);
        await refresh();
      });
    } catch (err) { setError(String(err)); }
  }

  function exportSpaces() {
    downloadSpacesBackup(spacesRef.current, activeRef.current);
  }

  function exportCurrentSpace(space: Space) {
    downloadSpaceBackup(space);
  }

  async function importSpaces(file: File) {
    try {
      const backup = await readSpacesBackup(file, await currentTabs());
      await persist(backup.spaces, backup.activeId);
      await refresh();
      setError("");
    } catch (err) { setError(t("cannotImportSpaces", String(err))); }
  }

  async function newTab(cookieStoreId?: string, spaceId?: string) {
    const previousId = activeRef.current;
    let selectedForCreation = false;
    let tabCreated = false;
    try {
      const destination = spacesRef.current.find(space => space.id === spaceId)
        || spacesRef.current.find(space => space.id === activeRef.current)
        || spacesRef.current[0];
      if (destination && destination.id !== activeRef.current) {
        selectedForCreation = true;
        await persist(spacesRef.current, destination.id);
      }
      const created: BrowserTab = await browser.tabs.create(cookieStoreId ? { cookieStoreId } : {});
      tabCreated = true;
      lastActiveTabRef.current = created.id;
      if (destination) {
        const next = spacesRef.current.map(space => ({
          ...space,
          tabs: space.id === destination.id
            ? [...space.tabs.filter(tab => tab.id !== created.id), asSpaceTab(created)]
            : space.tabs.filter(tab => tab.id !== created.id)
        }));
        await persist(next, destination.id);
      }
      await refresh();
    } catch (err) {
      if (selectedForCreation && !tabCreated) await persist(spacesRef.current, previousId).catch(() => {});
      setError(t("cannotCreateTab", String(err)));
    }
  }

  async function closeTab(id: number) {
    try {
      const current = await currentTabs();
      const previousSpaces = spacesRef.current;
      const previousActive = activeRef.current;
      const closing = current.find(tab => tab.id === id);
      const selected = spacesRef.current.find(space => space.tabs.some(tab => tab.id === id))
        ?? spacesRef.current.find(space => space.id === activeRef.current);
      if (closing?.active && selected) {
        const replacementId = tabAboveOrBelow(id, selected, current, current.filter(tab => tab.id !== id));
        if (replacementId !== undefined) {
          lastActiveTabRef.current = replacementId;
          await browser.tabs.update(replacementId, { active: true });
        } else {
          await createTabInSpace(selected.id);
        }
      }
      await browser.tabs.remove(id);
      await refresh();
      const recent: Array<{ tab?: { windowId?: number; sessionId?: string; url?: string } }> =
        await browser.sessions.getRecentlyClosed({ maxResults: 25 }).catch(() => []);
      const closed = recent.find(item => item.tab?.windowId === windowIdRef.current && item.tab?.url === closing?.url);
      undoState.offer(t("tabClosed"), async () => {
        if (closed?.tab?.sessionId) await browser.sessions.restore(closed.tab.sessionId);
        else if (closing?.url) await browser.tabs.create({ url: closing.url, active: false });
        await persist(previousSpaces, previousActive);
        await refresh();
      });
    }
    catch (err) { setError(String(err)); }
  }

  async function activateTab(id: number) {
    try { await browser.tabs.update(id, { active: true }); }
    catch (err) { setError(String(err)); }
  }

  async function reopenClosedTab() {
    try {
      const recent: Array<{ tab?: { windowId?: number; sessionId?: string } }> =
        await browser.sessions.getRecentlyClosed({ maxResults: 25 });
      const closed = recent.find(item => item.tab?.windowId === windowIdRef.current && item.tab.sessionId);
      if (!closed?.tab?.sessionId) return;
      await browser.sessions.restore(closed.tab.sessionId);
      await refresh();
    } catch (err) { setError(String(err)); }
  }

  async function openSearchResult(tabId: number, spaceId?: string) {
    try {
      if (spaceId && spaceId !== activeRef.current && spacesRef.current.some(space => space.id === spaceId)) {
        await persist(spacesRef.current, spaceId);
      }
      await browser.tabs.update(tabId, { active: true });
    } catch (err) { setError(String(err)); }
  }

  async function unmuteTab(id: number) {
    try {
      await browser.tabs.update(id, { muted: false });
      await refresh();
    } catch (err) { setError(String(err)); }
  }

  async function menuAction(action: string, tab: BrowserTab) {
    try {
      if (action === "close") { await closeTab(tab.id); return; }
      if (action === "reload") await browser.tabs.reload(tab.id);
      if (action === "duplicate") await browser.tabs.duplicate(tab.id);
      if (action === "pin") {
        const previousSpaces = spacesRef.current;
        const live = (await currentTabs()).find(item => item.id === tab.id);
        if (!live) return;
        await browser.tabs.update(tab.id, { pinned: !live.pinned });
        await refresh();
        undoState.offer(live.pinned ? t("tabUnpinned") : t("tabPinned"), async () => {
          await browser.tabs.update(tab.id, { pinned: live.pinned });
          await persist(previousSpaces);
          await refresh();
        });
        return;
      }
      if (action === "pin-space") {
        const next = spacesRef.current.map(space => space.id === activeRef.current
          ? { ...space, tabs: space.tabs.map(item => item.id === tab.id
            ? { ...item, spacePinned: !item.spacePinned } : item) }
          : space);
        await persist(next);
      }
      if (action === "mute") {
        const live = (await currentTabs()).find(item => item.id === tab.id);
        if (!live) return;
        await browser.tabs.update(tab.id, { muted: !live.mutedInfo?.muted });
      }
      if (action === "bookmark") {
        const matches: Array<{ id: string }> = await browser.bookmarks.search({ url: tab.url });
        if (matches.length) await Promise.all(matches.map(item => browser.bookmarks.remove(item.id)));
        else await browser.bookmarks.create({ title: tab.title, url: tab.url });
        undoState.offer(matches.length ? t("bookmarkRemoved") : t("bookmarkAdded"), async () => {
          const current: Array<{ id: string }> = await browser.bookmarks.search({ url: tab.url });
          if (matches.length) {
            if (!current.length) await browser.bookmarks.create({ title: tab.title, url: tab.url });
          } else {
            await Promise.all(current.map(item => browser.bookmarks.remove(item.id)));
          }
        });
        return;
      }
      if (action.startsWith("container:")) {
        if (!/^https?:\/\//i.test(tab.url)) throw new Error(t("cannotOpenInContainer"));
        await browser.tabs.create({ url: tab.url, cookieStoreId: action.slice(10) });
      }
      if (action.startsWith("move:")) { await moveTabToSpace(tab.id, action.slice(5)); return; }
      await refresh();
    } catch (err) { setError(String(err)); }
  }

  const activeSpace = spaces.find(space => space.id === activeId);
  const pinned = activeSpace ? orderedPins(tabs, activeSpace) : [];
  const visibleTabs = (activeSpace?.tabs || [])
    .filter(item => !item.spacePinned)
    .map(item => tabs.find(tab => tab.id === item.id))
    .filter((tab): tab is BrowserTab => !!tab);
  return { spaces, activeId, tabs, pinned, visibleTabs, navigationErrors, error, setError, loading,
    undoNotice: undoState.notice, undo: undoState.undo, dismissUndo: undoState.clear,
    showSpace, createSpace, updateSpace, deleteSpace, duplicateSpace, closeSpaceTabs, reorderSpaces, reorderSpaceTabs, reorderPins,
    moveTabToSpace, setSpacePinned, unpinGlobalTab,
    exportSpaces, exportCurrentSpace, importSpaces, newTab, closeTab, unmuteTab, activateTab, openSearchResult, reopenClosedTab, menuAction };
}
