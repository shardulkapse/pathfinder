import React from "react";
import { createStore } from "redux";
import { Provider } from "react-redux";
import { render, fireEvent, cleanup, wait } from "@testing-library/react";
import reducers from "../../reducers";
import Grid from "../Grid";

//Start/end positions live at module level in Grid.js, so they carry over
//between tests: locate them by class instead of assuming coordinates.
let container;
let store;
let grid;
const cell = (r, c) => container.querySelectorAll("tr")[r].children[c];
const only = (cls) => {
  const found = container.querySelectorAll(`.${cls}`);
  expect(found.length).toBe(1);
  return found[0];
};
const move = (from, to) => {
  fireEvent.mouseOut(from, { relatedTarget: to });
  fireEvent.mouseOver(to, { relatedTarget: from });
};
const drag = (...cells) => {
  fireEvent.mouseDown(cells[0]);
  for (let i = 1; i < cells.length; i++) move(cells[i - 1], cells[i]);
  fireEvent.mouseUp(cells[cells.length - 1]);
};
const click = (node) => {
  fireEvent.mouseDown(node);
  fireEvent.mouseUp(node);
};

beforeEach(async () => {
  store = createStore(reducers);
  grid = React.createRef();
  ({ container } = render(
    <Provider store={store}>
      <Grid ref={grid} rows={23} columns={31} />
    </Provider>
  ));
  await Promise.resolve();
});
afterEach(cleanup);

it.each(["start-node", "end-node"])("drags the %s", (cls) => {
  const target = cell(5, cls === "start-node" ? 5 : 9);
  drag(only(cls), cell(7, 7), target);
  expect(only(cls) === target).toBe(true);
  //the drag is over: moving on must not carry the node along
  move(target, cell(8, 8));
  expect(only(cls) === target).toBe(true);
});

it("still moves a node with two clicks", () => {
  const from = only("end-node");
  const target = cell(3, 3);
  click(from);
  move(from, target);
  click(target);
  expect(only("end-node") === target).toBe(true);
});

it("drops the node on the last open cell when released anywhere else", () => {
  const start = only("start-node");
  drag(only("end-node"), cell(7, 7), start);
  expect(only("end-node") === cell(7, 7)).toBe(true);
  expect(only("start-node") === start).toBe(true);

  fireEvent.mouseDown(cell(7, 7));
  move(cell(7, 7), cell(7, 8));
  move(cell(7, 8), document.body);
  fireEvent.mouseUp(document.body);
  expect(only("end-node") === cell(7, 8)).toBe(true);
});

it("never drops a node on a wall, by dragging or by clicking", () => {
  drag(cell(12, 12), cell(12, 13));
  drag(only("end-node"), cell(12, 11), cell(12, 12), cell(12, 13));
  expect(only("end-node") === cell(12, 11)).toBe(true);

  click(cell(12, 11));
  move(cell(12, 11), cell(12, 12));
  click(cell(12, 12));
  expect(only("end-node") === cell(12, 11)).toBe(true);
  expect(container.querySelectorAll(".wall").length).toBe(2);
});

it.each([0, 1, 2])("keeps both nodes off the walls of maze %i", async (maze) => {
  store.dispatch({ type: "SELECT_MAZE", payload: maze });
  store.dispatch({ type: "ANIMATE_MAZE", payload: false });
  const overlaps = () =>
    [only("start-node"), only("end-node")].some((node) => {
      const { isWall } = grid.current.state.grid[node.parentNode.rowIndex][
        node.cellIndex
      ];
      return isWall;
    });
  //even cells are walls, and both of these move to the same odd cell
  drag(only("start-node"), cell(4, 4));
  drag(only("end-node"), cell(4, 3));
  await grid.current.visualizeMaze();
  expect(container.querySelectorAll(".wall").length).toBeGreaterThan(0);
  expect(overlaps()).toBe(false);

  //a node still being held when the button is pressed
  const start = only("start-node");
  click(start);
  const target = grid.current.state.grid
    .flat()
    .find((n) => !n.isWall && n.row > 5 && !(n.row % 2 && n.col % 2));
  move(start, cell(target.row, target.col));
  await grid.current.visualizeMaze();
  expect(overlaps()).toBe(false);
  await grid.current.clearGrid();
});

it("draws and erases walls, stopping on release", () => {
  const cells = [cell(10, 10), cell(10, 11), cell(10, 12)];
  const walls = () => container.querySelectorAll(".wall").length;
  drag(...cells);
  expect(walls()).toBe(3);
  move(cells[2], cell(10, 13));
  expect(walls()).toBe(3);
  drag(...cells);
  expect(walls()).toBe(0);
});

it("ends a wall stroke released over the end node without moving it", () => {
  const end = only("end-node");
  drag(cell(10, 10), end);
  move(end, cell(10, 12));
  expect(only("end-node") === end).toBe(true);
  expect(container.querySelectorAll(".wall").length).toBe(1);
});

it("keeps the counts equal to the coloured cells, even mid-edit", async () => {
  const count = (cls) => container.querySelectorAll(`.${cls}`).length;
  const expectCountsToMatch = () => {
    expect(store.getState().visited).toBe(count("visited"));
    expect(store.getState().shortest).toBe(count("shortest-path"));
  };
  drag(only("start-node"), cell(10, 5));
  drag(only("end-node"), cell(10, 9));
  grid.current.visualize();
  await wait(() => expect(count("shortest-path")).toBe(3));
  expectCountsToMatch();

  //mouse still down: nothing has re-rendered yet
  fireEvent.mouseDown(cell(10, 7));
  expect(count("shortest-path")).toBe(5);
  expectCountsToMatch();
  fireEvent.mouseUp(cell(10, 7));
  click(cell(10, 7));

  //wall the end in: the search then covers every open cell, i.e. a full bar
  [cell(9, 9), cell(11, 9), cell(10, 8), cell(10, 10)].forEach((node) => {
    click(node);
    click(node);
  });
  const { visited, open, shortest } = store.getState();
  expect(open).toBe(23 * 31 - 2 - 5);
  expect(visited).toBe(open);
  expect(shortest).toBe(0);
  grid.current.clearGrid();
});

it("ignores the right mouse button", () => {
  fireEvent.mouseDown(cell(10, 10), { button: 2 });
  expect(container.querySelectorAll(".wall").length).toBe(0);
});
