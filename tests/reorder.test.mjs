import assert from "node:assert/strict";
import test from "node:test";
import { reorderById, reorderSubsetById } from "../src/lib/reorder.ts";

test("reorders Spaces by ID without changing their data", () => {
  const spaces = [{ id: "main" }, { id: "work" }, { id: "personal" }];
  assert.deepEqual(reorderById(spaces, "main", "personal").map(space => space.id),
    ["work", "personal", "main"]);
  assert.deepEqual(spaces.map(space => space.id), ["main", "work", "personal"]);
});

test("reorders regular tabs while preserving Space-pinned positions", () => {
  const tabs = [
    { id: 1 }, { id: 2, spacePinned: true }, { id: 3 }, { id: 4, spacePinned: true }, { id: 5 }
  ];
  const next = reorderSubsetById(tabs, tab => Boolean(tab.spacePinned) === false, 1, 5);
  assert.deepEqual(next.map(tab => tab.id), [3, 2, 5, 4, 1]);
  const pins = reorderSubsetById(next, tab => Boolean(tab.spacePinned), 2, 4);
  assert.deepEqual(pins.map(tab => tab.id), [3, 4, 5, 2, 1]);
});

test("ignores missing and unchanged targets", () => {
  const tabs = [{ id: 1 }, { id: 2 }];
  assert.equal(reorderById(tabs, 1, 1), tabs);
  assert.equal(reorderById(tabs, 1, 3), tabs);
  assert.equal(reorderSubsetById(tabs, () => true, 3, 2), tabs);
});
