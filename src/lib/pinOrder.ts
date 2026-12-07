import type { BrowserTab, Space } from "../types";

export function migratePinOrder(order: Space["pinOrder"], tabs: BrowserTab[]): Space["pinOrder"] {
  if (!order) return undefined;
  const pinKeys = new Map(tabs.map(tab => [tab.id, tab.pinKey ?? String(tab.id)]));
  return order.map(value => {
    const oldId = typeof value === "number" ? value : /^\d+$/.test(value) ? Number(value) : null;
    return oldId === null ? value : pinKeys.get(oldId) ?? value;
  });
}

export function orderedPinIds(tabs: BrowserTab[], space: Space): number[] {
  const global = tabs.filter(tab => tab.pinned).map(tab => tab.id);
  const globalIds = new Set(global);
  const pins = [...global, ...space.tabs.filter(item => item.spacePinned && !globalIds.has(item.id)).map(item => item.id)];
  if (!space.pinOrder?.length) return pins;
  const positions = new Map(space.pinOrder.map((id, index) => [id, index]));
  const keys = new Map(tabs.map(tab => [tab.id, tab.pinKey ?? String(tab.id)]));
  const position = (id: number) => positions.get(keys.get(id) ?? String(id)) ?? positions.get(id) ?? Infinity;
  return pins.sort((a, b) => position(a) - position(b));
}

export function orderedPins(tabs: BrowserTab[], space: Space): BrowserTab[] {
  const byId = new Map(tabs.map(tab => [tab.id, tab]));
  return orderedPinIds(tabs, space)
    .map(id => byId.get(id))
    .filter((tab): tab is BrowserTab => !!tab);
}
