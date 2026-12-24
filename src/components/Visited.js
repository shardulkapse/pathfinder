import React from "react";
import { connect } from "react-redux";
import Card from "@material-ui/core/Card";
import Typography from "@material-ui/core/Typography";
import LinearProgress from "@material-ui/core/LinearProgress";
import { withStyles } from "@material-ui/core/styles";

const VisitedCard = withStyles({
  root: {
    width: "100%",
    padding: 20
  }
})(Card);

const Visited = props => {
  const progress = (props.visited * 100) / (props.open || 1);
  return (
    <VisitedCard>
      <Typography variant="body2" color="textSecondary">Visited</Typography>
      <Typography variant="h4" gutterBottom>{props.visited}</Typography>
      <LinearProgress variant="determinate" value={progress} />
    </VisitedCard>
  );
};

const mapStateToProps = state => {
  return {
    visited: state.visited,
    open: state.open
  };
};

export default connect(mapStateToProps)(Visited);
