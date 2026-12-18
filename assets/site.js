// Cashelock site interactions. No dependencies.
const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Swap an image with a short blur crossfade.
function swap(img, src) {
  if (img.getAttribute("src") === src) return;
  img.classList.add("out");
  const next = new Image();
  next.onload = next.onerror = () => { img.src = src; setTimeout(() => img.classList.remove("out"), 30); };
  next.src = src;
}

// Hero: swipeable screens with dots.
const reel = document.querySelector(".reel");
if (reel) {
  const dots = [...document.querySelectorAll(".hero .dots button")];
  const mark = () => {
    const i = Math.round(reel.scrollLeft / reel.clientWidth);
    dots.forEach((d, n) => d.setAttribute("aria-current", n === i ? "true" : "false"));
  };
  reel.addEventListener("scroll", mark, { passive: true });
  dots.forEach((d, n) => d.addEventListener("click", () => reel.scrollTo({ left: n * reel.clientWidth, behavior: reduced ? "auto" : "smooth" })));
  mark();
}

// Hero: the phones lean toward the pointer. Decorative, so desktop only.
const pair = document.querySelector(".stage .pair");
if (pair && fine && !reduced) {
  let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
  const step = () => {
    x += (tx - x) * 0.08; y += (ty - y) * 0.08;
    pair.style.transform = `rotateY(${x.toFixed(2)}deg) rotateX(${y.toFixed(2)}deg)`;
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.01 ? requestAnimationFrame(step) : 0;
  };
  addEventListener("pointermove", (e) => {
    tx = (e.clientX / innerWidth - 0.5) * 10;
    ty = -(e.clientY / innerHeight - 0.5) * 6;
    if (!raf) raf = requestAnimationFrame(step);
  }, { passive: true });
}

// Feature switcher.
const tabs = [...document.querySelectorAll(".tab")];
const featureImg = document.querySelector(".switcher .view img");
const panelTitle = document.querySelector(".panel-text h3");
const panelBody = document.querySelector(".panel-text p");
function selectTab(tab, focus) {
  tabs.forEach((t) => { const on = t === tab; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; });
  swap(featureImg, tab.dataset.src);
  featureImg.alt = tab.dataset.alt;
  panelTitle.textContent = tab.querySelector("b").textContent;
  panelBody.textContent = tab.querySelector("span").textContent;
  if (focus) tab.focus();
  if (!fine) tab.scrollIntoView({ inline: "center", block: "nearest", behavior: reduced ? "auto" : "smooth" });
}
tabs.forEach((tab, i) => {
  tab.addEventListener("click", () => selectTab(tab));
  tab.addEventListener("keydown", (e) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    selectTab(tabs[(i + d + tabs.length) % tabs.length], true);
  });
});

// Segmented controls: language sample and light or dark preview.
document.querySelectorAll(".seg").forEach((seg) => {
  const buttons = [...seg.querySelectorAll("button")];
  buttons.forEach((b) => b.addEventListener("click", () => {
    buttons.forEach((o) => o.setAttribute("aria-pressed", o === b));
    if (seg.dataset.kind === "lang") {
      const label = document.getElementById("lang-label");
      label.classList.add("out");
      setTimeout(() => { label.textContent = b.dataset.text; label.lang = b.dataset.lang; label.classList.remove("out"); }, 160);
    } else if (seg.dataset.kind === "mode") {
      swap(document.getElementById("mode-img"), b.dataset.src);
    }
  }));
});

// Spotlight on cards follows the pointer.
if (fine) {
  document.querySelectorAll(".card").forEach((card) => card.addEventListener("pointermove", (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - r.left}px`);
    card.style.setProperty("--my", `${e.clientY - r.top}px`);
  }, { passive: true }));
}

// Live demo: phone frame switch and lazy start (the app bundle is large).
const demoPhone = document.querySelector(".demo-phone");
document.querySelectorAll("[data-frame]").forEach((b) => b.addEventListener("click", () => {
  document.querySelectorAll("[data-frame]").forEach((o) => o.setAttribute("aria-pressed", o === b));
  demoPhone.classList.toggle("ios", b.dataset.frame === "ios");
}));
const start = document.getElementById("demo-start");
const frame = document.getElementById("demo-frame");
if (start && frame) start.addEventListener("click", () => {
  frame.src = frame.dataset.src;
  frame.hidden = false;
  start.closest(".poster").hidden = true;
});
