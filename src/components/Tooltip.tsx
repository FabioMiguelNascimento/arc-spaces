import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useAnimatedPresence } from "../hooks/useAnimatedPresence";

type TooltipProps = { label: string; children: ReactNode; placement?: "right" | "top" | "bottom"; fill?: boolean; className?: string };
type TooltipPosition = { left: number; top: number; side: "right" | "left" | "top" | "bottom" };

export function Tooltip({ label, children, placement = "right", fill = false, className = "" }: TooltipProps) {
  const anchorRef = useRef<HTMLSpanElement>(null);
  const tooltipRef = useRef<HTMLSpanElement>(null);
  const tooltipId = useId();
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const presence = useAnimatedPresence<TooltipPosition>();
  const [position, setPosition] = useState<TooltipPosition | null>(null);

  function updatePosition() {
    const rect = anchorRef.current?.getBoundingClientRect();
    if (!rect) return;
    const gap = 8;
    const tooltip = tooltipRef.current;
    const width = tooltip?.offsetWidth || 0;
    const height = tooltip?.offsetHeight || 0;
    const maxLeft = Math.max(8, window.innerWidth - width - 8);
    const maxTop = Math.max(8, window.innerHeight - height - 8);
    const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
    let side: TooltipPosition["side"] = placement;
    let left = clamp(rect.left + rect.width / 2 - width / 2, 8, maxLeft);
    let top = rect.top - gap - height;

    if (placement === "bottom") {
      top = rect.bottom + gap;
      if (top + height > window.innerHeight - 8 && rect.top - gap - height >= 8) {
        side = "top";
        top = rect.top - gap - height;
      }
    } else if (placement === "top") {
      if (top < 8 && rect.bottom + gap + height <= window.innerHeight - 8) {
        side = "bottom";
        top = rect.bottom + gap;
      }
    } else {
      const canFitRight = rect.right + gap + width <= window.innerWidth - 8;
      const canFitLeft = rect.left - gap - width >= 8;
      if (canFitRight || !canFitLeft) {
        side = "right";
        left = canFitRight ? rect.right + gap : clamp(rect.right + gap, 8, maxLeft);
      } else {
        side = "left";
        left = rect.left - gap - width;
      }
      top = clamp(rect.top + rect.height / 2 - height / 2, 8, maxTop);
    }

    const next = { left, top: clamp(top, 8, maxTop), side } as TooltipPosition;
    setPosition(previous => previous && previous.left === next.left && previous.top === next.top && previous.side === next.side ? previous : next);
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
    const frame = requestAnimationFrame(updatePosition);
    const update = () => updatePosition();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      cancelAnimationFrame(frame);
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
      <span ref={tooltipRef} id={tooltipId} className={`app-tooltip app-tooltip-${position.side}`}
        data-state={presence.closing ? "closed" : "open"} data-side={position.side}
        role="tooltip" style={{ left: position.left, top: position.top }}>
        {label}<span className="app-tooltip-arrow" aria-hidden="true" />
      </span>, document.body
    )}
  </>;
}
