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
