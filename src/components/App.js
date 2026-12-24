import React from "react";
import Grid from "./Grid";
import NavBar from "./NavBar";
import Visited from "./Visited";
import ShortestPath from "./ShortestPath";
import AlgoInfo from "./AlgoInfo";
import "../assets/css/App.css";
import {
  createMuiTheme,
  ThemeProvider,
  makeStyles,
} from "@material-ui/core/styles";
import { useTrail, animated } from "react-spring";

const darkTheme = createMuiTheme({
  palette: {
    type: "dark",
    primary: { main: "#5b80c4", contrastText: "#070b14" },
    text: { primary: "#d5dbe6", secondary: "#8b97ad" },
    background: {
      default: "#070b14",
      paper: "#0b111e",
    },
    divider: "rgba(255, 255, 255, 0.08)",
    action: {
      hover: "rgba(255, 255, 255, 0.06)",
      selected: "rgba(91, 128, 196, 0.22)",
    },
  },
  shape: { borderRadius: 8 },
  overrides: {
    MuiList: {
      padding: { padding: 12 },
    },
    MuiListItem: {
      root: {
        fontSize: "0.9375rem",
        borderRadius: 8,
      },
    },
    MuiCard: {
      root: {
        border: "1px solid rgba(255, 255, 255, 0.08)",
        borderRadius: 12,
        boxShadow: "none",
      },
    },
  },
  typography: {
    fontFamily: "'Geist', system-ui, sans-serif",
    button: { textTransform: "none", fontSize: "0.9375rem" },
  },
});

const useStyles = makeStyles((theme) => ({
  toolbar: theme.mixins.toolbar,
}));

const legend = [
  ["Wall", "--wall"],
  ["Open", "--open"],
  ["Explored", "--visited"],
  ["Path", "--shortest"],
  ["Start", "--start"],
  ["End", "--end"],
];

const App = () => {
  const gridRef = React.useRef();
  const classes = useStyles();
  const xs = window.matchMedia("(max-width: 576px)").matches;
  const sm = window.matchMedia("(min-width: 576px)").matches;
  const md = window.matchMedia("(min-width: 768px)").matches;
  const lg = window.matchMedia("(min-width: 960px)").matches;
  const xl = window.matchMedia("(min-width: 1200px)").matches;

  const getRow = () => {
    if (xl) return 41;
    if (lg) return 37;
    if (md) return 39;
    if (sm) return 43;
    if (xs) return 43;
    return 60;
  };

  const getColumn = () => {
    if (xl) return 61;
    if (lg) return 45;
    if (md) return 51;
    if (sm) return 41;
    if (xs) return 31;
    return 100;
  };

  const trail = useTrail(4, {
    opacity: 1,
    width: "100%",
    transform: "translateY(0px) ",
    from: { opacity: 0, transform: "translateY(100px) " },
  });

  return (
    <ThemeProvider theme={darkTheme}>
      <div className={classes.toolbar} />
      <div className="app">
        <NavBar
          visualize={() => {
            gridRef.current.visualize();
          }}
          clearGrid={() => {
            gridRef.current.clearGrid();
          }}
          visualizeMaze={() => {
            gridRef.current.visualizeMaze();
          }}
        />
        <div className="content">
          <animated.div style={trail[0]}>
            <Grid ref={gridRef} rows={getRow()} columns={getColumn()} />
            <ul className="legend" aria-label="Grid colours">
              {legend.map(([label, color]) => (
                <li key={label}>
                  <span style={{ backgroundColor: `var(${color})` }} />
                  {label}
                </li>
              ))}
            </ul>
          </animated.div>
          <div className="data">
            <div className="dataContent">
              <animated.div style={trail[1]}>
                <Visited rows={getRow()} columns={getColumn()} />
              </animated.div>
              <animated.div style={trail[2]}>
                <ShortestPath rows={getRow()} columns={getColumn()} />
              </animated.div>
            </div>
            <animated.div style={trail[3]}>
              <AlgoInfo />
            </animated.div>
          </div>
        </div>
      </div>
    </ThemeProvider>
  );
};

export default App;
