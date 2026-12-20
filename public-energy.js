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

            <p id="energy-name">Loading economic data...</p>

            <h3 id="energy-value">—</h3>

            <p id="energy-change"></p>

            <small id="energy-date"></small>

            <p id="energy-source"></p>

        </div>

        <p class="heatmap-note" id="energy-status"></p>
    `;

    dashboard.append(panel);

    const $ = id => document.getElementById(id);

    let selectedName = null;
    let refreshing = false;
    async function refresh() {
      if (refreshing) return;
      refreshing = true;
      try {

        const response = await fetch(
            "./data/public-energy.json",
            { cache: "no-store" }
        );

        if (!response.ok) {
            throw new Error("Public economic data unavailable.");
        }

        const database = await response.json();

        const indicators = Object.values(
            database.indicators || {}
        );

        if (!indicators.length) {
            throw new Error("No available indicators.");
        }

        if (!indicators.some(record => record.name === selectedName)) {
            selectedName = indicators[0].name;
        }
        $("public-energy-tabs").replaceChildren();

        function render(record) {

            $("energy-name").textContent = record.name;
            $("energy-name").style.fontWeight = "800";

            $("energy-value").textContent =
                Number.isFinite(record.value)
                    ? record.value.toLocaleString("en-IN", {
                        maximumFractionDigits: 2
                    }) + " " + record.unit
                    : "—";

            const quality = MarketPulseQuality.inspect(record, database.updated_at);
            const isYield = Number.isFinite(record.change_bps);
            const isInflation = Number.isFinite(record.change_pp);
            const change = isYield ? record.change_bps : isInflation ? record.change_pp : record.change_percent;

            $("energy-change").textContent =
                Number.isFinite(change)
                    ? `${change > 0 ? "+" : ""}${change.toFixed(2)}${isYield ? " bps" : isInflation ? " pp" : "%"}`
                    : "Change unavailable";

            $("energy-change").style.color =
                change > 0
                    ? "var(--positive)"
                    : change < 0
                        ? "var(--negative)"
                        : "var(--muted)";

            $("energy-date").textContent =
                record.observation_period ? "Reference month: " + record.observation_period :
                    "Observation date: " + (record.observation_date || "Unavailable");

            const source = document.createElement("a");

            source.href = record.source_url;
            source.textContent = `Source: ${record.source}`;
            source.target = "_blank";
            source.rel = "noopener noreferrer";
            source.style.color = "var(--accent)";

            $("energy-source").replaceChildren(source);

            $("energy-status").textContent =
                quality.label + " | " + (record.frequency || "Published observations") + ", not real-time. " +
                (record.note ? record.note + " " : "") +
                "Snapshot: " + new Date(database.updated_at)
                    .toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) +
                " IST" +
                (Number.isFinite(quality.ageDays)
                    ? " | Observation age: " + quality.ageDays + " day(s)." : "");
            $("energy-status").style.color = quality.usable
                ? "var(--muted)" : "var(--negative)";

        }

        indicators.forEach(record => {

            const button = document.createElement("button");

            button.type = "button";

            button.className = "indicator-tab" +
                (record.name === selectedName ? " selected" : "");

            button.textContent = record.name;

            button.setAttribute(
                "aria-pressed",
                String(record.name === selectedName)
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

                selectedName = record.name;
                render(record);

            });

            $("public-energy-tabs").append(button);

        });

        render(indicators.find(record => record.name === selectedName));

    } catch (error) {

        $("energy-name").textContent = error.message;
        $("energy-value").textContent = "—";
        $("energy-change").textContent = "";
        $("energy-date").textContent = "";
        $("energy-source").replaceChildren();
        $("public-energy-tabs").replaceChildren();

        $("energy-status").textContent =
            "The public data pipeline has not supplied a snapshot.";

      } finally {
        refreshing = false;
      }
    }
    await refresh();
    setInterval(() => { if (!document.hidden) refresh(); }, 60000);
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) refresh();
    });
});