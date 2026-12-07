import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useAnimatedPresence } from "../hooks/useAnimatedPresence";

type TooltipProps = { label: string; children: ReactNode; placement?: "right" | "top" | "bottom"; fill?: boolean; className?: string };
type TooltipPosition = { left: number; top: number; side: "right" | "left" | "top" | "bottom" };

export function Tooltip({ label, children, placement = "right", fill = false, className = "" }: TooltipProps) {
  const anchorRef = useRef<HTMLSpanElement>(null);
  const tooltipId = useId();
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const presence = useAnimatedPresence<TooltipPosition>();
  const [position, setPosition] = useState<TooltipPosition | null>(null);

  function updatePosition() {
    const rect = anchorRef.current?.getBoundingClientRect();
    if (!rect) return;
    const gap = 8;
    if (placement === "top") {
      setPosition({ left: rect.left + rect.width / 2, top: rect.top - gap, side: "top" });
      return;
    }
    if (placement === "bottom") {
      setPosition({ left: rect.left + rect.width / 2, top: rect.bottom + gap, side: "bottom" });
      return;
    }
    setPosition(window.innerWidth - rect.right >= 150
      ? { left: rect.right + gap, top: rect.top + rect.height / 2, side: "right" }
      : { left: rect.left - gap, top: rect.top + rect.height / 2, side: "left" });
  }

  function open() {
    if (openTimer.current) clearTimeout(openTimer.current);
    openTimer.current = setTimeout(() => {
      updatePosition();
      presence.show({ left: 0, top: 0, side: placement });
      openTimer.current = null;
    }, 280);
  }

  function close() {
    if (openTimer.current) clearTimeout(openTimer.current);
    openTimer.current = null;
    presence.hide();
  }

  useEffect(() => {
    if (!presence.value) return;
    updatePosition();
    const update = () => updatePosition();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [presence.value]);

  useEffect(() => () => { if (openTimer.current) clearTimeout(openTimer.current); }, []);

  return <>
    <span ref={anchorRef} className={`tooltip-anchor ${fill ? "tooltip-anchor-fill" : ""} ${className}`} onMouseEnter={open} onMouseLeave={close} onFocus={open} onBlur={close}>
      {children}
    </span>
    {presence.value && position && createPortal(
      <span id={tooltipId} className={`app-tooltip app-tooltip-${position.side}`}
        data-state={presence.closing ? "closed" : "open"} data-side={position.side}
        role="tooltip" style={{ left: position.left, top: position.top }}>
        {label}<span className="app-tooltip-arrow" aria-hidden="true" />
      </span>, document.body
    )}
  </>;
}
