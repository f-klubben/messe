const header = document.querySelector(".site-header");
const parallaxSections = [...document.querySelectorAll(".parallax-section")];
const carouselShells = [...document.querySelectorAll(".carousel-shell")];
const countdowns = [...document.querySelectorAll("[data-countdown]")];
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const revealTargets = [
    ...document.querySelectorAll(".intro > *, .section-heading, .location-panel, .split-content, .register > *")
];

document.body.classList.add("has-reveal");

function updateHeader() {
    header.classList.toggle("is-scrolled", window.scrollY > 24);
}

function updateParallax() {
    if (reducedMotion.matches) {
        return;
    }

    for (const section of parallaxSections) {
        const layer = section.querySelector(".parallax-layer");
        const speed = Number(section.dataset.speed || 0.2);
        const bounds = section.getBoundingClientRect();
        const offset = bounds.top * speed;

        layer.style.transform = `translate3d(0, ${offset}px, 0)`;
    }
}

function createCompanyCard(company, logoBase) {
    const article = document.createElement("article");
    article.className = "company-card";
    if (company.backgroundColor) {
        article.style.setProperty("--company-logo-bg", company.backgroundColor);
    }

    if (!company.logo) {
        article.classList.add(company.placeholder ? "is-placeholder" : "is-wordmark");

        const label = document.createElement("p");
        label.textContent = company.name;
        article.append(label);
        return article;
    }

    const image = document.createElement("img");
    image.src = `${logoBase}/${company.logo}`;
    image.alt = `${company.name} logo`;
    image.loading = "lazy";

    const title = document.createElement("h3");
    title.textContent = company.name;

    article.append(image, title);
    return article;
}

function populateCarousel(shell, items, createCard) {
    const track = shell.querySelector(".carousel-track");

    if (!track) {
        return;
    }

    const fragment = document.createDocumentFragment();

    for (const item of items) {
        fragment.append(createCard(item));
    }

    track.replaceChildren(fragment);
}

async function loadCompanies(shell) {
    const viewport = shell.querySelector(".carousel-viewport");
    const track = shell.querySelector(".carousel-track");
    const source = shell.dataset.companySource;
    const logoBase = shell.dataset.logoBase;

    if (!viewport || !track || !source || !logoBase) {
        return;
    }

    try {
        const response = await fetch(source);
        if (!response.ok) {
            throw new Error(`Could not load ${source}`);
        }

        const companies = await response.json();
        populateCarousel(shell, companies, (company) => createCompanyCard(company, logoBase));
        setupCarousel(shell);
    } catch (error) {
        track.innerHTML = '<p class="carousel-error">Virksomhedslisten kunne ikke indlæses.</p>';
        console.error(error);
    }
}

function setupCarousel(shell) {
    const viewport = shell.querySelector(".carousel-viewport");
    const track = shell.querySelector(".carousel-track");
    const previousButton = shell.querySelector(".carousel-button.prev");
    const nextButton = shell.querySelector(".carousel-button.next");

    if (!viewport || !track || track.dataset.ready === "true") {
        return;
    }

    if (track.children.length < 4) {
        shell.classList.add("is-static-carousel");
        track.dataset.ready = "true";
        return;
    }

    track.innerHTML += track.innerHTML;
    track.dataset.ready = "true";

    const getStep = () => {
        const card = track.firstElementChild;
        if (!card) {
            return 260;
        }

        const trackStyle = window.getComputedStyle(track);
        const gap = Number.parseFloat(trackStyle.columnGap || trackStyle.gap || 0);
        return card.getBoundingClientRect().width + gap;
    };

    previousButton.addEventListener("click", () => {
        viewport.scrollBy({ left: -getStep(), behavior: "smooth" });
    });

    nextButton.addEventListener("click", () => {
        viewport.scrollBy({ left: getStep(), behavior: "smooth" });
    });
}

function formatUnit(value) {
    return String(value).padStart(2, "0");
}

function updateCountdown(countdown) {
    const target = new Date(countdown.dataset.eventDate).getTime();
    const distance = target - Date.now();

    if (!Number.isFinite(target)) {
        return;
    }

    if (distance <= 0) {
        countdown.classList.add("is-finished");
        countdown.innerHTML = "<div><strong>Nu</strong><span>Messen er i gang</span></div>";
        return;
    }

    const secondsTotal = Math.floor(distance / 1000);
    const days = Math.floor(secondsTotal / 86400);
    const hours = Math.floor((secondsTotal % 86400) / 3600);
    const minutes = Math.floor((secondsTotal % 3600) / 60);
    const seconds = secondsTotal % 60;

    const values = [
        [countdown.querySelector("[data-days]"), formatUnit(days)],
        [countdown.querySelector("[data-hours]"), formatUnit(hours)],
        [countdown.querySelector("[data-minutes]"), formatUnit(minutes)],
        [countdown.querySelector("[data-seconds]"), formatUnit(seconds)]
    ];

    for (const [element, value] of values) {
        if (!element || element.textContent === value) {
            continue;
        }

        element.textContent = value;
        element.classList.remove("is-ticking");
        window.requestAnimationFrame(() => element.classList.add("is-ticking"));
    }
}

function updateCountdowns() {
    for (const countdown of countdowns) {
        updateCountdown(countdown);
    }
}

function setupReveal() {
    if (reducedMotion.matches || !("IntersectionObserver" in window)) {
        for (const target of revealTargets) {
            target.classList.add("is-visible");
        }
        return;
    }

    const observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
            if (!entry.isIntersecting) {
                continue;
            }

            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
        }
    }, { threshold: 0.16 });

    for (const target of revealTargets) {
        observer.observe(target);
    }
}

function onScroll() {
    updateHeader();
    updateParallax();
}

for (const shell of carouselShells) {
    if (shell.dataset.companySource) {
        loadCompanies(shell);
    }

}

setupReveal();
updateHeader();
updateParallax();
updateCountdowns();

window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", updateParallax);
window.setInterval(updateCountdowns, 1000);




