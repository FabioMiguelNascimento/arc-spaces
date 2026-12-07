import { useEffect, useState } from "react";

export function useBookmarkState(url?: string): boolean | null {
  const [result, setResult] = useState<{ url: string; bookmarked: boolean } | null>(null);

  useEffect(() => {
    if (!url || !/^https?:\/\//i.test(url)) return;
    let active = true;
    let request = 0;
    const refresh = async () => {
      const current = ++request;
      try {
        const matches = await browser.bookmarks.search({ url });
        if (active && current === request) setResult({ url, bookmarked: matches.length > 0 });
      } catch {
        if (active && current === request) setResult({ url, bookmarked: false });
      }
    };
    void refresh();
    browser.bookmarks.onCreated.addListener(refresh);
    browser.bookmarks.onRemoved.addListener(refresh);
    browser.bookmarks.onChanged.addListener(refresh);
    return () => {
      active = false;
      browser.bookmarks.onCreated.removeListener(refresh);
      browser.bookmarks.onRemoved.removeListener(refresh);
      browser.bookmarks.onChanged.removeListener(refresh);
    };
  }, [url]);

  return result && result.url === url ? result.bookmarked : null;
}
