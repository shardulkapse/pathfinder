import kruskal from "../kruskal";
import prim from "../Prim";
import recursiveDivision from "../recursiveDivision";

const ROWS = 21;
const COLS = 31;
const RUNS = 300;

const makeGrid = () =>
  Array.from({ length: ROWS }, (_, row) =>
    Array.from({ length: COLS }, (_, col) => ({ row, col, isWall: false }))
  );

const reachableFrom = (grid, start) => {
  const seen = new Set([start]);
  //a Set visits entries added during iteration, so this is a flood fill
  for (const { row, col } of seen)
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([r, c]) => {
      const next = grid[row + r] && grid[row + r][col + c];
      if (next && !next.isWall) seen.add(next);
    });
  return seen.size;
};

it.each([
  ["kruskal", kruskal],
  ["prim", prim],
  ["recursiveDivision", recursiveDivision],
])("%s leaves odd cells open and connects every open cell", (_, generate) => {
  let broken = 0;
  for (let i = 0; i < RUNS; i++) {
    const grid = makeGrid();
    generate(grid, ROWS, COLS);
    const cells = grid.flat();
    //Grid.js relies on this to place the start and end
    const oddOpen = cells.every(
      ({ row, col, isWall }) => !(row % 2 && col % 2 && isWall)
    );
    const open = cells.filter((node) => !node.isWall).length;
    if (!oddOpen || reachableFrom(grid, grid[1][1]) !== open) broken++;
  }
  expect(broken).toBe(0);
});
