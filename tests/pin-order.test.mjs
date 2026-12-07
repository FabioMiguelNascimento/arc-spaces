import assert from "node:assert/strict";
import test from "node:test";
import { migratePinOrder, orderedPinIds } from "../src/lib/pinOrder.ts";

test("keeps mixed pin order when Firefox assigns new tab IDs", () => {
  const space = { tabs: [{ id: 30, spacePinned: true }], pinOrder: ["local", "work", "home"] };
  const before = [
    { id: 10, pinned: true, pinKey: "home" },
    { id: 20, pinned: true, pinKey: "work" },
    { id: 30, pinned: false, pinKey: "local" }
  ];
  assert.deepEqual(orderedPinIds(before, space), [30, 20, 10]);

  const restored = before.map((tab, index) => ({ ...tab, id: tab.id + 100 }));
  const restoredSpace = { ...space, tabs: [{ id: 130, spacePinned: true }] };
  assert.deepEqual(orderedPinIds(restored, restoredSpace), [130, 120, 110]);
});

test("reads legacy numeric pin order until it is saved with stable keys", () => {
  const tabs = [{ id: 1, pinned: true, pinKey: "a" }, { id: 2, pinned: true, pinKey: "b" }];
  assert.deepEqual(orderedPinIds(tabs, { tabs: [], pinOrder: [2, 1] }), [2, 1]);
  assert.deepEqual(migratePinOrder([2, 1], tabs), ["b", "a"]);
  assert.deepEqual(migratePinOrder(["2", "1"], tabs), ["b", "a"]);
});
