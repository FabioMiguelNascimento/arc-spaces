import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  DndContext, DragOverlay, KeyboardSensor, PointerSensor, pointerWithin, rectIntersection,
  useSensor, useSensors
} from "@dnd-kit/core";
import type { Active, CollisionDetection, DragEndEvent, Over } from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { createPortal } from "react-dom";
import { dragData } from "../lib/dragIds";
import { t } from "../lib/i18n";
import { MOTION_MS } from "../lib/motion";
import { SidebarDragPreview } from "./SidebarDragPreview";
import type { DragPreviewData } from "./SidebarDragPreview";
import { SuckingTabContext, TabSuction } from "./TabSuction";
import type { Suction } from "./TabSuction";

const collisions: CollisionDetection = args => {
  const underPointer = pointerWithin(args);
  return underPointer.length ? underPointer : rectIntersection(args);
};

function dragLabel(item: Active | Over) {
  const label = item.data.current?.label;
  return typeof label === "string" && label ? label : String(item.id);
}

export function SidebarDragProvider({ children, onStart, reorderSpaces, reorderSpaceTabs,
  reorderPins, moveTabToSpace, setSpacePinned, unpinGlobalTab, activeSpaceId }: {
  children: ReactNode; onStart: () => void;
  activeSpaceId: string;
  reorderSpaces: (sourceId: string, targetId: string) => Promise<void>;
  reorderSpaceTabs: (sourceId: number, targetId: number, pinned: boolean) => Promise<void>;
  reorderPins: (sourceId: number, targetId: number) => Promise<void>;
  moveTabToSpace: (tabId: number, destination: string) => Promise<void>;
  setSpacePinned: (tabId: number, pinned: boolean) => Promise<void>;
  unpinGlobalTab: (tabId: number) => Promise<void>;
}) {
  const [suction, setSuction] = useState<Suction | null>(null);
  const [activeDrag, setActiveDrag] = useState<DragPreviewData | null>(null);
  const suctionRef = useRef<Suction | null>(null);
  const moveRef = useRef(moveTabToSpace);
  moveRef.current = moveTabToSpace;
  useEffect(() => {
    document.body.classList.toggle("sidebar-drag-active", activeDrag !== null);
    return () => document.body.classList.remove("sidebar-drag-active");
  }, [activeDrag]);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => {
    if (!suction) return;
    let cancelled = false;
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : MOTION_MS;
    const timer = window.setTimeout(() => {
      void moveRef.current(suction.tabId, suction.destination).finally(() => {
        if (cancelled) return;
        window.setTimeout(() => {
          if (cancelled) return;
          suctionRef.current = null;
          setSuction(null);
        }, duration ? MOTION_MS : 0);
      });
    }, duration);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [suction]);

  function onDragEnd(event: DragEndEvent) {
    setActiveDrag(null);
    const source = dragData(event.active.data.current);
    const target = dragData(event.over?.data.current);
    if (!source || !target || event.active.id === event.over?.id) return;

    if (source.kind === "space" && target.kind === "space") {
      void reorderSpaces(source.spaceId, target.spaceId);
    } else if (source.kind === "tab" && target.kind === "tab") {
      void reorderSpaceTabs(source.tabId, target.tabId, false);
    } else if ((source.kind === "pin-space" || source.kind === "pin-global") &&
      (target.kind === "pin-space" || target.kind === "pin-global")) {
      void reorderPins(source.tabId, target.tabId);
    } else if ((source.kind === "tab" || source.kind === "pin-space") && target.kind === "space") {
      if (target.spaceId === activeSpaceId) return;
      if (suctionRef.current) { void moveTabToSpace(source.tabId, target.spaceId); return; }
      const sourceRect = event.active.rect.current.translated || event.active.rect.current.initial;
      if (!sourceRect || !event.over) { void moveTabToSpace(source.tabId, target.spaceId); return; }
      const next: Suction = {
        tabId: source.tabId, destination: target.spaceId,
        label: typeof event.active.data.current?.label === "string" ? event.active.data.current.label : t("newTab"),
        favIconUrl: typeof event.active.data.current?.favIconUrl === "string" ? event.active.data.current.favIconUrl : undefined,
        muted: event.active.data.current?.muted === true,
        pinned: source.kind === "pin-space", source: sourceRect, target: event.over.rect
      };
      suctionRef.current = next;
      setSuction(next);
    } else if (source.kind === "tab" && (target.kind === "pin-global" || target.kind === "pin-space" || target.kind === "pin-zone")) {
      void setSpacePinned(source.tabId, true);
    } else if (source.kind === "pin-space" && (target.kind === "tab" || target.kind === "tab-zone")) {
      void setSpacePinned(source.tabId, false);
    } else if (source.kind === "pin-global" && (target.kind === "tab" || target.kind === "tab-zone")) {
      void unpinGlobalTab(source.tabId);
    }
  }

  return <DndContext sensors={sensors} collisionDetection={collisions}
    onDragStart={event => { onStart(); setActiveDrag(event.active.data.current as DragPreviewData); }}
    onDragCancel={() => setActiveDrag(null)} onDragEnd={onDragEnd}
    accessibility={{
      screenReaderInstructions: { draggable: t("dragInstructions") },
      announcements: {
        onDragStart: ({ active }) => t("dragPickedUp", dragLabel(active)),
        onDragOver: ({ active, over }) => over ? t("dragOver", dragLabel(active), dragLabel(over)) : undefined,
        onDragEnd: ({ active, over }) => over ? t("dragDropped", dragLabel(active), dragLabel(over)) : t("dragCanceled"),
        onDragCancel: () => t("dragCanceled")
      }
    }}>
    <SuckingTabContext.Provider value={suction?.tabId ?? null}>{children}</SuckingTabContext.Provider>
    {createPortal(<DragOverlay dropAnimation={null} zIndex={100} style={{ pointerEvents: "none" }}>
      {activeDrag && <SidebarDragPreview item={activeDrag} />}
    </DragOverlay>, document.body)}
    {suction && <TabSuction suction={suction} />}
  </DndContext>;
}
