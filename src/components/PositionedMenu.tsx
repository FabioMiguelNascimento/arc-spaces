import { useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { MenuPosition } from "../types";

export function PositionedMenu({ position, closing, className = "", children }: {
  position: MenuPosition; closing: boolean; className?: string; children: ReactNode;
}) {
  const element = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState({ left: 4, top: 4, maxHeight: 380 });

  useLayoutEffect(() => {
    const menu = element.current;
    if (!menu) return;
    const update = () => {
      const margin = 4;
      const gap = 8;
      const width = menu.offsetWidth;
      const desiredHeight = Math.min(menu.scrollHeight, 380);
      const belowSpace = Math.max(0, window.innerHeight - position.triggerBottom - gap - margin);
      const aboveSpace = Math.max(0, position.triggerTop - gap - margin);
      const openBelow = belowSpace >= desiredHeight || belowSpace >= aboveSpace;
      const maxHeight = Math.max(24, Math.min(380, openBelow ? belowSpace : aboveSpace));
      const height = Math.min(menu.scrollHeight, maxHeight);
      const top = Math.max(margin, Math.min(openBelow
        ? position.triggerBottom + gap
        : position.triggerTop - gap - height, window.innerHeight - height - margin));
      const right = position.x + gap;
      const left = Math.max(margin, Math.min(
        right + width <= window.innerWidth - margin ? right : position.x - width - gap,
        window.innerWidth - width - margin));
      setPlace(previous => previous.left === left && previous.top === top && previous.maxHeight === maxHeight
        ? previous : { left, top, maxHeight });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(menu);
    window.addEventListener("resize", update);
    return () => { observer.disconnect(); window.removeEventListener("resize", update); };
  }, [position.x, position.y, position.triggerTop, position.triggerBottom]);

  return <div ref={element} className={`context-menu ${className} ${closing ? "closing" : ""}`}
    style={place} onClick={event => event.stopPropagation()} role="menu">{children}</div>;
}
