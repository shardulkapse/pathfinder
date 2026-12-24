import React from "react";
import { connect } from "react-redux";
import Card from "@material-ui/core/Card";
import Typography from "@material-ui/core/Typography";
import LinearProgress from "@material-ui/core/LinearProgress";
import { withStyles } from "@material-ui/core/styles";

const ShortestPathCard = withStyles({
  root: {
    width: "100%",
    padding: 20
  }
})(Card);

const ColorLinearProgress = withStyles({
  colorPrimary: {
    backgroundColor: "rgba(217, 143, 58, 0.25)"
  },
  barColorPrimary: {
    backgroundColor: "var(--shortest)"
  }
})(LinearProgress);

const Shortest = props => {
  const progress = (props.shortest * 100) / (props.open || 1);
  return (
    <ShortestPathCard>
      <Typography variant="body2" color="textSecondary">
        Shortest path
      </Typography>
      <Typography variant="h4" gutterBottom>{props.shortest}</Typography>
      <ColorLinearProgress variant="determinate" value={progress} />
    </ShortestPathCard>
  );
};

const mapStateToProps = state => {
  return {
    shortest: state.shortest,
    open: state.open
  };
};

export default connect(mapStateToProps)(Shortest);
