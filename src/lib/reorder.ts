export function reorderById<T extends { id: string | number }>(items: T[], sourceId: T["id"], targetId: T["id"]): T[] {
  const from = items.findIndex(item => item.id === sourceId);
  const to = items.findIndex(item => item.id === targetId);
  if (from < 0 || to < 0 || from === to) return items;
  const next = [...items];
  next.splice(to, 0, next.splice(from, 1)[0]);
  return next;
}

export function reorderSubsetById<T extends { id: number }>(
  items: T[], belongsToSubset: (item: T) => boolean, sourceId: number, targetId: number
): T[] {
  const subset = items.filter(belongsToSubset);
  const reordered = reorderById(subset, sourceId, targetId);
  if (reordered === subset) return items;
  let index = 0;
  return items.map(item => belongsToSubset(item) ? reordered[index++] : item);
}
