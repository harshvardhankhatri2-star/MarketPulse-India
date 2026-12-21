/* MarketPulse v1.2.3 — Historical Research */

(() => {

    "use strict";
    if (globalThis.MarketPulsePublic) return;

    let assets = [];
    let chart = null;
    let range = 12;

    const dashboard =
        document.getElementById("dashboard");

    if (!dashboard) return;

    const panel = document.createElement("section");

    panel.className = "bento-panel";

    panel.style.gridColumn = "1 / -1";
    panel.style.marginTop = "18px";

    panel.innerHTML = `

        <h2>Historical Market Performance</h2>

        <p id="chart-status">
            Loading historical observations...
        </p>

        <div class="chart-controls">

            <select id="chart-asset"
                    aria-label="Select financial asset">
            </select>

            <div id="chart-ranges">

                <button data-months="1">1M</button>
                <button data-months="3">3M</button>
                <button data-months="6">6M</button>
                <button data-months="12"
                        class="selected">1Y</button>
                <button data-months="36">3Y</button>
                <button data-months="60">5Y</button>

            </div>

        </div>

        <div class="chart-statistics">

            <article class="card">
                <p>Latest selected value</p>
                <h3 id="chart-price">—</h3>
            </article>

            <article class="card">
                <p>Period return</p>
                <h3 id="chart-return">—</h3>
            </article>

            <article class="card">
                <p>Period high</p>
                <h3 id="chart-high">—</h3>
            </article>

            <article class="card">
                <p>Period low</p>
                <h3 id="chart-low">—</h3>
            </article>

        </div>

        <div class="chart-canvas">

            <canvas id="historical-chart"
                    aria-label="Historical price chart"
                    role="img"></canvas>

        </div>

        <p id="chart-source"></p>

    `;

    dashboard.append(panel);

    const $ = id => document.getElementById(id);

    const format = value =>
        value.toLocaleString("en-IN", {
            maximumFractionDigits: 2
        });

    function renderChart() {

        const asset = assets.find(
            item => item.symbol === $("chart-asset").value
        );

        if (!asset || !asset.prices.length) return;

        const lastDate = new Date(
            asset.prices.at(-1).date + "T00:00:00Z"
        );

        const cutoff = new Date(lastDate);

        cutoff.setUTCMonth(
            cutoff.getUTCMonth() - range
        );

        const selected = asset.prices.filter(
            row => new Date(
                row.date + "T00:00:00Z"
            ) >= cutoff
        );

        if (!selected.length) return;

        const values = selected.map(row => row.price);

        const first = values[0];
        const latest = values.at(-1);

        const performance = first > 0
            ? (latest / first - 1) * 100
            : null;

        $("chart-price").textContent = format(latest);

        $("chart-return").textContent =
            performance === null
                ? "N/A"
                : `${performance > 0 ? "+" : ""}` +
                  `${performance.toFixed(2)}%`;

        $("chart-return").style.color =
            performance === null
                ? "var(--muted)"
                : performance >= 0
                    ? "var(--positive)"
                    : "var(--negative)";

        $("chart-high").textContent =
            format(Math.max(...values));

        $("chart-low").textContent =
            format(Math.min(...values));

        const styles = getComputedStyle(
            document.documentElement
        );

        const color = styles
            .getPropertyValue("--positive").trim();

        const muted = styles
            .getPropertyValue("--muted").trim();

        const border = styles
            .getPropertyValue("--border").trim();

        if (chart) chart.destroy();

        chart = new Chart(
            $("historical-chart"),
            {
                type: "line",

                data: {
                    labels: selected.map(row => row.date),

                    datasets: [{
                        label: asset.name,
                        data: values,
                        borderColor: color,
                        backgroundColor: color + "18",
                        borderWidth: 2,
                        pointRadius: 0,
                        pointHoverRadius: 5,
                        fill: true,
                        tension: 0
                    }]
                },

                options: {
                    responsive: true,

                    maintainAspectRatio: false,

                    interaction: {
                        mode: "index",
                        intersect: false
                    },

                    plugins: {
                        legend: {
                            display: false
                        }
                    },

                    scales: {
                        x: {
                            ticks: {
                                color: muted,
                                maxTicksLimit: 8,
                                maxRotation: 0
                            },

                            grid: {
                                display: false
                            }
                        },

                        y: {
                            ticks: {
                                color: muted
                            },

                            grid: {
                                color: border
                            }
                        }
                    }
                }
            }
        );

        $("chart-status").textContent =
            asset.name + " | " +
            selected.length + " observations";

        $("chart-source").textContent =
            selected[0].date + " to " +
            selected.at(-1).date +
            " | " + asset.price_type +
            " | Yahoo Finance via yfinance";

    }

    $("chart-asset").addEventListener(
        "change",
        renderChart
    );

    document.querySelectorAll(
        "#chart-ranges button"
    ).forEach(button => {

        button.addEventListener("click", () => {

            range = Number(button.dataset.months);

            document.querySelectorAll(
                "#chart-ranges button"
            ).forEach(item => {

                item.classList.toggle(
                    "selected",
                    item === button
                );

            });

            renderChart();

        });

    });

    new MutationObserver(renderChart).observe(
        document.documentElement,
        {
            attributes: true,
            attributeFilter: ["data-theme"]
        }
    );

    async function initialize() {

        try {

            if (typeof Chart === "undefined") {

                throw new Error(
                    "Chart library could not load."
                );

            }

            const response = await fetch(
                "./data/historical-charts.json",
                { cache: "no-store" }
            );

            if (!response.ok) {

                throw new Error(
                    "Historical dataset unavailable."
                );

            }

            const data = await response.json();

            assets = data.assets || [];

            if (!assets.length) {

                throw new Error(
                    "No historical assets found."
                );

            }

            $("chart-asset").replaceChildren(
                ...assets.map(asset =>
                    new Option(asset.name, asset.symbol)
                )
            );

            if (assets.some(a => a.symbol === "^NSEI")) {

                $("chart-asset").value = "^NSEI";

            }

            renderChart();

        } catch (error) {

            $("chart-status").textContent =
                error.message +
                " Run the historical exporter locally.";

        }

    }

    initialize();

})();