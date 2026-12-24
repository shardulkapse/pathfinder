import React from "react";
import Node from "./Node";
import dijkstra from "../algorithms/dijkstra";
import astar from "../algorithms/astar";
import jumpPointSearch from "../algorithms/jumpPointSearch";
import kruskal from "../mazeGen/kruskal";
import recursiveDivision from "../mazeGen/recursiveDivision";
import prim from "../mazeGen/Prim";
import Card from "@material-ui/core/Card";
import { withStyles } from "@material-ui/core/styles";
import { connect } from "react-redux";
import { setAnimating, setVisited, setOpen, setShortest } from "../actions";

let startNode = { row: 20, column: 4 };
let endNode = { row: 20, column: 27 };
let selectStart = false;
let selectEnd = false;
let selectWall = false;
let selectRemoveWall = false;
//Where a picked-up start/end node is currently shown, always an open cell.
let held = null;
//Pressing a cell acts at once. Releasing after the pointer has left that cell
//finishes the action (drag); releasing without moving leaves it active until
//the next press (two-click).
let pressed = false;
let dragged = false;
let isAnimated = false;

const isAt = (node, row, column) => node.row === row && node.column === column;

//Every maze generator keeps cells with an odd row and column open.
const toOdd = (n) => (n % 2 ? n : Math.max(1, n - 1));

const startNodeClass = "start-node";
const endNodeClass = "end-node";
const wallClass = "wall";

//Animation pacing. Painting a single node per frame meant a full-grid sweep
//took 2500 frames - over 40 seconds at 60fps. Budgets are wall-clock rather
//than frame counts so the speed does not double on a 120/144Hz display.
//
//Each animation runs for MS_PER_x per item, capped at the total _MS budget, so
//a short path is not stretched across the whole duration while a full-grid
//sweep still finishes in reasonable time. Tune these to taste.
const VISIT_MS = 5000;
const VISIT_MS_PER_NODE = 12;
const PATH_MS = 2000;
const PATH_MS_PER_NODE = 30;
const MAZE_MS = 4000;
const MAZE_MS_PER_CELL = 8;

const durationFor = (count, maxMs, msPerItem) =>
  Math.min(maxMs, count * msPerItem);

//How many items should have been painted `elapsed` ms into the animation.
const targetIndex = (elapsed, duration, total) =>
  duration <= 0
    ? total
    : Math.min(total, Math.ceil((elapsed / duration) * total));

const GridContainer = withStyles({
  root: {
    width: "100%",
    padding: 12,
  },
})(Card);

class TGrid extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      grid: [],
    };
    this.nodeRefs = this.getRefs();
    this.gridRef = React.createRef();
  }
  async componentDidMount() {
    await this.setGrid();
    this.gridRef.current.style.height = `${
      (this.gridRef.current.offsetWidth / this.props.columns) * this.props.rows
    }px`;
    window.addEventListener("resize", (e) => {
      this.gridRef.current.style.height = `${
        (this.gridRef.current.offsetWidth / this.props.columns) *
        this.props.rows
      }px`;
    });
    window.addEventListener("mouseup", this.onWindowMouseUp);
  }
  componentWillUnmount() {
    window.removeEventListener("mouseup", this.onWindowMouseUp);
  }

  render() {
    if (isAnimated) this.visualizeRealTime(startNode, endNode);
    if (this.state.grid.length === 0) return <div>Loading...</div>;
    return (
      <GridContainer ref={this.gridRef}>
        <table className="grid">
          <tbody>{this.nodes()}</tbody>
        </table>
      </GridContainer>
    );
  }

  nodes = () => {
    let nodes = [];
    for (let i = 0; i < this.props.rows; i++) {
      let nodeRow = [];
      for (let j = 0; j < this.props.columns; j++)
        nodeRow.push(
          <Node
            key={i.toString() + "-" + j.toString()}
            startNodeClass={startNodeClass}
            endNodeClass={endNodeClass}
            wallClass={wallClass}
            row={this.state.grid[i][j].row}
            column={this.state.grid[i][j].col}
            isStart={this.state.grid[i][j].isStart}
            isEnd={this.state.grid[i][j].isEnd}
            isVisited={this.state.grid[i][j].isVisited}
            isWall={this.state.grid[i][j].isWall}
            isShortestPath={this.state.grid[i][j].isShortestPath}
            onMouseDown={this.onNodeMouseDown}
            onMouseEnterAndLeave={this.onMouseEnterAndLeave}
            ref={this.nodeRefs[i][j]}
          />,
        );
      nodes.push(<tr key={i}>{nodeRow}</tr>);
    }
    return nodes;
  };
  setGrid = async (grid = this.getInitGrid()) => {
    if (selectEnd) {
      selectEnd = false;
      this.changeGridEndNode(held.row, held.column, grid);
    }
    if (selectStart) {
      selectStart = false;
      this.changeGridStartNode(held.row, held.column, grid);
    }
    if (selectWall) {
      selectWall = false;
      await this.setState({});
    }
    this.setState({ grid });
  };

  getInitGrid = () => {
    let grid = [];
    for (let i = 0; i < this.props.rows; i++) {
      let row = [];
      for (let j = 0; j < this.props.columns; j++) row.push(this.getNode(i, j));
      grid.push(row);
    }
    return grid;
  };
  getNode = (row, col) => {
    return {
      row,
      col,
      isStart: row === startNode.row && col === startNode.column,
      isEnd: row === endNode.row && col === endNode.column,
      isVisited: false,
      isShortestPath: false,
      isWall: false,
    };
  };
  onNodeMouseDown = (event, row, column) => {
    if (event.button !== 0 || this.props.anim) return;
    pressed = true;
    dragged = false;
    this.onMouseClick(row, column);
  };
  //On the window, so that a release outside the grid counts too.
  onWindowMouseUp = () => {
    if (!pressed) return;
    pressed = false;
    if (dragged) this.endDrag();
  };
  //Finishes a wall stroke, or drops a start/end node where it is shown.
  endDrag = () => {
    if (selectStart) {
      selectStart = false;
      this.changeGridStartNode(held.row, held.column);
    } else if (selectEnd) {
      selectEnd = false;
      this.changeGridEndNode(held.row, held.column);
    } else if (selectWall || selectRemoveWall) {
      selectWall = false;
      selectRemoveWall = false;
      this.setGrid(this.state.grid);
    }
  };
  onMouseClick = async (row, column) => {
    if (this.props.anim) return;
    if (selectStart || selectEnd) {
      this.moveHeld(row, column);
      this.endDrag();
    } else if (isAt(startNode, row, column)) {
      selectStart = true;
      held = startNode;
    } else if (isAt(endNode, row, column)) {
      selectEnd = true;
      held = endNode;
    } else if (selectWall) {
      selectWall = false;
      await this.setGrid(this.state.grid);
    } else if (this.state.grid[row][column].isWall) {
      selectRemoveWall = true;
      this.nodeRefs[row][column].current.classList.remove(wallClass);
      let grid = this.state.grid;
      grid[row][column].isWall = false;
      if (isAnimated) this.visualizeRealTime(startNode, endNode);
    } else if (selectRemoveWall) {
      selectRemoveWall = false;
      await this.setGrid(this.state.grid);
    } else {
      selectWall = true;
      this.nodeRefs[row][column].current.classList.add(wallClass);
      let grid = this.state.grid;
      grid[row][column].isWall = true;
      if (isAnimated) this.visualizeRealTime(startNode, endNode);
    }
  };
  //Walls and the other node are skipped: the held node stays on the last open
  //cell the pointer was over.
  moveHeld = (row, column) => {
    const other = selectStart ? endNode : startNode;
    if (
      this.state.grid[row][column].isWall ||
      isAt(other, row, column) ||
      isAt(held, row, column)
    )
      return;
    const nodeClass = selectStart ? startNodeClass : endNodeClass;
    this.nodeRefs[held.row][held.column].current.classList.remove(nodeClass);
    this.nodeRefs[row][column].current.classList.add(nodeClass);
    held = { row, column };
    if (isAnimated)
      this.visualizeRealTime(
        selectStart ? held : startNode,
        selectStart ? endNode : held,
      );
  };
  onMouseEnterAndLeave = (row, column) => {
    if (pressed) dragged = true;
    //Just changing the class using refs.
    if (selectStart || selectEnd) {
      this.moveHeld(row, column);
    } else if (selectWall) {
      if (
        (row !== endNode.row || column !== endNode.column) &&
        (row !== startNode.row || column !== startNode.column)
      ) {
        this.nodeRefs[row][column].current.classList.add(wallClass);
        let grid = this.state.grid;
        grid[row][column].isWall = true;
        if (isAnimated) this.visualizeRealTime(startNode, endNode);
      }
    } else if (selectRemoveWall) {
      if (
        (row !== endNode.row || column !== endNode.column) &&
        (row !== startNode.row || column !== startNode.column)
      ) {
        this.nodeRefs[row][column].current.classList.remove(wallClass);
        let grid = this.state.grid;
        grid[row][column].isWall = false;
        if (isAnimated) this.visualizeRealTime(startNode, endNode);
      }
    }
  };
  getRefs = () => {
    let refs = [];
    for (let i = 0; i < this.props.rows; i++) {
      let rowRef = [];
      for (let j = 0; j < this.props.columns; j++)
        rowRef.push(React.createRef());
      refs.push(rowRef);
    }
    return refs;
  };
  changeGridStartNode = (row, column, grid = this.state.grid) => {
    this.nodeRefs[startNode.row][startNode.column].current.classList.remove(
      startNodeClass,
    );
    grid[startNode.row][startNode.column].isStart = false;
    startNode = { row, column };
    grid[startNode.row][startNode.column].isStart = true;
    this.nodeRefs[row][column].current.classList.add(startNodeClass);
    this.setGrid(grid);
  };
  changeGridEndNode = (row, column, grid = this.state.grid) => {
    this.nodeRefs[endNode.row][endNode.column].current.classList.remove(
      endNodeClass,
    );
    grid[endNode.row][endNode.column].isEnd = false;
    endNode = { row, column };
    grid[endNode.row][endNode.column].isEnd = true;
    this.nodeRefs[row][column].current.classList.add(endNodeClass);
    this.setGrid(grid);
  };
  clearVisited = (grid) => {
    this.props.setVisited(0);
    this.props.setShortest(0);
    grid.forEach((row) =>
      row.forEach((node) => {
        node.isShortestPath = false;
        node.isVisited = false;
        this.nodeRefs[node.row][node.col].current.classList.remove("visited");
        this.nodeRefs[node.row][node.col].current.classList.remove(
          "shortest-path",
        );
        this.nodeRefs[node.row][node.col].current.classList.remove(
          "visited-anim",
        );
        this.nodeRefs[node.row][node.col].current.classList.remove(
          "shortest-path-anim",
        );
      }),
    );
  };
  clearGrid = () => {
    isAnimated = false;
    this.props.setVisited(0);
    this.props.setShortest(0);
    this.setGrid();
  };
  visualize = async () => {
    this.props.setAnimating(true);
    let grid = this.state.grid;
    await this.setGrid(grid);
    this.clearVisited(grid);
    const response = await this.getResponseFromAlgo(grid, startNode, endNode);
    const { visitedNodes, shortestPath } = response;
    this.animate(visitedNodes, shortestPath, grid);
  };
  getResponseFromAlgo = (grid, sn, en) => {
    let response;
    switch (this.props.algo) {
      case 0:
        response = dijkstra(grid, sn, en, this.props.diag);
        break;
      case 1:
        response = astar(
          grid,
          sn,
          en,
          this.props.heuristic[1],
          this.props.diag,
        );
        break;
      case 2:
        response = jumpPointSearch(grid, sn, en);
        break;
      default:
        break;
    }
    //The start and end are never counted or coloured, so the totals always match
    //the cells shown on the grid.
    const isInner = ({ row, col }) =>
      (row !== sn.row || col !== sn.column) &&
      (row !== en.row || col !== en.column);
    this.props.setOpen(
      grid.flat().filter((node) => !node.isWall && isInner(node)).length,
    );
    return {
      visitedNodes: response.visitedNodes.filter(isInner),
      shortestPath: response.shortestPath.filter(isInner),
    };
  };
  animate = (visitedNodes, shortestPath, grid) => {
    const visitMs = durationFor(
      visitedNodes.length,
      VISIT_MS,
      VISIT_MS_PER_NODE,
    );
    const pathMs = durationFor(shortestPath.length, PATH_MS, PATH_MS_PER_NODE);
    let i = 0,
      j = 0;
    let visitStart = null;
    let pathStart = null;
    const animateVisitedNodes = (now) => {
      if (visitStart === null) visitStart = now;
      if (i === visitedNodes.length) {
        if (shortestPath.length) requestAnimationFrame(animateShortestPath);
        else {
          isAnimated = true;
          this.props.setAnimating(false);
          this.setGrid(grid);
        }
        return;
      }
      const stop = targetIndex(now - visitStart, visitMs, visitedNodes.length);
      if (stop > i) {
        for (; i < stop; i++) {
          const { row, col } = visitedNodes[i];
          this.nodeRefs[row][col].current.classList.add("visited-anim");
        }
        this.props.setVisited(i);
      }
      requestAnimationFrame(animateVisitedNodes);
    };
    const animateShortestPath = (now) => {
      if (pathStart === null) pathStart = now;
      if (j === shortestPath.length) {
        isAnimated = true;
        this.props.setAnimating(false);
        this.setGrid(grid);
        return;
      }
      const stop = targetIndex(now - pathStart, pathMs, shortestPath.length);
      if (stop > j) {
        for (; j < stop; j++) {
          const { row, col } = shortestPath[j];
          this.nodeRefs[row][col].current.classList.add("shortest-path-anim");
        }
        this.props.setShortest(j);
      }
      requestAnimationFrame(animateShortestPath);
    };
    requestAnimationFrame(animateVisitedNodes);
  };

  visualizeRealTime = (sn, en) => {
    let grid = this.state.grid;
    this.clearVisited(grid);
    const { visitedNodes, shortestPath } = this.getResponseFromAlgo(
      grid,
      sn,
      en,
    );
    this.props.setVisited(visitedNodes.length);
    this.props.setShortest(shortestPath.length);
    visitedNodes.forEach((node) => {
      this.nodeRefs[node.row][node.col].current.classList.add("visited");
    });
    shortestPath.forEach((node) => {
      this.nodeRefs[node.row][node.col].current.classList.add("shortest-path");
    });
  };

  //Moves the start and end, by at most a cell or so, to where the next maze is
  //guaranteed to be open.
  moveNodesOffWalls = () => {
    this.endDrag();
    const row = toOdd(startNode.row);
    const column = toOdd(startNode.column);
    this.changeGridStartNode(row, column);
    const endRow = toOdd(endNode.row);
    let endColumn = toOdd(endNode.column);
    if (row === endRow && column === endColumn)
      endColumn += endColumn > 1 ? -2 : 2;
    this.changeGridEndNode(endRow, endColumn);
  };

  visualizeMaze = async () => {
    this.moveNodesOffWalls();
    await this.clearGrid();
    let grid = this.state.grid;
    if (!this.props.animMaze) {
      this.getResponseFromMaze(grid);
      await this.setGrid(grid);
    } else {
      this.props.setAnimating(true);
      await this.setGrid(grid);
      const { addedWalls, removedWalls, animAddedWalls } =
        this.getResponseFromMaze(grid);
      this.animateMaze(addedWalls, removedWalls, grid, animAddedWalls);
    }
  };

  getResponseFromMaze = (grid) => {
    switch (this.props.maze) {
      case 0:
        return kruskal(grid, this.props.rows, this.props.columns);
      case 1:
        return prim(grid, this.props.rows, this.props.columns);
      case 2:
        return recursiveDivision(grid, this.props.rows, this.props.columns);
      default:
        break;
    }
  };

  animateMaze = (addedWalls, removedWalls, grid, animAddedWalls) => {
    const addMs = durationFor(addedWalls.length, MAZE_MS, MAZE_MS_PER_CELL);
    const removeMs = durationFor(
      removedWalls.length,
      MAZE_MS,
      MAZE_MS_PER_CELL,
    );
    let i = 0;
    let addStart = null;
    const animateAddedWalls = (now) => {
      if (addStart === null) addStart = now;
      if (i === addedWalls.length) {
        if (removedWalls.length) requestAnimationFrame(animateRemovedWalls);
        else {
          this.props.setAnimating(false);
          this.setGrid(grid);
        }
        return;
      }
      const stop = targetIndex(now - addStart, addMs, addedWalls.length);
      for (; i < stop; i++) {
        const { row, col } = addedWalls[i];
        this.nodeRefs[row][col].current.classList.add(wallClass);
      }
      requestAnimationFrame(animateAddedWalls);
    };
    let j = 0;
    let removeStart = null;
    const animateRemovedWalls = (now) => {
      if (removeStart === null) removeStart = now;
      if (j === removedWalls.length) {
        this.props.setAnimating(false);
        this.setGrid(grid);
        return;
      }
      const stop = targetIndex(now - removeStart, removeMs, removedWalls.length);
      for (; j < stop; j++) {
        const { row, col } = removedWalls[j];
        this.nodeRefs[row][col].current.classList.remove(wallClass);
      }
      requestAnimationFrame(animateRemovedWalls);
    };
    const showAddedWalls = () => {
      addedWalls.forEach((node) =>
        this.nodeRefs[node.row][node.col].current.classList.add(wallClass),
      );
    };
    if (animAddedWalls) {
      requestAnimationFrame(animateAddedWalls);
    } else {
      showAddedWalls();
      requestAnimationFrame(animateRemovedWalls);
    }
  };
}

const mapStateToProps = (state) => {
  return {
    algo: state.algo,
    diag: state.diag,
    heuristic: state.heuristic,
    maze: state.maze,
    animMaze: state.animMaze,
    anim: state.anim,
  };
};

export default connect(
  mapStateToProps,
  { setAnimating, setVisited, setOpen, setShortest },
  null,
  {
    forwardRef: true,
  },
)(TGrid);
