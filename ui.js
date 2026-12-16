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