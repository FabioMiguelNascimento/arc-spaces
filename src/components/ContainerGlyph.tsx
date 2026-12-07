import type { CSSProperties } from "react";
import type { ContainerIdentity } from "../types";

export function ContainerGlyph({ container }: { container: ContainerIdentity }) {
  const icon = container.iconUrl ? `url("${container.iconUrl}")` : undefined;
  const style: CSSProperties = {
    "--container-color": container.colorCode || "currentColor",
    maskImage: icon,
    WebkitMaskImage: icon
  } as CSSProperties;
  return <span className={`container-glyph ${icon ? "has-icon" : ""}`} style={style} aria-hidden="true" />;
}
