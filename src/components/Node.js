import React from "react";

class Node extends React.PureComponent {
  render() {
    const {
      row,
      column,
      onMouseDown,
      onMouseEnterAndLeave,
      startNodeClass,
      endNodeClass,
      wallClass
    } = this.props;
    const statusClass = this.props.isStart
      ? startNodeClass
      : this.props.isEnd
      ? endNodeClass
      : this.props.isShortestPath
      ? "shortest-path"
      : this.props.isVisited
      ? "visited"
      : this.props.isWall
      ? wallClass
      : "";
    return (
      <td
        className={`node ${statusClass}`}
        ref={this.props.forwardRef}
        onMouseDown={event => onMouseDown(event, row, column)}
        onMouseEnter={() => onMouseEnterAndLeave(row, column)}
        onMouseLeave={() => onMouseEnterAndLeave(row, column)}
      ></td>
    );
  }
}

export default React.forwardRef((props, ref) => (
  <Node {...props} forwardRef={ref} />
));
