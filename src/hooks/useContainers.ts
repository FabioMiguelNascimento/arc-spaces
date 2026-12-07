import { useEffect, useState } from "react";
import type { ContainerIdentity } from "../types";

export function useContainers() {
  const [containers, setContainers] = useState<ContainerIdentity[]>([]);
  useEffect(() => {
    let disposed = false;
    const refresh = () => browser.contextualIdentities.query({})
      .then((list: ContainerIdentity[]) => { if (!disposed) setContainers(list); })
      .catch(() => { if (!disposed) setContainers([]); });
    refresh();
    browser.contextualIdentities.onCreated.addListener(refresh);
    browser.contextualIdentities.onUpdated.addListener(refresh);
    browser.contextualIdentities.onRemoved.addListener(refresh);
    return () => {
      disposed = true;
      browser.contextualIdentities.onCreated.removeListener(refresh);
      browser.contextualIdentities.onUpdated.removeListener(refresh);
      browser.contextualIdentities.onRemoved.removeListener(refresh);
    };
  }, []);
  return containers;
}
