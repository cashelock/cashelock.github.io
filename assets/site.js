// Cashelock site interactions. No dependencies, no network requests.
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const root = document.documentElement;

/* One quiet entrance per block. First, so nothing below can leave the page hidden. */
const reveals = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window && !reduced) {
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add("on"); io.unobserve(en.target); }
  }), { rootMargin: "0px 0px -8% 0px" });
  reveals.forEach((el) => io.observe(el));
} else {
  reveals.forEach((el) => el.classList.add("on"));
}

/* Safari before 14 has no addEventListener on media queries. */
const onMedia = (query, fn) => (query.addEventListener ? query.addEventListener("change", fn) : query.addListener(fn));

/* Navigation: solid once the page scrolls. */
const nav = document.querySelector(".nav");
const onScroll = () => nav.classList.toggle("solid", scrollY > 12);
addEventListener("scroll", onScroll, { passive: true });
onScroll();

/* Mobile menu. */
const menuBtn = document.querySelector(".menu-btn");
const sheet = document.getElementById("sheet");
function setMenu(open) {
  menuBtn.setAttribute("aria-expanded", String(open));
  sheet.hidden = !open;
  root.classList.toggle("menu-open", open);
}
if (menuBtn && sheet) {
  menuBtn.addEventListener("click", () => setMenu(sheet.hidden));
  sheet.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !sheet.hidden) { setMenu(false); menuBtn.focus(); } });
  onMedia(matchMedia("(min-width: 900px)"), (e) => { if (e.matches) setMenu(false); });
}

/* Language menus close on outside click and Escape. */
const langs = [...document.querySelectorAll("details.lang")];
document.addEventListener("click", (e) => langs.forEach((d) => { if (d.open && !d.contains(e.target)) d.open = false; }));
addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  langs.forEach((d) => { if (d.open) { d.open = false; d.querySelector("summary").focus(); } });
});

/* Privacy architecture: follow a path. */
const arch = document.querySelector(".arch");
if (arch) {
  const buttons = [...arch.querySelectorAll(".arch-switch button")];
  const caption = arch.querySelector(".arch-caption");
  const set = (b) => {
    buttons.forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
    arch.dataset.path = b.dataset.path;
    caption.textContent = b.dataset.caption;
  };
  buttons.forEach((b) => b.addEventListener("click", () => set(b)));
}

/* Swap a screenshot with a short crossfade. The latest request wins. */
let swapId = 0;
function swapImage(img, src, alt) {
  const id = ++swapId;
  if (img.getAttribute("src") === src) { img.alt = alt; img.classList.remove("fade"); return; }
  const next = new Image();
  next.src = src;
  const apply = () => { img.src = src; img.alt = alt; requestAnimationFrame(() => img.classList.remove("fade")); };
  if (reduced) { apply(); return; }
  img.classList.add("fade");
  Promise.all([next.decode().catch(() => {}), new Promise((r) => setTimeout(r, 180))]).then(() => { if (id === swapId) apply(); });
}

/* Product showcase: screens and the live app. Screens follow the system theme. */
const darkScheme = matchMedia("(prefers-color-scheme: dark)");
const themed = (src) => (darkScheme.matches ? src.replace("/light-", "/dark-") : src);
const showcase = document.querySelector(".showcase");
if (showcase) {
  const tabs = [...showcase.querySelectorAll('[role="tab"]')];
  const stage = document.getElementById("stage");
  const device = showcase.querySelector(".stage .device");
  const img = device.querySelector(".screen > img");
  const frame = device.querySelector("iframe");
  const note = showcase.querySelector(".screen-note");
  const run = showcase.querySelector("[data-run]");
  const back = showcase.querySelector("[data-back]");
  const status = showcase.querySelector(".stage-status span");

  const stopLive = () => {
    if (frame.hidden) return;
    frame.hidden = true;
    img.hidden = false;
    applyScheme();
    device.classList.remove("running", "night");
    run.hidden = false;
    back.hidden = true;
    status.textContent = status.dataset.shots;
  };
  const select = (tab, focus) => {
    tabs.forEach((t) => { const on = t === tab; t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1; });
    stage.setAttribute("aria-labelledby", tab.id);
    stopLive();
    swapImage(img, themed(tab.dataset.src), tab.dataset.alt);
    note.textContent = tab.dataset.note;
    if (focus) tab.focus();
    if (matchMedia("(max-width: 899px)").matches) tab.scrollIntoView({ inline: "center", block: "nearest", behavior: reduced ? "auto" : "smooth" });
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => select(tab));
    tab.addEventListener("keydown", (e) => {
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      select(tabs[(i + d + tabs.length) % tabs.length], true);
    });
  });
  run.addEventListener("click", () => {
    if (!frame.getAttribute("src")) frame.src = frame.dataset.src;
    frame.hidden = false;
    img.hidden = true;
    device.classList.add("running", "night");
    run.hidden = true;
    back.hidden = false;
    status.textContent = status.dataset.live;
    frame.focus();
  });
  back.addEventListener("click", () => { stopLive(); run.focus(); });
  const applyScheme = () => {
    device.classList.toggle("dark-shot", darkScheme.matches);
    const cur = tabs.find((t) => t.getAttribute("aria-selected") === "true");
    if (cur && frame.hidden) { img.src = themed(cur.dataset.src); }
  };
  onMedia(darkScheme, applyScheme);
  applyScheme();
}

/* Light and dark: drag the divider. */
document.querySelectorAll(".compare").forEach((cmp) => {
  const screen = cmp.querySelector(".screen");
  const range = cmp.querySelector('input[type="range"]');
  const set = () => screen.style.setProperty("--pos", `${range.value}%`);
  range.addEventListener("input", set);
  set();
});
