browser.browserAction.onClicked.addListener(async () => {
  await browser.sidebarAction.toggle();
});

// Keep navigation failures available even when the sidebar is closed.
const navigationErrors = new Map();

function publish(tabId, error) {
  browser.runtime.sendMessage({ type: "tab-navigation-state", tabId, error }).catch(() => {});
}

browser.webNavigation.onBeforeNavigate.addListener(({ tabId, frameId }) => {
  if (frameId !== 0 || !navigationErrors.has(tabId)) return;
  navigationErrors.delete(tabId);
  publish(tabId, null);
});

browser.webNavigation.onErrorOccurred.addListener(({ tabId, frameId, error }) => {
  if (tabId < 0 || frameId !== 0 || /ABORT|CANCEL|INTERRUPT/i.test(error)) return;
  navigationErrors.set(tabId, error);
  publish(tabId, error);
});

browser.tabs.onRemoved.addListener(tabId => navigationErrors.delete(tabId));

browser.runtime.onMessage.addListener(message => {
  if (message?.type === "get-tab-navigation-errors") return Object.fromEntries(navigationErrors);
  return undefined;
});
