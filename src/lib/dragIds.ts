export type SidebarDragData =
  | { kind: "tab" | "pin-global" | "pin-space"; tabId: number }
  | { kind: "space"; spaceId: string }
  | { kind: "pin-zone" | "tab-zone" };

export const tabDragId = (id: number) => `tab:${id}`;
export const globalPinDragId = (id: number) => `pin-global:${id}`;
export const spacePinDragId = (id: number) => `pin-space:${id}`;
export const spaceDragId = (id: string) => `space:${id}`;

export function dragData(value: unknown): SidebarDragData | null {
  if (!value || typeof value !== "object" || !("kind" in value)) return null;
  if ((value.kind === "tab" || value.kind === "pin-global" || value.kind === "pin-space") &&
    "tabId" in value && typeof value.tabId === "number") return value as SidebarDragData;
  if (value.kind === "space" && "spaceId" in value && typeof value.spaceId === "string") {
    return value as SidebarDragData;
  }
  if (value.kind === "pin-zone" || value.kind === "tab-zone") return value as SidebarDragData;
  return null;
}
