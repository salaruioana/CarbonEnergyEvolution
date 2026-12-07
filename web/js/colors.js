// Shared colour scales: one quantity -> one scale, in every view.
//   change since 2015 (gCO2e/kWh)  diverging, centred on 0: blue = cleaner, orange = dirtier
//   missing value                  neutral grey
const Colors = (() => {
  const MISSING = "#c9ced6";

  // we use a diverging color scale to point out which had an improvement (blue) and which decayed (orange)
  const change = d3.scaleDiverging(d3.piecewise(d3.interpolateRgb, ["#0072B2", "#d4d4d4", "#D55E00"]))
    .domain([-300, 0, 300])
    .clamp(true);

  // usage: Colors.forChange(-100) -> colour for a value, grey when the value is missing
  return {
    MISSING,
    change,
    forChange: (v) => (v == null ? MISSING : change(v)),
  };
})();
