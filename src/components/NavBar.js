import React from "react";
import AppBar from "@material-ui/core/AppBar";
import CssBaseline from "@material-ui/core/CssBaseline";
import Drawer from "@material-ui/core/Drawer";
import Hidden from "@material-ui/core/Hidden";
import IconButton from "@material-ui/core/IconButton";
import List from "@material-ui/core/List";
import ListItem from "@material-ui/core/ListItem";
import MenuIcon from "@material-ui/icons/Menu";
import Toolbar from "@material-ui/core/Toolbar";
import Button from "@material-ui/core/Button";
import Collapse from "@material-ui/core/Collapse";
import Typography from "@material-ui/core/Typography";
import Radio from "@material-ui/core/Radio";
import Switch from "@material-ui/core/Switch";
import FormControl from "@material-ui/core/FormControl";
import FormControlLabel from "@material-ui/core/FormControlLabel";
import FormLabel from "@material-ui/core/FormLabel";
import RadioGroup from "@material-ui/core/RadioGroup";
import SwipeableDrawer from "@material-ui/core/SwipeableDrawer";
import { makeStyles } from "@material-ui/core/styles";
import { Divider } from "@material-ui/core";
import { connect } from "react-redux";
import {
  selectAlgo,
  allowDiag,
  changeHeuristic,
  selectMaze,
  animateMaze,
} from "../actions";

const drawerWidth = 275;

const useStyles = makeStyles((theme) => ({
  root: {
    display: "flex",
  },
  title: {
    display: "none",
    [theme.breakpoints.up("sm")]: {
      display: "block",
      marginRight: theme.spacing(6),
    },
  },
  drawer: {
    [theme.breakpoints.up("md")]: {
      width: drawerWidth,
      flexShrink: 0,
    },
  },
  appBar: {
    [theme.breakpoints.up("md")]: {
      zIndex: theme.zIndex.drawer + 1,
    },
    backgroundColor: theme.palette.background.paper,
    borderBottom: `1px solid ${theme.palette.divider}`,
  },
  menuButton: {
    marginRight: theme.spacing(2),
    [theme.breakpoints.up("md")]: {
      display: "none",
    },
  },
  toolbar: theme.mixins.toolbar,
  toolButton: {
    marginRight: theme.spacing(1),
  },
  drawerPaper: {
    //Color for actual drawer can be set here
    width: drawerWidth,
    borderRight: `1px solid ${theme.palette.divider}`,
  },
  header: {
    padding: theme.spacing(2, 2, 1),
  },
  heuristic: {
    padding: theme.spacing(1, 2, 1, 4),
  },
  titlebar: {
    display: "flex",
    alignItems: "center",
    flexGrow: 1,
  },
}));

function NavBar(props) {
  const {
    container,
    algo,
    selectAlgo,
    diag,
    allowDiag,
    heuristic,
    changeHeuristic,
    maze,
    selectMaze,
    animMaze,
    animateMaze,
    anim,
  } = props;
  const classes = useStyles();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };
  const handleAlgoClick = (index) => {
    selectAlgo(index);
  };
  const handleHeuristicChange = (event) => {
    changeHeuristic({ [algo]: event.target.value });
  };
  const handleMazeItemClick = (index) => {
    selectMaze(index);
  };

  const drawer = (
    <div>
      <List>
        <ListItem>
          <FormControlLabel
            control={
              <Switch
                color="primary"
                //Jump Point Search is inherently 8-directional, so the toggle
                //has no effect while it is selected.
                checked={algo === 2 ? true : diag}
                disabled={anim || algo === 2}
                onChange={() => allowDiag(!diag)}
                value="allowDiagonals"
              />
            }
            label="Allow Diagonals"
          />
        </ListItem>
        {algo === 2 && (
          <ListItem>
            <Typography variant="caption" color="textSecondary">
              Jump Point Search always moves diagonally.
            </Typography>
          </ListItem>
        )}
        <ListItem>
          <FormControlLabel
            control={
              <Switch
                color="primary"
                disabled={anim}
                checked={animMaze}
                onChange={() => animateMaze(!animMaze)}
                value="animateMaze"
              />
            }
            label="Animate Maze"
          />
        </ListItem>
        <Divider />
        <Typography
          variant="body2"
          color="textSecondary"
          className={classes.header}
        >
          Algorithms
        </Typography>
        <ListItem
          button
          disabled={anim}
          selected={algo === 0}
          onClick={(event) => {
            handleAlgoClick(0);
          }}
        >
          Dijkstra
        </ListItem>
        <ListItem
          button
          selected={algo === 1}
          disabled={anim}
          onClick={(event) => {
            handleAlgoClick(1);
          }}
        >
          A*
        </ListItem>
        <Collapse in={algo === 1} timeout="auto" unmountOnExit>
          <FormControl disabled={anim} className={classes.heuristic}>
            <FormLabel>Heuristic</FormLabel>
            <RadioGroup value={heuristic[1]} onChange={handleHeuristicChange}>
              <FormControlLabel
                size="small"
                value="euclidean"
                control={<Radio color="primary" size="small" />}
                label="Euclidean"
              />
              <FormControlLabel
                size="small"
                value="manhattan"
                control={<Radio color="primary" size="small" />}
                label="Manhattan"
              />
              <FormControlLabel
                size="small"
                value="chebyshev"
                control={<Radio color="primary" size="small" />}
                label="Chebyshev"
              />
              <FormControlLabel
                size="small"
                value="octile"
                control={<Radio color="primary" size="small" />}
                label="Octile"
              />
            </RadioGroup>
            {diag && heuristic[1] === "manhattan" && (
              <Typography variant="caption" color="error">
                Manhattan overestimates the cost of a diagonal move, so A* can
                return a path that is not the shortest one.
              </Typography>
            )}
          </FormControl>
        </Collapse>
        <ListItem
          button
          selected={algo === 2}
          disabled={anim}
          onClick={(event) => {
            handleAlgoClick(2);
          }}
        >
          Jump Point Search
        </ListItem>
        <Divider />
        <Typography
          variant="body2"
          color="textSecondary"
          className={classes.header}
        >
          Mazes
        </Typography>
        <ListItem
          button
          selected={maze === 0}
          disabled={anim}
          onClick={(event) => {
            handleMazeItemClick(0);
          }}
        >
          Kruskal
        </ListItem>
        <ListItem
          button
          selected={maze === 1}
          disabled={anim}
          onClick={(event) => {
            handleMazeItemClick(1);
          }}
        >
          Prim
        </ListItem>
        <ListItem
          button
          selected={maze === 2}
          disabled={anim}
          onClick={(event) => {
            handleMazeItemClick(2);
          }}
        >
          Recursive Division
        </ListItem>
      </List>
    </div>
  );

  return (
    <div className={classes.root}>
      <CssBaseline />
      <AppBar
        position="fixed"
        color="inherit"
        elevation={0}
        className={classes.appBar}
      >
        <Toolbar>
          <div className={classes.titlebar}>
            <IconButton
              color="inherit"
              aria-label="open drawer"
              edge="start"
              onClick={handleDrawerToggle}
              className={classes.menuButton}
            >
              <MenuIcon />
            </IconButton>
            <Typography variant="h6" className={classes.title}>
              Pathfinding Visualizer
            </Typography>
            <Button
              className={classes.toolButton}
              variant="contained"
              color="primary"
              disableElevation
              onClick={() => props.visualize()}
              disabled={anim}
            >
              Visualize
            </Button>
            <Button
              className={classes.toolButton}
              variant="text"
              disableElevation
              onClick={() => {
                props.clearGrid();
              }}
              disabled={anim}
            >
              Clear
            </Button>
            <Button
              variant="text"
              disableElevation
              onClick={() => {
                props.visualizeMaze();
              }}
              disabled={anim}
            >
              Maze
            </Button>
          </div>
        </Toolbar>
      </AppBar>
      <nav className={classes.drawer}>
        {/* The implementation can be swapped with js to avoid SEO duplication of links. */}
        <Hidden mdUp implementation="css">
          <SwipeableDrawer
            container={container}
            variant="temporary"
            onOpen={() => {
              setMobileOpen(true);
            }}
            open={mobileOpen}
            onClose={handleDrawerToggle}
            classes={{
              paper: classes.drawerPaper,
            }}
            ModalProps={{
              keepMounted: true, // Better open performance on mobile.
            }}
          >
            {drawer}
          </SwipeableDrawer>
        </Hidden>
        <Hidden smDown implementation="css">
          <Drawer
            classes={{
              paper: classes.drawerPaper,
            }}
            variant="permanent"
            open
          >
            <div className={classes.toolbar} />
            {drawer}
          </Drawer>
        </Hidden>
      </nav>
    </div>
  );
}

//Selecting the whole store re-rendered the entire navbar on every `visited` /
//`shortest` dispatch, i.e. once per animation frame. Only these six matter here.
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

export default connect(mapStateToProps, {
  selectAlgo,
  allowDiag,
  changeHeuristic,
  selectMaze,
  animateMaze,
})(NavBar);
