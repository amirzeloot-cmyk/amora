const header = document.querySelector(".header");
const progressBar = document.querySelector(".scroll-progress span");
const nav = document.querySelector("#site-nav");
const menuToggle = document.querySelector(".menu-toggle");
const navLinks = [...document.querySelectorAll(".nav a")];
const robotStage = document.querySelector("#robot-stage");
const serviceCards = [...document.querySelectorAll(".service-card")];
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

/* ---------- scroll state ---------- */

let scrollQueued = false;

function updateScroll() {
  const y = window.scrollY;
  header.classList.toggle("scrolled", y > 24);

  const max = document.documentElement.scrollHeight - window.innerHeight;
  const ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
  progressBar.style.transform = `scaleX(${ratio})`;

  scrollQueued = false;
}

window.addEventListener("scroll", () => {
  if (scrollQueued) return;
  scrollQueued = true;
  requestAnimationFrame(updateScroll);
}, { passive: true });

updateScroll();

/* ---------- mobile menu ---------- */

function setMenu(open) {
  if (!nav || !menuToggle) return;
  nav.classList.toggle("open", open);
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "بستن منو" : "باز کردن منو");
}

if (nav && menuToggle) {
  menuToggle.addEventListener("click", () => {
    setMenu(!nav.classList.contains("open"));
  });

  navLinks.forEach((link) => {
    link.addEventListener("click", () => setMenu(false));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setMenu(false);
  });

  document.addEventListener("click", (event) => {
    if (!nav.classList.contains("open")) return;
    if (nav.contains(event.target) || menuToggle.contains(event.target)) return;
    setMenu(false);
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 980) setMenu(false);
  });
}

/* ---------- active section ---------- */

const sections = navLinks
  .map((link) => {
    const href = link.getAttribute("href");
    return href && href.startsWith("#") ? document.querySelector(href) : null;
  })
  .filter(Boolean);

if ("IntersectionObserver" in window && sections.length) {
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;

      navLinks.forEach((link) => {
        const isActive = link.getAttribute("href") === `#${entry.target.id}`;
        link.classList.toggle("active", isActive);

        if (isActive) {
          link.setAttribute("aria-current", "page");
        } else {
          link.removeAttribute("aria-current");
        }
      });
    });
  }, { rootMargin: "-40% 0px -55% 0px", threshold: 0 });

  sections.forEach((section) => sectionObserver.observe(section));
}

/* ---------- reveal on scroll ---------- */

document.querySelectorAll("[data-stagger]").forEach((group) => {
  [...group.children].forEach((child, index) => {
    child.style.setProperty("--delay", `${index * 0.08}s`);
  });
});

const revealElements = [...document.querySelectorAll(".reveal")];

if ("IntersectionObserver" in window && revealElements.length) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });

  revealElements.forEach((element) => revealObserver.observe(element));
} else {
  revealElements.forEach((element) => element.classList.add("is-visible"));
}

/* ---------- mascot: eyes + tilt ---------- */

if (robotStage && !reduceMotion.matches) {
  let gazeQueued = false;
  let pointerX = 0;
  let pointerY = 0;

  const updateGaze = () => {
    const bounds = robotStage.getBoundingClientRect();
    const centerX = bounds.left + bounds.width / 2;
    const centerY = bounds.top + bounds.height * 0.46;

    const nx = Math.max(-1, Math.min(1, (pointerX - centerX) / (bounds.width * 0.55)));
    const ny = Math.max(-1, Math.min(1, (pointerY - centerY) / (bounds.height * 0.55)));

    robotStage.style.setProperty("--gaze-x", `${(nx * 8).toFixed(1)}px`);
    robotStage.style.setProperty("--gaze-y", `${(ny * 6).toFixed(1)}px`);
    robotStage.style.setProperty("--tilt-x", `${(-ny * 2.4).toFixed(2)}deg`);
    robotStage.style.setProperty("--tilt-y", `${(nx * 3.4).toFixed(2)}deg`);

    gazeQueued = false;
  };

  window.addEventListener("pointermove", (event) => {
    pointerX = event.clientX;
    pointerY = event.clientY;
    if (!gazeQueued) {
      gazeQueued = true;
      requestAnimationFrame(updateGaze);
    }
  }, { passive: true });

  window.addEventListener("pointerleave", () => {
    robotStage.style.setProperty("--gaze-x", "0px");
    robotStage.style.setProperty("--gaze-y", "0px");
    robotStage.style.setProperty("--tilt-x", "0deg");
    robotStage.style.setProperty("--tilt-y", "0deg");
  });
}

/* ---------- pointer spotlight ---------- */

const spotlightTargets = [document.querySelector(".hero"), document.querySelector(".mp-hero")].filter(Boolean);

if (spotlightTargets.length && !reduceMotion.matches) {
  let spotlightQueued = false;
  let spotlightTarget = null;
  let pointerX = 0;
  let pointerY = 0;

  const paintSpotlight = () => {
    spotlightQueued = false;
    if (!spotlightTarget) return;

    const bounds = spotlightTarget.getBoundingClientRect();
    spotlightTarget.style.setProperty("--hx", `${pointerX - bounds.left}px`);
    spotlightTarget.style.setProperty("--hy", `${pointerY - bounds.top}px`);
  };

  window.addEventListener("pointermove", (event) => {
    for (const target of spotlightTargets) {
      const bounds = target.getBoundingClientRect();
      if (
        event.clientX >= bounds.left &&
        event.clientX <= bounds.right &&
        event.clientY >= bounds.top &&
        event.clientY <= bounds.bottom
      ) {
        spotlightTarget = target;
        pointerX = event.clientX;
        pointerY = event.clientY;

        if (!spotlightQueued) {
          spotlightQueued = true;
          requestAnimationFrame(paintSpotlight);
        }

        return;
      }
    }
  }, { passive: true });
}

/* ---------- service cards: spotlight + subtle tilt ---------- */

if (window.matchMedia("(hover: hover)").matches && !reduceMotion.matches) {
  serviceCards.forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const bounds = card.getBoundingClientRect();
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;

      card.style.setProperty("--mx", `${x}px`);
      card.style.setProperty("--my", `${y}px`);
      card.style.setProperty("--rx", `${((y / bounds.height) - 0.5) * -4}deg`);
      card.style.setProperty("--ry", `${((x / bounds.width) - 0.5) * 4}deg`);
    });

    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
    });
  });
}

/* ---------- footer year ---------- */

const yearElement = document.querySelector("#year");

if (yearElement) {
  try {
    yearElement.textContent = new Intl.DateTimeFormat("fa-IR", { year: "numeric" }).format(new Date());
  } catch (error) {
    /* keep the static fallback */
  }
}
