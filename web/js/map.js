// CHART 1 - Choropleth map (D3).  Owner: Fatma Nurefsan Ates
//
//   polygons  countries from countries.geo.json (feature.id = ISO3)
//   colour    change in carbon intensity since 2015         row.ciChange  (same scale as scatter + parcoords)
//             grey = country not in the dataset or value missing
//   legend    diverging bar under the map, -300 (cleaner) .. +300 (dirtier) gCO2e/kWh
//
// Interaction: click a country -> State.toggleCountry(iso) (selected countries get a black
// outline and are drawn on top); countries outside the group filter or the parallel-coordinates
// brush fade out; hover shows a tooltip for state.year; zoom (1x-8x) and pan with the mouse,
// "Reset zoom" button returns to the full view.
const MapChart = {
  init(el, ctx) {
    this.el = el;
    el.innerHTML = ""; // clear stub

    const width = el.clientWidth || 800;
    const height = el.clientHeight || 500;

    // create tooltip
    this.tooltip = d3.select("body").append("div")
      .attr("class", "tooltip");   // styles in style.css

    this.svg = d3.select(el).append("svg")
      .attr("width", "100%")
      .attr("height", "100%")
      .attr("viewBox", `0 0 ${width} ${height}`)
      .style("background-color", "#f1f3f5");

    this.mapGroup = this.svg.append("g");

    // Fix Bermuda's polygon winding if D3 interprets it as covering the globe.
    // D3 uses the opposite winding convention from standard GeoJSON.
    this.geo = {
      ...ctx.data.geo,
      features: ctx.data.geo.features.map(feature => {
        if (feature.id !== "BMU" || !feature.geometry) return feature;

        const area = d3.geoArea(feature);

        // A small island should not occupy more than half the globe.
        if (area <= 2 * Math.PI) return feature;

        const geometry = feature.geometry;
        let coordinates;

        if (geometry.type === "Polygon") {
          coordinates = geometry.coordinates.map(ring =>
            ring.slice().reverse()
          );
        } else if (geometry.type === "MultiPolygon") {
          coordinates = geometry.coordinates.map(polygon =>
            polygon.map(ring => ring.slice().reverse())
          );
        } else {
          return feature;
        }

        return {
          ...feature,
          geometry: {
            ...geometry,
            coordinates
          }
        };
      })
    };

    // zoom and pan
    this.zoom = d3.zoom()
      .scaleExtent([1, 8])
      .on("zoom", (e) => this.mapGroup.attr("transform", e.transform));
    this.svg.call(this.zoom);

    // button that brings the map back to the full view
    d3.select(el).append("button")
      .attr("type", "button")
      .attr("class", "map-reset")
      .attr("title", "Show the whole map")
      .text("Reset zoom")
      .on("click", () => this.svg.transition().duration(300).call(this.zoom.transform, d3.zoomIdentity));

    // geographic projection and path generator
    this.projection = d3.geoNaturalEarth1()
      .fitSize([width, height], this.geo);
    this.path = d3.geoPath().projection(this.projection);

    // draw country polygons
    this.paths = this.mapGroup.selectAll("path")
      .data(this.geo.features)
      .join("path")
      .attr("d", this.path)
      .attr("vector-effect", "non-scaling-stroke")   // borders keep their width when zooming in
      .attr("cursor", "pointer")
      .on("click", (e, d) => {
        const iso = d.id;
        // toggle only if country exists in dataset
        if (ctx.data.countries[iso]) State.toggleCountry(iso);
      })
      .on("mouseover", () => this.tooltip.style("visibility", "visible"))
      .on("mousemove", (e, d) => {
        const iso = d.id;
        // use the latest context saved in update(), not the one from init (its state is stale)
        const c = this.ctx || ctx;
        const row = c.rowsForYear(c.state.year)?.get(iso);
        const countryName = ctx.data.countries[iso]?.name || iso;

        let html = `<strong>${countryName}</strong> (${c.state.year})<br>`;

        if (row) {
          if (row.ci != null) {
            html += `Carbon Intensity: ${row.ci.toFixed(1)} gCO2e/kWh<br>`;
          }

          if (row.ciChange != null) {
            const sign = row.ciChange > 0 ? "+" : "";
            html += `Change (since 2015): ${sign}${row.ciChange.toFixed(1)}`;
          }
        } else {
          html += "No data";
        }

        this.tooltip.html(html)
          .style("top", (e.pageY + 10) + "px")
          .style("left", (e.pageX + 10) + "px");
      })
      .on("mouseout", () => this.tooltip.style("visibility", "hidden"));
  },

  update(ctx) {
    this.ctx = ctx;
    const s = ctx.state;
    const yearData = ctx.rowsForYear(s.year);

    this.paths
      .attr("fill", d => {
        const row = yearData?.get(d.id);
        return row ? ctx.colors.forChange(row.ciChange) : ctx.colors.MISSING;
      })
      .attr("opacity", d => {
        const iso = d.id;
        const hasData = yearData?.has(iso);
        if (!hasData) return 1;

        // brush and group filter check
        const isVisible = ctx.isVisible(iso) && ctx.isBrushed(iso);
        return isVisible ? 1 : 0.15; // dim filtered countries
      })
      .attr("stroke", d => ctx.isSelected(d.id) ? "#000" : "#fff")
      .attr("stroke-width", d => ctx.isSelected(d.id) ? 1.5 : 0.5);

    // raise selected countries to the top
    this.paths.filter(d => ctx.isSelected(d.id)).raise();

    const legendBar = document.getElementById("legend-bar");
    const legendMin = document.getElementById("legend-min");
    const legendMid = document.getElementById("legend-mid");
    const legendMax = document.getElementById("legend-max");

    if (legendBar && legendMin && legendMid && legendMax) {
      legendBar.style.background =
        "linear-gradient(to right, #0072B2, #d4d4d4, #D55E00)";

      legendMin.textContent = "-300 (Cleaner)";
      legendMid.textContent = "0";
      legendMax.textContent = "+300 (Dirtier)";
    }
  }
};
