/* MarketPulse v1.2 — Interface Controller */

(() => {

    "use strict";

    const root = document.documentElement;
    const sidebar = document.querySelector(".sidebar");

    if (!sidebar) return;

    let theme = "light";

    try {
        theme = localStorage.getItem("marketpulse_theme")
            === "dark" ? "dark" : "light";
    } catch {}

    root.dataset.theme = theme;

    const button = document.createElement("button");

    button.className = "theme-toggle";
    button.type = "button";

    function updateLabel() {

        button.textContent =
            root.dataset.theme === "dark"
                ? "☀ Light mode"
                : "☾ Dark mode";

    }

    button.addEventListener("click", () => {

        theme = root.dataset.theme === "dark"
            ? "light"
            : "dark";

        root.dataset.theme = theme;

        try {
            localStorage.setItem(
                "marketpulse_theme",
                theme
            );
        } catch {}

        updateLabel();

    });

    sidebar.append(button);

    updateLabel();

    const version = document.querySelector(".version");

    if (version) {
        version.textContent = "MarketPulse v1.2";
    }

})();
/* MarketPulse — Premium Component Controller */

(() => {

    "use strict";


    // =====================================
    // NOTIFICATION SYSTEM
    // =====================================

    const toastContainer =
        document.createElement("div");

    toastContainer.className =
        "toast-container";

    toastContainer.setAttribute(
        "aria-live",
        "polite"
    );

    document.body.append(toastContainer);


    function notify(message, error = false) {

        const toast =
            document.createElement("div");

        toast.className =
            error ? "toast error" : "toast";

        toast.textContent = message;

        toastContainer.append(toast);

        setTimeout(() => {

            toast.remove();

        }, 4500);

    }


    // =====================================
    // FILE UPLOAD COMPONENT
    // =====================================

    function enhanceUpload(id, title) {

        const input =
            document.getElementById(id);

        if (!input) return;

        if (input.closest(".upload-zone")) {
            return;
        }


        const zone =
            document.createElement("div");

        zone.className = "upload-zone";


        const icon =
            document.createElement("div");

        icon.className = "upload-icon";

        icon.innerHTML = `
            <svg
                width="25"
                height="25"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true">

                <path d="M12 16V4"/>
                <path d="m7 9 5-5 5 5"/>
                <path d="M4 16v4h16v-4"/>

            </svg>
        `;


        const heading =
            document.createElement("div");

        heading.className = "upload-title";
        heading.textContent = title;


        const description =
            document.createElement("div");

        description.className =
            "upload-description";

        description.textContent =
            "Drag and drop a CSV file or click to browse";


        const filename =
            document.createElement("div");

        filename.className = "upload-filename";

        filename.textContent =
            "Supported format: CSV";


        input.parentNode.insertBefore(zone, input);

        zone.append(
            icon,
            heading,
            description,
            filename,
            input
        );


        // Display selected filename

        input.addEventListener("change", () => {

            const file = input.files[0];

            if (!file) return;

            filename.textContent =
                file.name;

            zone.classList.add("file-selected");

        });


        // Drag-and-drop interaction

        zone.addEventListener("dragover", event => {

            event.preventDefault();

            zone.classList.add("dragging");

        });


        zone.addEventListener("dragleave", () => {

            zone.classList.remove("dragging");

        });


        zone.addEventListener("drop", event => {

            event.preventDefault();

            zone.classList.remove("dragging");

            if (input.disabled) return;

            const file =
                event.dataTransfer.files[0];

            if (!file) return;

            if (!file.name.toLowerCase().endsWith(".csv")) {

                notify(
                    "Please select a CSV file.",
                    true
                );

                return;

            }

            try {

                const transfer = new DataTransfer();

                transfer.items.add(file);

                input.files = transfer.files;

                input.dispatchEvent(
                    new Event("change", {
                        bubbles: true
                    })
                );

            } catch {

                notify(
                    "Please use the file browser instead.",
                    true
                );

            }

        });

    }


    enhanceUpload(
        "stock-file",
        "Upload NSE securities database"
    );

    enhanceUpload(
        "industry-file",
        "Upload industry classifications"
    );


    // =====================================
    // IMPORT RESULT NOTIFICATIONS
    // =====================================

    function observeStatus(id) {

        const target =
            document.getElementById(id);

        if (!target) return;

        let previous = target.textContent;

        const observer = new MutationObserver(() => {

            const message =
                target.textContent.trim();

            if (
                !message ||
                message === previous
            ) {
                return;
            }

            previous = message;

            if (/import failed/i.test(message)) {

                notify(message, true);

            } else if (/records imported/i.test(message)) {

                notify(message);

            }

        });

        observer.observe(target, {
            childList: true,
            characterData: true,
            subtree: true
        });

    }


    observeStatus("storage-status");

    observeStatus("industry-status");


    // =====================================
    // VERSION INDICATOR
    // =====================================

    const version =
        document.querySelector(".version");

    if (version) {

        version.textContent =
            "MarketPulse v1.2.1";

    }

})();
/* =========================================
   MarketPulse v1.2.2
   Dashboard and Navigation Controller
   ========================================= */

(() => {

    "use strict";

    const $ = id => document.getElementById(id);

    const sidebar = document.querySelector(".sidebar");
    const dashboard = $("dashboard");
    const header = document.querySelector(".main-content header");
    const nav = sidebar?.querySelector("nav");

    if (!sidebar || !dashboard || !nav) return;


    // =====================================
    // 1. NAVIGATION ICONS
    // =====================================

    const icons = {

        "Overview":
            '<rect x="3" y="3" width="7" height="7" rx="1.5"/>' +
            '<rect x="14" y="3" width="7" height="7" rx="1.5"/>' +
            '<rect x="3" y="14" width="7" height="7" rx="1.5"/>' +
            '<rect x="14" y="14" width="7" height="7" rx="1.5"/>',

        "Sector Analysis":
            '<path d="M3 3v18h18"/>' +
            '<path d="M8 16v-5M13 16V7M18 16V4"/>',

        "Stock Analysis":
            '<path d="M3 17l6-6 4 4 8-10"/>' +
            '<path d="M15 5h6v6"/>',

        "Event Intelligence":
            '<rect x="4" y="4" width="16" height="16" rx="2"/>' +
            '<path d="M8 9h8M8 13h8M8 17h5"/>',

        "Scenario Simulator":
            '<path d="M4 7h16M4 12h16M4 17h16"/>' +
            '<circle cx="9" cy="7" r="2" fill="currentColor"/>' +
            '<circle cx="15" cy="12" r="2" fill="currentColor"/>' +
            '<circle cx="8" cy="17" r="2" fill="currentColor"/>',

        "Portfolio":
            '<rect x="3" y="7" width="18" height="14" rx="2"/>' +
            '<path d="M8 7V4h8v3M3 13h18"/>',

        "Impact Intelligence":
            '<path d="M13 2L4 14h7l-1 8 10-12h-7z"/>'

    };


    const displayNames = {

        "Overview": "Overview",
        "Sector Analysis": "Sector Explorer",
        "Stock Analysis": "Stock Explorer",
        "Scenario Simulator": "Scenario Lab",
        "Event Intelligence": "Events",
        "Portfolio": "Portfolio",
        "Impact Intelligence": "Impact Intelligence"

    };


    function addIcon(button) {

        const page = button.dataset.page;

        const icon = document.createElement("span");

        icon.className = "nav-icon";

        icon.innerHTML = `
            <svg width="20" height="20"
                 viewBox="0 0 24 24"
                 fill="none"
                 stroke="currentColor"
                 stroke-width="1.7"
                 stroke-linecap="round"
                 stroke-linejoin="round"
                 aria-hidden="true">
                ${icons[page] || icons.Overview}
            </svg>
        `;

        const label = document.createElement("span");

        label.className = "nav-label";

        label.textContent =
            displayNames[page] || page;

        button.replaceChildren(icon, label);

        button.title = label.textContent;

        button.setAttribute(
            "aria-label",
            label.textContent
        );

    }


    nav.querySelectorAll(".nav-link").forEach(addIcon);


    // =====================================
    // 2. COLLAPSIBLE SIDEBAR
    // =====================================

    const collapse = document.createElement("button");

    collapse.className = "collapse-toggle";

    collapse.type = "button";

    collapse.textContent = "←";

    collapse.title = "Collapse navigation";

    sidebar.prepend(collapse);


    function setCollapsed(value) {

        document.body.classList.toggle(
            "sidebar-collapsed",
            value
        );

        collapse.textContent = value ? "→" : "←";

        collapse.setAttribute(
            "aria-expanded",
            String(!value)
        );

        collapse.setAttribute(
            "aria-label",
            value
                ? "Expand navigation"
                : "Collapse navigation"
        );

        try {

            localStorage.setItem(
                "marketpulse_sidebar",
                String(value)
            );

        } catch {}

    }


    collapse.addEventListener("click", () => {

        setCollapsed(
            !document.body.classList.contains(
                "sidebar-collapsed"
            )
        );

    });


    try {

        setCollapsed(
            localStorage.getItem(
                "marketpulse_sidebar"
            ) === "true"
        );

    } catch {}


    // =====================================
    // 3. GLOBAL STOCK SEARCH
    // =====================================

    if (header) {

        const search = document.createElement("input");

        search.type = "search";

        search.className = "global-search";

        search.placeholder = "Search stocks or companies...";

        search.setAttribute(
            "aria-label",
            "Search the stock database"
        );

        header.append(search);

        search.addEventListener("keydown", event => {

            if (event.key !== "Enter") return;

            const query = search.value.trim();

            if (!query) return;

            const stockButton = nav.querySelector(
                '[data-page="Stock Analysis"]'
            );

            stockButton?.click();

            const stockSearch = $("stock-search");

            if (stockSearch && !stockSearch.disabled) {

                stockSearch.value = query;

                stockSearch.dispatchEvent(
                    new Event("input", {
                        bubbles: true
                    })
                );

                stockSearch.focus();

            } else {

                $("stock-file")?.focus();

            }

        });

    }


    // =====================================
    // 4. BENTO DASHBOARD STRUCTURE
    // =====================================

    const grids = Array.from(
        dashboard.querySelectorAll(
            ":scope > .card-grid"
        )
    );

    const sectors = dashboard.querySelector(
        ":scope > .sector-grid"
    );


    function createPanel(title, content, className) {

        const panel = document.createElement("section");

        panel.className =
            "bento-panel " + className;

        const heading = document.createElement("h2");

        heading.textContent = title;

        panel.append(heading, content);

        return panel;

    }


    if (grids.length >= 2 && sectors) {

        const bento = document.createElement("div");

        bento.className = "bento-dashboard";

        // Remove old headings, but preserve every data card.

        dashboard.querySelectorAll(":scope > h2")
            .forEach(heading => heading.remove());

        bento.append(

            createPanel(
                "Market performance",
                grids[0],
                "bento-market"
            ),

            createPanel(
                "Economic monitor",
                grids[1],
                "bento-economics"
            ),

            createPanel(
                "Sector explorer",
                sectors,
                "bento-sectors"
            )

        );

        dashboard.prepend(bento);

    }


    // =====================================
    // 5. DEDICATED IMPACT INTELLIGENCE PAGE
    // =====================================

    const impactSection =
        $("market-data-status")?.closest("section");


    if (impactSection) {

        impactSection.id = "impact-intelligence";

        impactSection.hidden = true;

        const main = document.querySelector(
            ".main-content"
        );

        main.insertBefore(
            impactSection,
            main.querySelector("footer")
        );


        const impactButton = document.createElement("button");

        impactButton.type = "button";

        impactButton.className = "nav-link";

        impactButton.dataset.page = "Impact Intelligence";

        addIcon(impactButton);


        const overviewButton = nav.querySelector(
            '[data-page="Overview"]'
        );

        overviewButton.after(impactButton);


        // Preserve the existing navigation system.

        nav.querySelectorAll(".nav-link").forEach(button => {

            button.addEventListener("click", () => {

                impactSection.hidden = true;

            });

        });


        impactButton.addEventListener("click", () => {

            nav.querySelectorAll(".nav-link")
                .forEach(button => {

                    button.classList.toggle(
                        "active",
                        button === impactButton
                    );

                });

            [
                "dashboard",
                "stock-analysis",
                "sector-analysis",
                "simulator",
                "coming-soon"

            ].forEach(id => {

                const panel = $(id);

                if (panel) panel.hidden = true;

            });

            impactSection.hidden = false;

            $("page-title").textContent =
                "Impact Intelligence";

        });


        const shortcut = document.createElement("button");

        shortcut.className = "intelligence-shortcut";

        shortcut.innerHTML = `
            <span class="intelligence-eyebrow">
                MARKETPULSE INTELLIGENCE
            </span>

            <strong>
                What is moving the market?
            </strong>

            <span>
                Explore economic movements and their
                potential consequences across Indian sectors.
            </span>

            <span class="intelligence-action">
                Explore intelligence →
            </span>
        `;

        shortcut.addEventListener("click", () => {

            impactButton.click();

        });

        const bento = dashboard.querySelector(
            ".bento-dashboard"
        );

        if (bento) {

            bento.append(shortcut);

        } else {

            dashboard.append(shortcut);

        }

    }


    // =====================================
    // 6. VERSION
    // =====================================

    const version = document.querySelector(".version");

    if (version) {

        version.textContent = "MarketPulse v1.2.2";

    }

})();
/* =========================================
   MarketPulse v1.2.4
   Interactive Indicator Panels
   ========================================= */

(() => {

    "use strict";

    function createIndicatorTabs(selector) {

        const panel = document.querySelector(selector);

        if (!panel) return;

        const grid = panel.querySelector(".card-grid");

        if (!grid || panel.querySelector(".indicator-tabs")) {
            return;
        }

        const cards = Array.from(grid.children)
            .filter(card => card.classList.contains("card"));

        if (cards.length < 2) return;

        const tabs = document.createElement("div");

        tabs.className = "indicator-tabs";

        tabs.setAttribute("role", "tablist");

        tabs.setAttribute(
            "aria-label",
            panel.querySelector("h2")?.textContent
                || "Financial indicators"
        );

        const buttons = [];

        const prefix = selector.replace(/[^a-z0-9]/gi, "");

        const shortNames = {

            "Brent Crude Oil": "Crude Oil",

            "USD / INR": "USD/INR",

            "RBI Repo Rate": "Repo Rate",

            "Consumer Price Inflation": "Inflation"

        };


        function selectIndicator(index, focus = false) {

            cards.forEach((card, i) => {

                const active = i === index;

                card.hidden = !active;

                buttons[i].classList.toggle(
                    "selected",
                    active
                );

                buttons[i].setAttribute(
                    "aria-selected",
                    String(active)
                );

                buttons[i].tabIndex = active ? 0 : -1;

            });

            if (focus) {

                buttons[index].focus();

                buttons[index].scrollIntoView({

                    behavior: "smooth",

                    block: "nearest",

                    inline: "nearest"

                });

            }

        }


        cards.forEach((card, index) => {

            const name = card.querySelector("p")
                ?.textContent.trim() || "Indicator";

            const button = document.createElement("button");

            button.type = "button";

            button.className = "indicator-tab";

            button.textContent = shortNames[name] || name;

            button.id = `${prefix}-tab-${index}`;

            card.id = card.id || `${prefix}-panel-${index}`;

            button.setAttribute("role", "tab");

            button.setAttribute(
                "aria-controls",
                card.id
            );

            card.setAttribute("role", "tabpanel");

            card.setAttribute(
                "aria-labelledby",
                button.id
            );

            button.addEventListener("click", () => {

                selectIndicator(index, true);

            });

            buttons.push(button);

            tabs.append(button);

        });


        // Keyboard navigation

        tabs.addEventListener("keydown", event => {

            const current = buttons.indexOf(
                document.activeElement
            );

            if (current < 0) return;

            let next = current;

            if (event.key === "ArrowRight") {

                next = (current + 1) % buttons.length;

            } else if (event.key === "ArrowLeft") {

                next = (
                    current - 1 + buttons.length
                ) % buttons.length;

            } else if (event.key === "Home") {

                next = 0;

            } else if (event.key === "End") {

                next = buttons.length - 1;

            } else {

                return;

            }

            event.preventDefault();

            selectIndicator(next, true);

        });


        grid.before(tabs);

        grid.classList.add("indicator-display");

        selectIndicator(0);

    }


    // Apply tabs to both dashboard panels

    createIndicatorTabs(".bento-market");

    createIndicatorTabs(".bento-economics");


    const version = document.querySelector(".version");

    if (version) {

        version.textContent = "MarketPulse v1.2.4";

    }

})();
/* =========================================
   MarketPulse v1.2.5
   Impact Intelligence Tabs
   ========================================= */

(() => {

    "use strict";

    const results = document.getElementById(
        "current-impact-results"
    );

    if (!results) return;

    let activeFactor = null;

    let observer;

    const shortNames = {

        "Brent Crude Oil Futures": "Crude Oil",
        "Brent Crude Oil Spot": "Crude Oil",
        "Henry Hub Natural Gas Spot": "Natural Gas",

        "USD/INR": "USD/INR",

        "Gold Futures": "Gold",

        "Natural Gas Futures": "Natural Gas",

        "US 10-Year Treasury Yield": "Bond Yields",

        "RBI Repo Rate": "Repo Rate",

        "Consumer Price Inflation": "Inflation"

    };


    function buildImpactTabs() {

        // Prevent duplicate tab bars

        if (results.querySelector(".impact-tabs")) {
            return;
        }

        const nodes = Array.from(results.children);

        const groups = [];

        let current = null;


        // Group each economic factor with its analysis

        nodes.forEach(node => {

            if (node.tagName === "H2") {

                const heading = node.textContent.trim();

                const name = heading.replace(
                  /\s+[+-]?\d+(?:\.\d+)?\s*(?:%|bps|pp)$/,
                    ""
                );

                current = {
                    name: name,
                    nodes: []
                };

                groups.push(current);

            }

            if (current) {

                current.nodes.push(node);

            }

        });


        if (!groups.length) return;


        // Temporarily stop observing DOM changes

        observer.disconnect();

        try {

            const tabs = document.createElement("div");

            tabs.className =
                "indicator-tabs impact-tabs";

            tabs.setAttribute("role", "tablist");

            tabs.setAttribute(
                "aria-label",
                "Economic impact factors"
            );

            const wrapper = document.createElement("div");

            wrapper.className = "impact-tab-content";

            const buttons = [];

            const panels = [];


            function selectFactor(index, focus = false) {

                activeFactor = groups[index].name;

                buttons.forEach((button, i) => {

                    const selected = i === index;

                    button.classList.toggle(
                        "selected",
                        selected
                    );

                    button.setAttribute(
                        "aria-selected",
                        String(selected)
                    );

                    button.tabIndex = selected ? 0 : -1;

                    panels[i].hidden = !selected;

                });

                if (focus) {

                    buttons[index].focus();

                    buttons[index].scrollIntoView({
                        block: "nearest",
                        inline: "nearest"
                    });

                }

            }


            groups.forEach((group, index) => {

                const button =
                    document.createElement("button");

                button.type = "button";

                button.className = "indicator-tab";

                button.textContent =
                    shortNames[group.name] ||
                    group.name;

                button.id = `impact-tab-${index}`;

                button.setAttribute("role", "tab");

                button.setAttribute(
                    "aria-controls",
                    `impact-panel-${index}`
                );


                const panel =
                    document.createElement("section");

                panel.className = "impact-factor-panel";

                panel.id = `impact-panel-${index}`;

                panel.setAttribute("role", "tabpanel");

                panel.setAttribute(
                    "aria-labelledby",
                    button.id
                );

                panel.append(...group.nodes);

                button.addEventListener("click", () => {

                    selectFactor(index, true);

                });

                buttons.push(button);

                panels.push(panel);

                tabs.append(button);

                wrapper.append(panel);

            });


            // Keyboard navigation

            tabs.addEventListener("keydown", event => {

                const index = buttons.indexOf(
                    document.activeElement
                );

                if (index < 0) return;

                let next = index;

                if (event.key === "ArrowRight") {

                    next = (index + 1) % buttons.length;

                } else if (event.key === "ArrowLeft") {

                    next = (
                        index - 1 + buttons.length
                    ) % buttons.length;

                } else if (event.key === "Home") {

                    next = 0;

                } else if (event.key === "End") {

                    next = buttons.length - 1;

                } else {

                    return;

                }

                event.preventDefault();

                selectFactor(next, true);

            });


            results.prepend(tabs, wrapper);


            // Restore the selected factor after refresh

            const previous = groups.findIndex(
                group => group.name === activeFactor
            );

            selectFactor(previous >= 0 ? previous : 0);

        } finally {

            observer.observe(results, {
                childList: true
            });

        }

    }


    // Rebuild tabs when financial analysis updates

    observer = new MutationObserver(() => {

        buildImpactTabs();

    });

    observer.observe(results, {
        childList: true
    });

    buildImpactTabs();


    const version = document.querySelector(".version");

    if (version) {

        version.textContent = "MarketPulse v1.2.5";

    }

})();
/* =========================================
   MarketPulse v1.4.1
   Focused Economic Intelligence Interface
   ========================================= */

document.addEventListener("DOMContentLoaded", () => {

    "use strict";

    const $ = id => document.getElementById(id);

    const nav = document.querySelector(".sidebar nav");

    if (!nav) return;


    // =====================================
    // 1. CLEAN UP NAVIGATION
    // =====================================

    const hiddenPages = [

        "Portfolio",

        "Stock Analysis",

        "Sector Analysis",

        "Event Intelligence"

    ];

    nav.querySelectorAll(".nav-link").forEach(button => {

        if (hiddenPages.includes(button.dataset.page)) {

            button.hidden = true;

        }

    });


    // Remove global stock search temporarily

    document.querySelector(".global-search")
        ?.remove();


    // Hide the decorative sector grid

    const sectorPanel = document.querySelector(
        ".bento-sectors"
    );

    if (sectorPanel) {
        sectorPanel.hidden = true;
    }


    // =====================================
    // 2. HISTORICAL RESEARCH PAGE
    // =====================================

    const chartPanel = $("historical-chart")
        ?.closest("section") || $("public-methodology");
    const researchTitle = globalThis.MarketPulsePublic ? "Data & Methodology" : "Historical Research";

    const main = document.querySelector(
        ".main-content"
    );

    if (chartPanel && main) {

        chartPanel.id = "historical-research";

        chartPanel.hidden = true;

        main.insertBefore(
            chartPanel,
            main.querySelector("footer")
        );


        const historyButton =
            document.createElement("button");

        historyButton.type = "button";

        historyButton.className = "nav-link";

        historyButton.dataset.page = researchTitle;

        historyButton.title = researchTitle;

        historyButton.setAttribute(
            "aria-label",
            researchTitle
        );

        historyButton.innerHTML = `
            <span class="nav-icon"
                  aria-hidden="true">↗</span>

            <span class="nav-label">
                ${researchTitle}
            </span>
        `;


        // Hide research page when navigating elsewhere

        nav.querySelectorAll(".nav-link")
            .forEach(button => {

                button.addEventListener("click", () => {

                    chartPanel.hidden = true;

                    const title = $("page-title");

                    if (
                        title &&
                        button.dataset.page === "Scenario Simulator"
                    ) {

                        title.textContent = "Scenario Lab";

                    }

                });

            });


        historyButton.addEventListener("click", () => {

            nav.querySelectorAll(".nav-link")
                .forEach(button => {

                    button.classList.toggle(
                        "active",
                        button === historyButton
                    );

                });


            [

                "dashboard",

                "stock-analysis",

                "sector-analysis",

                "simulator",

                "coming-soon",

                "impact-intelligence"

            ].forEach(id => {

                const panel = $(id);

                if (panel) {
                    panel.hidden = true;
                }

            });


            chartPanel.hidden = false;

            $("page-title").textContent =
                researchTitle;


            // Allow Chart.js to resize after becoming visible

            requestAnimationFrame(() => {

                if (typeof Chart !== "undefined" && $("historical-chart")) {

                    Chart.getChart(
                        $("historical-chart")
                    )?.resize();

                }

            });

        });


        nav.append(historyButton);

    }


    // =====================================
    // 3. IMPACT CLASSIFICATION FILTERS
    // =====================================

    const results = $("current-impact-results");

    if (results) {

        let selectedFilter = "all";

        const filters = document.createElement("div");

        filters.className = "impact-filters";

        filters.setAttribute(
            "role",
            "group"
        );

        filters.setAttribute(
            "aria-label",
            "Filter economic impacts"
        );


        const options = {

            all: "All Impacts",

            positive: "Potentially Positive",

            negative: "Potentially Negative",

            conditional: "Conditional"

        };


        const emptyMessage =
            document.createElement("p");

        emptyMessage.className = "impact-filter-empty";

        emptyMessage.textContent =
            "No impacts match this filter.";

        emptyMessage.hidden = true;


        function applyFilter() {

            const cards = Array.from(

                results.querySelectorAll(".impact-card")

            );

            cards.forEach(card => {

                card.hidden =

                    selectedFilter !== "all" &&

                    !card.classList.contains(
                        selectedFilter
                    );

            });


            const activePanel = results.querySelector(
                ".impact-factor-panel:not([hidden])"
            );

            const visibleCards = cards.filter(card =>

                !card.hidden &&

                (
                    !activePanel ||
                    activePanel.contains(card)
                )

            );

            emptyMessage.hidden =

                cards.length === 0 ||
                selectedFilter === "all" ||
                visibleCards.length > 0;

        }


        for (const [value, label]
            of Object.entries(options)) {

            const button =
                document.createElement("button");

            button.type = "button";

            button.className =

                "impact-filter" +

                (value === "all" ? " selected" : "");

            button.textContent = label;

            button.dataset.filter = value;

            button.setAttribute(
                "aria-pressed",
                String(value === "all")
            );


            button.addEventListener("click", () => {

                selectedFilter = value;

                filters.querySelectorAll("button")
                    .forEach(item => {

                        const active = item === button;

                        item.classList.toggle(
                            "selected",
                            active
                        );

                        item.setAttribute(
                            "aria-pressed",
                            String(active)
                        );

                    });

                applyFilter();

            });

            filters.append(button);

        }


        results.before(filters);

        results.after(emptyMessage);


        // Preserve filters during automatic updates

        new MutationObserver(applyFilter).observe(
            results,
            {
                childList: true,
                subtree: true
            }
        );


        // Recalculate when economic factor tabs change

        results.addEventListener("click", () => {

            requestAnimationFrame(applyFilter);

        });

        results.addEventListener("keydown", () => {

            requestAnimationFrame(applyFilter);

        });

        applyFilter();

    }


    // =====================================
    // 4. VERSION UPDATE
    // =====================================

    const version =
        document.querySelector(".version");

    if (version) {

        version.textContent =
            "MarketPulse v1.4.1";

    }

});
/* =========================================
   /* =========================================
   MarketPulse v1.4.3
   Sector Intelligence Pop-up
   ========================================= */

document.addEventListener("DOMContentLoaded", () => {

    "use strict";

    const results = document.getElementById(
        "current-impact-results"
    );

    if (!results) return;


    const directions = {

        positive: ["↑", "Potentially positive"],

        negative: ["↓", "Potentially negative"],

        conditional: ["↔", "Conditional impact"],

        neutral: ["—", "No measured change"]

    };


    // =====================================
    // CREATE THE FLOATING RESEARCH WINDOW
    // =====================================

    const dialog = document.createElement("dialog");

    dialog.className = "sector-research-dialog";

    dialog.id = "sector-research-dialog";

    dialog.setAttribute(
        "aria-labelledby",
        "sector-popup-title"
    );

    dialog.innerHTML = `

        <div class="sector-popup-header">

            <h2 id="sector-popup-title">
                Sector Intelligence
            </h2>

            <button
                type="button"
                class="sector-popup-close"
                aria-label="Close sector analysis">
                ×
            </button>

        </div>

        <p class="sector-popup-factor"></p>

        <div class="sector-popup-content"></div>

    `;

    document.body.append(dialog);


    const popupContent = dialog.querySelector(
        ".sector-popup-content"
    );

    const popupFactor = dialog.querySelector(
        ".sector-popup-factor"
    );

    const popupTitle = dialog.querySelector(
        "#sector-popup-title"
    );


    let activeSector = null;
    let lastContent = null;


    // Close button

    dialog.querySelector(".sector-popup-close")
        .addEventListener("click", () => {

            dialog.close();

        });


    // Close when clicking outside

    dialog.addEventListener("click", event => {

        if (event.target !== dialog) return;

        const bounds =
            dialog.getBoundingClientRect();

        if (
            event.clientX < bounds.left ||
            event.clientX > bounds.right ||
            event.clientY < bounds.top ||
            event.clientY > bounds.bottom
        ) {

            dialog.close();

        }

    });


    dialog.addEventListener("close", () => {

        activeSector = null;

        lastContent = null;

    });


    // =====================================
    // DISPLAY SELECTED SECTOR
    // =====================================

    function showSector(card, panel, name) {

        const factorHeading =
            panel.querySelector("h2")?.textContent || "";

        const signature =
            factorHeading + "|" + card.textContent;

        if (
            dialog.open &&
            signature === lastContent
        ) {
            return;
        }

        lastContent = signature;

        popupTitle.textContent = name;

        popupFactor.textContent = factorHeading;


        const copy = card.cloneNode(true);

        copy.hidden = false;

        copy.removeAttribute("id");

        copy.querySelectorAll("[id]").forEach(node => {

            node.removeAttribute("id");

        });

        copy.querySelector("h3")?.remove();


        const estimate = document.createElement("div");

        estimate.className = "sector-estimate-status";

        estimate.textContent =
            "Estimated sector return: pending statistical validation.";

        copy.prepend(estimate);


        copy.querySelectorAll("details").forEach(details => {

            details.open = true;

        });


        const scrollPosition = popupContent.scrollTop;

        popupContent.replaceChildren(copy);
        if (window.MarketPulseStatistics) {

    window.MarketPulseStatistics.render(

        copy,

        name,

        factorHeading

    );

} else {

    const warning = document.createElement("p");

    warning.textContent =

        "Statistical interface has not loaded.";

    copy.append(warning);

}

        popupContent.scrollTop = scrollPosition;


        if (!dialog.open) {

            dialog.showModal();

        }

    }


    // =====================================
    // BUILD SECTOR BUTTONS
    // =====================================

    function buildSectorButtons() {

        const panels = results.querySelectorAll(
            ".impact-factor-panel"
        );

        panels.forEach(panel => {

            const factorName = panel.querySelector("h2")
                ?.textContent.trim().replace(
                    /\s+[+-]?\d+(?:\.\d+)?\s*(?:%|bps|pp)$/,
                    ""
                ) || panel.id;


            if (panel.querySelector(".sector-impact-grid")) {

                return;

            }


            const cards = Array.from(panel.children)
                .filter(node =>
                    node.classList.contains("impact-card")
                );

            if (!cards.length) return;


            const grid = document.createElement("div");

            grid.className = "sector-impact-grid";


            cards.forEach(card => {

                const name = card.querySelector("h3")
                    ?.textContent.trim() || "Sector";


                const direction = Object.keys(directions)
                    .find(key =>
                        card.classList.contains(key)
                    ) || "neutral";


                const wrapper =
                    document.createElement("div");

                wrapper.className = "sector-disclosure";


                const button =
                    document.createElement("button");

                button.type = "button";

               button.className = "sector-impact-button";
button.dataset.impact = direction;
                button.dataset.sector = name;

                button.dataset.factor = factorName;

                button.setAttribute(
                    "aria-haspopup",
                    "dialog"
                );

                button.setAttribute(
                    "aria-controls",
                    dialog.id
                );


                const arrow =
                    document.createElement("span");

                arrow.className = "sector-direction-arrow";

                arrow.textContent =
                    directions[direction][0];


                const label =
                    document.createElement("span");

                label.textContent = name;


                button.append(arrow, label);

                button.title = directions[direction][1];


                button.setAttribute(
                    "aria-label",
                    name + ": " + directions[direction][1]
                );


                button.addEventListener("click", () => {

                    activeSector = {

                        factor: factorName,

                        name: name

                    };

                    showSector(card, panel, name);

                });


                wrapper.append(button, card);

                grid.append(wrapper);


                // Restore an open popup after data refresh

                if (
                    dialog.open &&
                    activeSector?.factor === factorName &&
                    activeSector?.name === name
                ) {

                    showSector(card, panel, name);

                }

            });


            panel.append(grid);

        });


        // Do not leave obsolete information in an open popup

        if (dialog.open && activeSector) {

            const available = Array.from(
                results.querySelectorAll(".sector-impact-button")
            ).some(button =>

                button.dataset.factor === activeSector.factor &&
                button.dataset.sector === activeSector.name

            );

            if (!available) {

                popupContent.textContent =
                    "Updated analysis is unavailable for this sector.";

                lastContent = null;

            }

        }

    }


    // Rebuild following automatic market refresh

    new MutationObserver(buildSectorButtons).observe(
        results,
        {
            childList: true,
            subtree: true
        }
    );


    buildSectorButtons();


    const version = document.querySelector(".version");

    if (version) {

        version.textContent = "MarketPulse v3.1";

    }

});