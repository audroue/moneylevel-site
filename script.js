// ---------------------------------------------------------------
// Set the App Store link here once it's live. Every "Download"
// button on the page picks it up.
// ---------------------------------------------------------------
const APP_STORE_URL = "#";

document.querySelectorAll(".js-appstore").forEach((a) => {
  a.href = APP_STORE_URL;
  if (APP_STORE_URL !== "#") {
    a.target = "_blank";
    a.rel = "noopener";
  }
});

document.getElementById("year").textContent = new Date().getFullYear();

// Nav border once scrolled
const nav = document.querySelector(".nav");
const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 8);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

// ---------------------------------------------------------------
// Level widget
// ---------------------------------------------------------------
const fmt = (n) => Math.round(n).toLocaleString("en-US");

const READOUT = `
  <div class="amount"></div>
  <div class="label"></div>
  <div class="status"></div>`;

function buildLevel(el) {
  el.innerHTML = `
    <div class="level-inner">
      <div class="liquid-back"></div>
      <div class="readout above" aria-hidden="true">${READOUT}</div>
      <div class="liquid"><div class="readout below" aria-hidden="true">${READOUT}</div></div>
    </div>`;
}

function renderLevel(el, budget, spent) {
  if (!el.querySelector(".level-inner")) buildLevel(el);

  const left = budget - spent;
  let state, level, label, status;

  if (left >= 0) {
    level = budget > 0 ? left / budget : 0;
    // The app judges by pace; with no dates here, 25% left is the cutoff.
    // A widget can pin its status with data-status="ok" or "low".
    state = el.dataset.status || (level > 0.25 ? "ok" : "low");
    label = "Left to spend";
    status = state === "ok" ? "On track" : "Spending fast";
  } else {
    level = Math.min(-left / budget, 1);
    state = "over";
    label = "Over budget";
    status = "";
  }

  el.dataset.state = state;
  el.style.setProperty("--level", level.toFixed(3));
  el.classList.toggle("empty", level <= 0);

  const amountHTML = `${left < 0 ? "<span>-</span>" : ""}<sup>$</sup><span>${fmt(Math.abs(left))}</span>`;
  el.querySelectorAll(".amount").forEach((n) => (n.innerHTML = amountHTML));
  el.querySelectorAll(".label").forEach((n) => (n.textContent = label));
  el.querySelectorAll(".status").forEach((n) => (n.textContent = status));

  const accessible = left >= 0
    ? `$${fmt(left)} left to spend, ${status.toLowerCase()}`
    : `$${fmt(-left)} over budget`;
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", accessible);

  return { state, left };
}

document.querySelectorAll(".level").forEach((el) => {
  renderLevel(el, Number(el.dataset.budget), Number(el.dataset.spent));
});

// ---------------------------------------------------------------
// Interactive demo
// ---------------------------------------------------------------
const demo = document.getElementById("demo-level");
const slider = document.getElementById("spent");
const out = document.getElementById("spent-out");
const statusText = document.getElementById("demo-status");
const periodButtons = document.querySelectorAll(".segmented button");

let budget = 2000;
let period = "month";

function updateDemo() {
  const spent = Number(slider.value);
  out.textContent = `$${fmt(spent)}`;
  slider.style.setProperty("--pct", `${(spent / Number(slider.max)) * 100}%`);

  const { state, left } = renderLevel(demo, budget, spent);
  const when = period === "week" ? "this week" : "this month";

  const messages = {
    ok: `<strong>On track.</strong> $${fmt(left)} left ${when}.`,
    low: `<strong>Spending fast.</strong> $${fmt(left)} left ${when}.`,
    over: `<strong>Over budget.</strong> $${fmt(-left)} over ${when}.`,
  };
  statusText.innerHTML = left === 0 ? "<strong>Budget spent.</strong>" : messages[state];
}

periodButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const prevBudget = budget;
    periodButtons.forEach((b) => b.setAttribute("aria-checked", String(b === btn)));
    budget = Number(btn.dataset.budget);
    period = btn.dataset.period;

    // Keep the same share of the budget spent when switching period
    const ratio = Number(slider.value) / prevBudget;
    slider.max = String(budget * 2);
    slider.step = String(budget / 400);
    slider.value = String(Math.round(ratio * budget));
    updateDemo();
  });
});

slider.addEventListener("input", updateDemo);
updateDemo();

// ---------------------------------------------------------------
// Scroll reveal: sections fade in (opacity only, ~350ms) as they come
// into view; groups of cards follow one another a beat apart. If the page
// opens at a #link, that section is shown at once with no fade.
// ---------------------------------------------------------------
(function () {
  if (!("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const groups = [
    // [selector, stagger in ms]
    [".hero h1, .hero .lede, .hero .cta-row, .hero .free-note, .hero-visual", 60],
    // The phone isn't here: it fades in with the flying widget (below)
    ["#home-screen .homescreen-copy", 0],
    ["#states .section-head", 0],
    ["#states .state", 70],
    ["#try .demo-copy, #try .demo-visual", 70],
    ["#how .section-head", 0],
    ["#how .steps li", 60],
    ["#how .safety", 0],
    [".final-widget, .final h2, .final p, .final .appstore", 60],
  ];

  document.documentElement.classList.add("reveal-on");

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        observer.unobserve(entry.target);
        // Once in, drop the delay so later changes (the demo slider) respond at once
        setTimeout(() => entry.target.style.removeProperty("--delay"), 2200);
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
  );

  // The section a #link points to, if the page opened at one
  let linked = null;
  if (location.hash.length > 1) {
    let id = location.hash.slice(1);
    try { id = decodeURIComponent(id); } catch (e) { /* keep as is */ }
    const target = document.getElementById(id);
    if (target) linked = target.closest("section") || target;
  }

  groups.forEach(([selector, stagger]) => {
    document.querySelectorAll(selector).forEach((el, i) => {
      el.classList.add("reveal");
      if (linked && linked.contains(el)) {
        el.classList.add("in", "instant");
        return;
      }
      el.style.setProperty("--delay", `${i * stagger}ms`);
      observer.observe(el);
    });
  });
})();

// ---------------------------------------------------------------
// As you scroll from the hero to the Home Screen section, the hero
// widget straightens out, shrinks and flies into its spot on the phone.
// Once it lands, the section holds still for a short stretch of scrolling
// so the finished Home Screen can be seen before it moves on. Scrolling
// back up sends the widget home. Off for reduced motion and on very tall
// screens, where the phone simply shows a widget in place.
// ---------------------------------------------------------------
(function () {
  const visual = document.querySelector(".hero-visual");
  const flyer = document.querySelector(".flyer");
  const slot = document.querySelector(".phone-slot");
  const phone = document.querySelector(".phone");
  const section = document.getElementById("home-screen");
  const inner = section && section.querySelector(".homescreen-inner");
  if (!visual || !flyer || !slot || !phone || !inner) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // Shorter than this many pixels of scrolling and the flight would feel
  // like a snap (very tall screens, where the phone is already in view
  // on load). Then the phone just shows the widget in place instead.
  const MIN_FLIGHT = 300;
  // How long the section holds still after landing, as a share of the
  // screen height
  const HOLD = 0.5;

  const root = document.documentElement;
  let from, to, start, end, on = false, landed = false, ticking = false;

  const docRect = (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + window.scrollX, y: r.top + window.scrollY, w: r.width };
  };

  function measure() {
    // Measure from the normal layout: no flight offset, no sticky hold
    flyer.style.transform = "none";
    inner.style.position = "static";
    from = docRect(flyer);
    to = docRect(slot);
    const p = docRect(phone);
    const phoneH = phone.getBoundingClientRect().height;
    const innerY = docRect(inner).y;
    inner.style.position = "";
    // Lands once the phone sits in the middle of the screen
    start = 0;
    end = p.y + phoneH / 2 - window.innerHeight / 2;

    on = end - start >= MIN_FLIGHT;
    root.classList.toggle("fly-on", on);
    if (on) {
      // Stick exactly where the section is at the moment of landing
      inner.style.top = `${innerY - end}px`;
      section.style.setProperty("--hold", `${Math.round(window.innerHeight * HOLD)}px`);
      update();
    } else {
      inner.style.top = "";
      section.style.removeProperty("--hold");
      root.classList.remove("landed");
      landed = false;
      visual.style.setProperty("--p", "0");
      phone.style.opacity = "";
    }
  }

  function update() {
    ticking = false;
    if (!on) return;
    const raw = Math.min(Math.max((window.scrollY - start) / (end - start), 0), 1);
    const p = raw * raw * (3 - 2 * raw); // ease in and out
    const s = 1 + p * (to.w / from.w - 1);
    flyer.style.transform =
      `translate3d(${(to.x - from.x) * p}px, ${(to.y - from.y) * p}px, 0) scale(${s})`;
    visual.style.setProperty("--p", p.toFixed(4));
    // The phone fades in over the last part of the flight, so it's fully
    // there just as the widget settles into place.
    const f = Math.min(Math.max((raw - 0.6) / 0.4, 0), 1);
    phone.style.opacity = (f * f * (3 - 2 * f)).toFixed(3);
    // Hand over to the phone's own widget once landed
    if ((raw >= 1) !== landed) {
      landed = raw >= 1;
      root.classList.toggle("landed", landed);
    }
  }

  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  window.addEventListener("resize", measure);
  window.addEventListener("load", measure);
  if (document.fonts) document.fonts.ready.then(measure);
  measure();
})();

// ---------------------------------------------------------------
// Hero widget leans slightly toward the pointer.
// ---------------------------------------------------------------
(function () {
  const tile = document.querySelector(".hero .float");
  if (!tile || !window.matchMedia("(hover: hover)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  let target = { x: 0, y: 0 }, current = { x: 0, y: 0 }, raf = null;

  function tick() {
    current.x += (target.x - current.x) * 0.08;
    current.y += (target.y - current.y) * 0.08;
    tile.style.setProperty("--px", current.x.toFixed(3));
    tile.style.setProperty("--py", current.y.toFixed(3));
    raf = Math.abs(target.x - current.x) + Math.abs(target.y - current.y) > 0.002
      ? requestAnimationFrame(tick) : null;
  }

  window.addEventListener("pointermove", (e) => {
    target.x = (e.clientX / window.innerWidth) * 2 - 1;
    target.y = (e.clientY / window.innerHeight) * 2 - 1;
    if (!raf) raf = requestAnimationFrame(tick);
  }, { passive: true });
})();
