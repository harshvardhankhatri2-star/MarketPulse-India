/* MarketPulse — Public Energy Indicators */

document.addEventListener("DOMContentLoaded", async () => {

    const dashboard = document.getElementById("dashboard");

    if (!dashboard) return;

    const panel = document.createElement("section");

    panel.className = "bento-panel";
    panel.style.marginTop = "20px";

    panel.innerHTML = `
        <h2>Public Economic Indicators</h2>

        <div class="indicator-tabs"
             id="public-energy-tabs"></div>

        <div class="card" id="public-energy-display">

            <p id="energy-name">Loading energy data...</p>

            <h3 id="energy-value">—</h3>

            <p id="energy-change"></p>

            <small id="energy-date"></small>

            <p id="energy-source"></p>

        </div>

        <p class="heatmap-note" id="energy-status"></p>
    `;

    dashboard.append(panel);

    const $ = id => document.getElementById(id);

    try {

        const response = await fetch(
            "./data/public-energy.json",
            { cache: "no-store" }
        );

        if (!response.ok) {
            throw new Error("Public energy data unavailable.");
        }

        const database = await response.json();

        const indicators = Object.values(
            database.indicators || {}
        );

        if (!indicators.length) {
            throw new Error("No available indicators.");
        }

        function render(record) {

            $("energy-name").textContent = record.name;
            $("energy-name").style.fontWeight = "800";

            $("energy-value").textContent =
                record.value.toLocaleString("en-IN", {
                    maximumFractionDigits: 2
                }) + " " + record.unit;

            const change = record.change_percent;

            $("energy-change").textContent =
                Number.isFinite(change)
                    ? `${change > 0 ? "+" : ""}${change.toFixed(2)}%`
                    : "Change unavailable";

            $("energy-change").style.color =
                change > 0
                    ? "var(--positive)"
                    : change < 0
                        ? "var(--negative)"
                        : "var(--muted)";

            $("energy-date").textContent =
                "Observation date: " + record.observation_date;

            const source = document.createElement("a");

            source.href = record.source_url;
       source.textContent = `Source: ${record.source}`;
            source.target = "_blank";
            source.rel = "noopener noreferrer";
            source.style.color = "var(--accent)";

            $("energy-source").replaceChildren(source);

            const age = Date.now() -
                new Date(record.observation_date).getTime();

            $("energy-status").textContent =
                "Published daily observations. Not real-time. " +
                "Retrieved: " +
                new Date(database.updated_at)
                    .toLocaleString("en-IN") +

                (age > 7 * 86400000
                    ? " | Observation is over seven days old."
                    : "");
                    if (Number.isFinite(record.change_bps)) {
    const bps = record.change_bps;

    document.getElementById("energy-change").textContent =
        `${bps > 0 ? "+" : ""}${bps.toFixed(2)} bps`;
}

        }

        indicators.forEach((record, index) => {

            const button = document.createElement("button");

            button.type = "button";

            button.className = "indicator-tab" +
                (index === 0 ? " selected" : "");

            button.textContent = record.name;

            button.setAttribute(
                "aria-pressed",
                String(index === 0)
            );

            button.addEventListener("click", () => {

                $("public-energy-tabs")
                    .querySelectorAll("button")
                    .forEach(item => {

                        item.classList.toggle(
                            "selected",
                            item === button
                        );

                        item.setAttribute(
                            "aria-pressed",
                            String(item === button)
                        );

                    });

                render(record);

            });

            $("public-energy-tabs").append(button);

        });

        render(indicators[0]);

    } catch (error) {

        $("energy-name").textContent = error.message;

        $("energy-status").textContent =
            "The public data pipeline has not supplied a snapshot.";

    }

});