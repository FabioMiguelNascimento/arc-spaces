import { useEffect } from "react";

type ThemeColors = Record<string, string | number[] | undefined>;

function cssColor(value: string | number[] | undefined): string | undefined {
  const color = Array.isArray(value) ? `rgb(${value.join(",")})` : value;
  return color && CSS.supports("color", color) ? color : undefined;
}

function applyTheme(colors: ThemeColors = {}) {
  const root = document.documentElement.style;
  const values: Record<string, string | undefined> = {
    "--firefox-bg": cssColor(colors.toolbar),
    "--firefox-fg": cssColor(colors.toolbar_text || colors.sidebar_text || colors.tab_background_text),
    "--firefox-border": cssColor(colors.sidebar_border),
    "--firefox-selected": cssColor(colors.sidebar_highlight),
    "--firefox-selected-fg": cssColor(colors.sidebar_highlight_text)
  };
  for (const [property, value] of Object.entries(values)) {
    if (value) root.setProperty(property, value);
    else root.removeProperty(property);
  }
}

export function useFirefoxTheme() {
  useEffect(() => {
    let disposed = false;
    let windowId: number | undefined;
    const update = async () => {
      try {
        if (windowId === undefined) windowId = (await browser.windows.getCurrent()).id;
        const theme = await browser.theme.getCurrent(windowId);
        if (!disposed) applyTheme(theme.colors);
      } catch {
        if (!disposed) applyTheme();
      }
    };
    const onThemeUpdated = ({ windowId: changedId }: { windowId?: number }) => {
      if (changedId === undefined || changedId === windowId) update();
    };
    update();
    browser.theme.onUpdated.addListener(onThemeUpdated);
    return () => { disposed = true; browser.theme.onUpdated.removeListener(onThemeUpdated); };
  }, []);
}
