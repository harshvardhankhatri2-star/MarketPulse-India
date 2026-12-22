/* Public data coverage and methodology. No private market feeds. */
(function (root) {
    "use strict";
    if (!root.MarketPulsePublic) return;
    const dashboard = document.getElementById("dashboard");
    if (!dashboard) return;
    const panel = document.createElement("section");
    panel.id = "public-methodology";
    panel.className = "bento-panel";
    panel.innerHTML = `
        <h2>Economic data coverage</h2>
        <p id="coverage-status" role="status">Waiting for published observations…</p>
        <div class="table-container release-table">
            <table class="stock-table">
                <thead><tr><th scope="col">Indicator / source</th><th scope="col">Latest</th>
                <th scope="col">Previous</th><th scope="col">Change</th><th scope="col">Status</th></tr></thead>
                <tbody id="coverage-rows"></tbody>
            </table>
        </div>
        <h2>Product guide</h2>
        <div class="release-methods">
            <article class="card"><h3>1. Start with Overview</h3><p>Select an indicator to see its latest published value, change, source and observation date. A successful refresh does not mean a new observation exists.</p></article>
            <article class="card"><h3>2. Explore Impact Intelligence</h3><p>Choose an economic factor and a sector to inspect its possible exposure and illustrative companies. Stale or missing observations cannot support a current directional assessment.</p></article>
            <article class="card"><h3>3. Test a scenario</h3><p>In Scenario Lab, choose a single factor or enter multiple shocks. Use Try a sample to explore a combined scenario. These are hypothetical changes, not forecasts.</p></article>
            <article class="card"><h3>4. Check data quality</h3><p>Use the coverage table to compare observation dates and source values. Refresh data checks the published snapshot now; the visible page checks automatically every minute. Source collection is scheduled every four hours and may be delayed.</p></article>
        </div>
        <h2>How to interpret the analysis</h2>
        <div class="release-methods">
            <article class="card"><h3>Impact Intelligence</h3><p>Economic relationships are qualitative. A directional effect depends on the business model, input costs, pricing power, contracts and other conditions. Company examples are illustrative.</p></article>
            <article class="card"><h3>Scenario Lab</h3><p>Combine hypothetical changes. Opposing directions remain mixed; shock sizes do not determine the qualitative label. A rise in USD/INR means a weaker rupee.</p></article>
            <article class="card"><h3>Historical research</h3><p>The local engine estimates conditional associations with lagged factors and a same-day NIFTY control. Chronological testing compares model errors with market-only and zero-return benchmarks. Confidence intervals cover coefficient uncertainty, not future price risk.</p></article>
            <article class="card"><h3>Data availability</h3><p>Published data can be delayed or revised. Public deployment includes six economic indicators when available. NSE/BSE quotes, company databases, historical charts and numerical stock estimates require separately sourced data and remain in the local workspace.</p></article>
        </div>
        <p class="heatmap-note">Educational research only. Results are not investment recommendations.</p>`;
    dashboard.append(panel);
    const format = (n, unit) => Number.isFinite(n)
        ? n.toLocaleString("en-IN", { maximumFractionDigits: 4 }) + " " + (unit || "") : "—";
    const addCell = (row, content) => {
        const cell = document.createElement("td");
        if (typeof content === "string") cell.textContent = content;
        else cell.append(content);
        row.append(cell);
    };
    function render(snapshot) {
        const tbody = document.getElementById("coverage-rows");
        const status = document.getElementById("coverage-status");
        tbody.replaceChildren();
        const records = Object.values(snapshot?.indicators || {});
        let recent = 0;
        for (const r of records) {
            const quality = root.MarketPulseQuality.inspect(r, snapshot.updated_at);
            if (quality.usable) recent++;
            const row = document.createElement("tr");
            const source = document.createElement("div");
            const title = document.createElement("strong");
            title.textContent = r.name;
            source.append(title, document.createElement("br"));
            const link = document.createElement("a");
            if (typeof r.source_url === "string" && /^https:\/\//i.test(r.source_url)) {
                link.href = r.source_url;
                link.target = "_blank";
                link.rel = "noopener noreferrer";
            }
            link.textContent = r.source || "Source unavailable";
            source.append(link);
            addCell(row, source);
            addCell(row, format(r.value, r.unit) + " · " + (r.observation_period || r.observation_date || "—"));
            addCell(row, format(r.previous_value, r.unit) + " · " + (r.previous_period || r.previous_date || "—"));
            const change = Number.isFinite(r.change_bps) ? format(r.change_bps, "bps")
                : Number.isFinite(r.change_pp) ? format(r.change_pp, "pp") : format(r.change_percent, "%");
            addCell(row, change);
            addCell(row, quality.label);
            tbody.append(row);
        }
        status.textContent = records.length
            ? recent + " of " + records.length + " recent observations. Snapshot: " +
                new Date(snapshot.updated_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) + " IST"
            : "Economic snapshot unavailable. Refresh or check the source workflow.";
    }
    root.MarketPulseCoverage = { render };
})(globalThis);
