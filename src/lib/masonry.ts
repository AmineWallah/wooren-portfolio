/**
 * Build-time masonry: assign items to columns so column heights stay balanced
 * while reading order stays roughly left-to-right, top-to-bottom.
 * Each item goes to the currently shortest column (ties -> leftmost).
 */
export function distributeIntoColumns<T>(
  items: T[],
  columnCount: number,
  aspectOf: (item: T) => number, // height / width
): { item: T; index: number }[][] {
  const columns: { item: T; index: number }[][] = Array.from({ length: columnCount }, () => []);
  const heights = new Array<number>(columnCount).fill(0);

  items.forEach((item, index) => {
    let target = 0;
    for (let c = 1; c < columnCount; c++) {
      if (heights[c] < heights[target] - 1e-6) target = c;
    }
    columns[target].push({ item, index });
    heights[target] += aspectOf(item);
  });

  return columns;
}
