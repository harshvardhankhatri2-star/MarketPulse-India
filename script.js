
const navLinks = document.querySelectorAll(".nav-link");

const dashboard = document.getElementById("dashboard");
const pageTitle = document.getElementById("page-title");
const comingSoon = document.getElementById("coming-soon");
const sectionTitle = document.getElementById("section-title");

navLinks.forEach(function (link) {

    link.addEventListener("click", function () {

        navLinks.forEach(function (item) {
            item.classList.remove("active");
        });

        link.classList.add("active");

        const page = link.dataset.page;

        if (page === "Overview") {

            pageTitle.textContent = "Market Overview";
            dashboard.hidden = false;
            comingSoon.hidden = true;

        } else {

            pageTitle.textContent = page;
            dashboard.hidden = true;
            comingSoon.hidden = false;
            sectionTitle.textContent = page;

        }

    });

});

console.log("MarketPulse India v0.2 initialized");
