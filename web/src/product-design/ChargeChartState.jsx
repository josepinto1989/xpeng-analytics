import React from "react";
import "./charge-workspace.css";

export default function ChargeChartState({ loading, message, height, children }) {
  return <div className="charge-chart-state" style={{ minBlockSize: height }}>
    {loading ? <div className="charge-chart-placeholder" role="status">
      <div className="charge-chart-skeleton" aria-hidden="true"><i/><i/><i/><i/></div>
      <span>{message}</span>
    </div> : children || <p className="charge-chart-placeholder" role="status">{message}</p>}
  </div>;
}
