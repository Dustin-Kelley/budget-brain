type Orderable = {
  order: (
    column: string,
    options?: { ascending?: boolean },
  ) => Orderable;
};

/** Saved order first, then the original created_at, id tie-break. */
export function orderCategories<T extends Orderable>(
  query: T,
  hasSortOrder: boolean,
): T {
  let ordered: Orderable = query;
  if (hasSortOrder) {
    ordered = ordered.order('sort_order', { ascending: true });
  }
  ordered = ordered.order('created_at', { ascending: true });
  ordered = ordered.order('id', { ascending: true });
  return ordered as T;
}
