// Cashelock site. No dependencies and no requests of its own.
const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const systemDark = matchMedia("(prefers-color-scheme: dark)");
const calm = matchMedia("(prefers-reduced-motion: reduce)");

/* ---------- The app, running in the phone ----------
   It keeps its data in this browser, under these keys. A first visit gets a
   month of sample entries in the page's language, so there is something to
   look at. Entries the visitor already made are never touched. */
const SETTINGS = "finmaster\\finmaster-settings", DATA = "finmaster\\finmaster-data", PREFS = "finmaster-prefs\\";

function sampleMonth([card, cash, trip, salary, music, laptop, friend, book, power, groceries, taxi, forTrip, dinner, market]) {
  const id = () => crypto.randomUUID();
  const [w1, w2, w3] = [id(), id(), id()];
  const ago = (days) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - days); return d.toISOString(); };
  const tx = (type, amount, category, days, walletId, description, more = {}) => ({ id: id(), type, amount, category, description, walletId, date: ago(days), currency: "AZN", source: "manual", ...more });
  const budget = (category, limit) => ({ id: id(), category, limit, period: "monthly", currency: "AZN" });
  const now = new Date(), month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  return {
    wallets: [
      { id: w1, name: card, type: "bank", openingBalance: 64000, currency: "AZN", icon: "CreditCard", gradientColors: ["#2563EB", "#1E40AF"] },
      { id: w2, name: cash, type: "cash", openingBalance: 12000, currency: "AZN", icon: "Banknote", gradientColors: ["#7C3AED", "#4C1D95"] },
      { id: w3, name: trip, type: "savings", openingBalance: 0, currency: "USD", icon: "PiggyBank", gradientColors: ["#059669", "#065F46"] },
    ],
    transactions: [
      tx("income", 185000, "salary", 22, w1, salary), tx("expense", 6200, "utilities", 20, w1, power), tx("expense", 4830, "food", 18, w1, groceries),
      tx("expense", 2600, "transport", 15, w1, taxi), tx("transfer", 17011, "other", 14, w1, forTrip, { toWalletId: w3, toAmount: 10000 }),
      tx("expense", 3960, "food", 12, w1, dinner), tx("expense", 990, "entertainment", 9, w1, music), tx("expense", 6420, "food", 5, w2, market), tx("expense", 6290, "food", 1, w1, groceries),
    ],
    budgets: [budget("food", 25000), budget("utilities", 9000), budget("transport", 6000), budget("entertainment", 4000)],
    savingsGoals: [{ id: id(), name: laptop, targetAmount: 180000, openingAmount: 65000, icon: "tech", currency: "AZN", deadline: ago(-150) }],
    debts: [{ id: id(), personName: friend, type: "owed_to_me", amount: 5000, openingPaidAmount: 0, description: book, currency: "AZN", dueDate: ago(-25) }],
    subscriptions: [{ id: id(), name: music, amount: 990, billingDay: 14, category: "entertainment", walletId: w1, currency: "AZN", isActive: true, lastProcessedMonth: month }],
    recurringRules: [],
  };
}

function prepareApp(theme, names) {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS) || "null");
    const settings = saved || { state: { baseCurrency: "AZN", profile: { firstName: "", lastName: "", username: "", avatarUri: null, email: "", linkedAccount: null }, language: root.lang, accentColor: "#7C3AED" }, version: 3 };
    settings.state.themeMode = theme;
    localStorage.setItem(SETTINGS, JSON.stringify(settings));
    localStorage.setItem(PREFS + "themeHint", theme);
    if (saved || localStorage.getItem(DATA)) return;
    localStorage.setItem(DATA, JSON.stringify({ state: sampleMonth(names), version: 4 }));
    for (const [key, value] of Object.entries({ hasOnboarded: "true", onboardingStarted: "true", languageHint: root.lang, accentHint: "#7C3AED" })) localStorage.setItem(PREFS + key, value);
  } catch {
    // Storage is blocked: the app starts from its own first screen.
  }
}

/* ---------- The three bars ---------- */
const phone = $(".phone");
if (phone) {
  const screen = $(".screen", phone), frame = $("iframe", phone), under = $(".under");
  const views = $$("[data-view]"), themes = $$("[data-theme-set]");
  const lock = $("[data-lock]"), lockText = $("span", lock), live = $("[data-live]");
  // A small screen shows no phone: the visitor's own is the frame, and the app opens over the page.
  const small = matchMedia("(max-width: 699px)"), leave = $("[data-leave]");
  const state = { view: "home", theme: root.dataset.theme || (systemDark.matches ? "dark" : "light"), locked: false, live: false };
  let turn = 0, waiting = 0;

  // The first picture comes from <picture>, so it is right before this runs. A small
  // page keeps the empty one. Not currentSrc: on a slow line it can still be blank
  // here, and a dark page then showed the light picture.
  if (!small.matches) {
    const start = $("img", screen).cloneNode();
    start.src = `${phone.dataset.src}${state.theme}-home.webp`;
    $("picture", screen).replaceWith(start);
  }

  /** Show a screen: the new picture is ready before the old one fades off it. */
  async function paint() {
    if (small.matches) return;
    const mine = ++turn;
    const next = new Image(880, 1760);
    next.src = `${phone.dataset.src}${state.theme}-${state.locked ? "lock" : state.view}.webp`;
    next.alt = state.locked ? under.dataset.locked : $(`[data-view="${state.view}"]`).dataset.alt;
    await next.decode().catch(() => {});
    if (mine !== turn) return;
    const old = $$("img", screen);
    screen.prepend(next);
    old.forEach((img) => img.classList.add("gone"));
    setTimeout(() => old.forEach((img) => img.remove()), 300);
    phone.classList.toggle("dark", state.theme === "dark");
  }

  function label() {
    views.forEach((b) => b.setAttribute("aria-pressed", String(!state.live && !state.locked && b.dataset.view === state.view)));
    themes.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.themeSet === state.theme)));
    lock.setAttribute("aria-pressed", String(state.locked));
    lock.disabled = state.live;
    lockText.textContent = state.locked ? lockText.dataset.off : lockText.dataset.on;
    live.textContent = state.live ? live.dataset.off : live.dataset.on;
    under.textContent = state.live ? under.dataset.running : state.locked ? under.dataset.locked : under.dataset.shown;
  }

  function startApp() {
    prepareApp(state.theme, JSON.parse(phone.dataset.names));
    phone.classList.toggle("dark", state.theme === "dark");
    frame.src = frame.dataset.src;
  }

  function setLive(on) {
    state.live = on;
    if (on) { state.locked = false; startApp(); }
    frame.hidden = !on;
    label();
    if (!on) paint();
  }
  /** Everything beside the open app is out of reach until it is closed. */
  function rest(off) {
    for (let el = phone; el !== document.body; el = el.parentElement) {
      for (const other of el.parentElement.children) if (other !== el) other.inert = off;
    }
  }
  /** The app is a few megabytes: until it has drawn itself, its picture stands in. */
  function waitForApp() {
    const note = $("[role=status]", leave.parentElement), still = new Image(880, 1760);
    note.textContent = note.dataset.opening;
    still.src = `${phone.dataset.src}${state.theme}-home.webp`;
    still.alt = "";
    screen.replaceChildren(still, frame);
    phone.classList.remove("ready");
    clearInterval(waiting);
    waiting = setInterval(() => {
      if (!((frame.contentDocument?.body?.innerText.length ?? 0) > 60)) return;
      clearInterval(waiting);
      phone.classList.add("ready");
      note.textContent = note.dataset.ready;
    }, 150);
  }
  function openFull() {
    if (phone.classList.contains("full")) return;
    history.pushState({ app: true }, "");
    phone.classList.add("full");
    rest(true);
    waitForApp();
    setLive(true);
    leave.focus({ preventScroll: true });
  }
  function closeFull() {
    if (!phone.classList.contains("full")) return;
    clearInterval(waiting);
    frame.removeAttribute("src");
    phone.classList.remove("full");
    rest(false);
    setLive(false);
    live.focus({ preventScroll: true });
  }
  // The phone's own Back closes the app, not the site.
  addEventListener("popstate", closeFull);
  leave.addEventListener("click", () => history.back());
  small.addEventListener("change", () => { if (!small.matches) { closeFull(); paint(); } });
  const toPhone = () => phone.scrollIntoView({ block: "center", behavior: calm.matches ? "auto" : "smooth" });
  /** On a narrow page the controls sit below the phone: bring it back when most of it is out of view. */
  const seePhone = () => {
    const { top, bottom, height } = phone.getBoundingClientRect();
    if (Math.min(bottom, innerHeight) - Math.max(top, 0) < height * 0.5) toPhone();
  };

  views.forEach((b) => b.addEventListener("click", () => {
    if (state.live) setLive(false);
    Object.assign(state, { view: b.dataset.view, locked: false });
    label();
    paint();
    seePhone();
  }));
  themes.forEach((b) => b.addEventListener("click", () => {
    state.theme = b.dataset.themeSet;
    root.dataset.theme = state.theme;
    try { sessionStorage.setItem("theme", state.theme); } catch { /* storage is blocked: the choice lasts for this page */ }
    label();
    if (state.live) startApp(); else paint();
  }));
  lock.addEventListener("click", () => { state.locked = !state.locked; label(); paint(); seePhone(); });
  live.addEventListener("click", () => { if (small.matches) return openFull(); setLive(!state.live); if (state.live) toPhone(); });
  $$("[data-live-link]").forEach((a) => a.addEventListener("click", (ev) => {
    ev.preventDefault();
    if (small.matches) return openFull();
    if (!state.live) setLive(true);
    toPhone();
  }));
  const headLink = $(".nav [data-live-link]");
  new IntersectionObserver(([seen]) => headLink.classList.toggle("spare", seen.isIntersecting), { rootMargin: "-64px 0px 0px" }).observe(live);
  systemDark.addEventListener("change", (m) => {
    if (root.dataset.theme) return;
    state.theme = m.matches ? "dark" : "light";
    label();
    if (!state.live) paint();
  });

  const fit = () => screen.style.setProperty("--fit", String(screen.clientWidth / 393));
  new ResizeObserver(fit).observe(screen);
  fit();
  label();
  phone.classList.toggle("dark", state.theme === "dark");
  // A theme kept from another page of the site can differ from the system's.
  if (root.dataset.theme) paint();
}

/* ---------- One month ----------
   The balance and the calendar beside the days follow the day being read. */
const now = $(".now");
if (now) {
  const when = $(".when", now), sum = $(".sum", now), cells = $$(".cal span", now), days = $$(".days > li");
  const [group, comma] = { en: [",", "."], ru: ["\u00a0", ","] }[root.lang] || [".", ","];
  const write = (minor) => { sum.textContent = "₼" + String(Math.floor(minor / 100)).replace(/\B(?=(\d{3})+$)/g, group) + comma + String(minor % 100).padStart(2, "0"); };
  let shown = Number(days.at(-1).dataset.sum), current = null, run = 0;

  function count(to) {
    cancelAnimationFrame(run);
    const from = shown, began = performance.now();
    if (calm.matches || from === to) { shown = to; write(to); return; }
    const step = (at) => {
      const k = Math.min(1, Math.max(0, (at - began) / 420));
      shown = Math.round(from + (to - from) * (1 - (1 - k) ** 3));
      write(shown);
      if (k < 1) run = requestAnimationFrame(step);
    };
    run = requestAnimationFrame(step);
  }

  function follow() {
    const line = innerHeight * 0.45;
    const day = days.filter((li) => li.getBoundingClientRect().top < line).at(-1) || days[0];
    if (day === current) return;
    current = day;
    const d = Number(day.dataset.day);
    when.textContent = day.dataset.label;
    cells.forEach((c) => {
      c.classList.toggle("today", Number(c.dataset.d) === d);
      c.classList.toggle("past", Number(c.dataset.d) < d);
    });
    count(Number(day.dataset.sum));
  }
  let queued = false;
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; follow(); });
  };
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);
  follow();
}
