import assert from "node:assert/strict";
import test from "node:test";
import { searchTabsAcrossSpaces } from "../src/lib/tabSearch.ts";

test("finds tabs by title or URL across Spaces and labels their owner", () => {
  const tabs = [
    { id: 1, title: "Docs", url: "https://example.com/docs", pinned: true },
    { id: 2, title: "Workboard", url: "https://work.example.com", pinned: false },
    { id: 3, title: "Home", url: "https://personal.example", pinned: false }
  ];
  const spaces = [
    { id: "work", tabs: [{ id: 2 }] },
    { id: "personal", tabs: [{ id: 3 }] }
  ];
  assert.deepEqual(searchTabsAcrossSpaces(tabs, spaces, "WORK").map(result => result.space?.id), ["work"]);
  assert.deepEqual(searchTabsAcrossSpaces(tabs, spaces, "example.com").map(result => result.tab.id), [1, 2]);
  assert.equal(searchTabsAcrossSpaces(tabs, spaces, "docs")[0].space, undefined);
  assert.deepEqual(searchTabsAcrossSpaces(tabs, spaces, " "), []);
});
