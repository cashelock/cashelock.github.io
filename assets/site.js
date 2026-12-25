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
const SETTINGS = "finmaster\\finmaster-settings", DATA = "finmaster\\finmaster-data", PREFS = "finmaster-prefs\\", SAMPLE = "sample-names";

function sampleMonth([card, cash, trip, salary, music, laptop, friend, book, power, groceries, taxi, forTrip, dinner, market]) {
  const id = () => crypto.randomUUID();
  const [w1, w2, w3] = [id(), id(), id()];
  // The entries keep to the current month, so "this month" adds up on the 2nd as it does on the 23rd.
  const now = new Date(), share = Math.min(1, (now.getDate() - 1) / 22);
  const ago = (days) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - days); return d.toISOString(); };
  const tx = (type, amount, category, days, walletId, description, more = {}) => ({ id: id(), type, amount, category, description, walletId, date: ago(Math.round(days * share)), currency: "AZN", source: "manual", ...more });
  const budget = (category, limit) => ({ id: id(), category, limit, period: "monthly", currency: "AZN" });
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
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
    debts: [{ id: id(), personName: friend, type: "owed_to_me", amount: 5000, openingPaidAmount: 0, description: book, currency: "AZN", dueDate: new Date(now.getFullYear(), now.getMonth() + 1, 15, 12).toISOString() }],
    subscriptions: [{ id: id(), name: music, amount: 990, billingDay: 14, category: "entertainment", walletId: w1, currency: "AZN", isActive: true, lastProcessedMonth: month }],
    recurringRules: [],
  };
}

/** The same visitor on a page in another language: the sample entries change language with it. */
function translateSample(names) {
  const before = JSON.parse(localStorage.getItem(SAMPLE) || "null"), data = localStorage.getItem(DATA);
  if (!before || !data || String(before) === String(names)) return;
  const said = JSON.parse(data, (key, value) => (/^(name|personName|description)$/.test(key) && before.includes(value) ? names[before.indexOf(value)] : value));
  localStorage.setItem(DATA, JSON.stringify(said));
  localStorage.setItem(SAMPLE, JSON.stringify(names));
}

/** False when this browser keeps nothing: the app then says so itself. */
function prepareApp(theme, names) {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS) || "null");
    const settings = saved || { state: { baseCurrency: "AZN", profile: { firstName: "", lastName: "", username: "", avatarUri: null, email: "", linkedAccount: null }, language: root.lang, accentColor: "#7C3AED" }, version: 3 };
    settings.state.themeMode = theme;
    settings.state.language = root.lang;
    localStorage.setItem(SETTINGS, JSON.stringify(settings));
    localStorage.setItem(PREFS + "themeHint", theme);
    localStorage.setItem(PREFS + "languageHint", root.lang);
    if (saved || localStorage.getItem(DATA)) { translateSample(names); return true; }
    localStorage.setItem(DATA, JSON.stringify({ state: sampleMonth(names), version: 4 }));
    localStorage.setItem(SAMPLE, JSON.stringify(names));
    for (const [key, value] of Object.entries({ hasOnboarded: "true", onboardingStarted: "true", accentHint: "#7C3AED" })) localStorage.setItem(PREFS + key, value);
    return true;
  } catch {
    return false;
  }
}

/* ---------- Light and dark ----------
   A change goes over the page as the icon's three bars: dark rises, light lets it
   sink. The picture on the phone is loaded first, so page and phone turn together.
   The choice lasts until the tab is closed. */
const PAPER = { light: "#f6f5fa", dark: "#0c0d0f" }, APP_PAPER = { light: "#f4f1ea", dark: "#0c0d0f" }, RISE = 760, LAG = 80;
const systemTheme = () => (systemDark.matches ? "dark" : "light");
const themeNow = () => root.dataset.theme || systemTheme();
/** The phone, where there is one, adds its part of the change here. */
const withTheme = { before: async () => {}, change: () => {} };
/** asked: a theme chosen but not shown yet, while its picture loads. */
let turns = 0, asked = "";
/** What the browser's own bar stands over: the page, or the app when it covers the page. */
let paper = PAPER;

function showTheme() {
  $$("[data-theme-set]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.themeSet === themeNow())));
  $$("[data-theme-toggle]").forEach((b) => b.setAttribute("aria-pressed", String(themeNow() === "dark")));
  // The browser's own bar follows the system unless the visitor chose.
  $$("meta[name=theme-color]").forEach((m) => { m.content = paper[root.dataset.theme || (m.media.includes("dark") ? "dark" : "light")]; });
}

/** Choosing what the system has anyway is not a choice: the page goes on following it. */
function keepTheme(theme) {
  if (theme === systemTheme()) delete root.dataset.theme; else root.dataset.theme = theme;
  try { sessionStorage.setItem("theme", root.dataset.theme || ""); } catch { /* storage is blocked: the choice lasts for this page */ }
  showTheme();
}

/** The dark page cut to three round-topped bars, the right one tallest all the way, as in the icon. */
function bars(at, rising) {
  // The picture of the page is taller than innerHeight while a phone's address bar shows.
  const w = innerWidth / 3, r = (w + 1) / 2, foot = innerHeight + 90;
  return `path("${[0, 1, 2].map((i) => {
    const late = (rising ? 2 - i : i) * LAG, t = Math.min(1, Math.max(0, (at - late) / (RISE - 2 * LAG)));
    const left = (1 - t) ** 3, top = (foot + r) * (rising ? left : 1 - left) - r;
    return `M${i * w} ${foot}V${top + r}A${r} ${r} 0 0 1 ${(i + 1) * w + 1} ${top + r}V${foot}Z`;
  }).join("")}")`;
}

async function setTheme(theme, quiet = false) {
  if (theme === (asked || themeNow())) return;
  asked = theme;
  const mine = ++turns;
  const picture = await withTheme.before(theme);
  if (mine !== turns) return;
  // Changed and changed back before anything was shown.
  if (theme === themeNow()) { asked = ""; return; }
  const change = () => {
    if (mine === turns) asked = "";
    keepTheme(theme);
    withTheme.change(picture);
  };
  if (quiet || !document.startViewTransition || document.hidden) { change(); return; }
  root.classList.add("turning");
  const rising = theme === "dark", turn = document.startViewTransition(() => { root.classList.toggle("sink", !rising); change(); });
  let sweep;
  turn.ready.then(() => {
    // Less motion asked for: the browser's own cross-fade stays.
    if (calm.matches) return;
    const steps = Array.from({ length: 39 }, (_, i) => ({ clipPath: bars((RISE * i) / 38, rising) }));
    sweep = root.animate(steps, { duration: RISE, fill: "both", pseudoElement: `::view-transition-${rising ? "new" : "old"}(root)` });
  }).catch(() => { /* a newer change took over */ });
  await turn.finished.catch(() => {});
  sweep?.cancel();
  if (mine === turns) root.classList.remove("turning", "sink");
}
$$("[data-theme-set]").forEach((b) => b.addEventListener("click", () => setTheme(b.dataset.themeSet)));
$$("[data-theme-toggle]").forEach((b) => b.addEventListener("click", () => setTheme((asked || themeNow()) === "dark" ? "light" : "dark")));
// A page kept by Back is shown as it was left, and the theme may have changed since.
addEventListener("pageshow", (ev) => {
  if (!ev.persisted) return;
  try { setTheme(sessionStorage.getItem("theme") || systemTheme(), true); } catch { /* storage is blocked: nothing was kept */ }
});
showTheme();

/* ---------- The three bars ---------- */
const phone = $(".phone");
if (phone) {
  const screen = $(".screen", phone), frame = $("iframe", phone), under = $(".under"), note = $(".leave [role=status]", phone);
  const views = $$("[data-view]"), lock = $("[data-lock]"), lockText = $("span", lock), live = $("[data-live]"), leave = $("[data-leave]");
  // A small screen shows no phone: the visitor's own is the frame, and the app opens over the page.
  const small = matchMedia("(max-width: 699px), (max-width: 1099px) and (max-height: 480px)");
  /** app: "" while it is not running, then "opening", "ready" or "failed". own: the theme picked inside it.
      follows: the app is on "System" and changes with the visitor's device by itself. */
  const state = { view: "home", locked: false, app: "", own: "", follows: true, sample: true };
  const full = () => phone.classList.contains("full");
  /** The strip above the screen is part of what the screen shows. */
  const tint = () => phone.classList.toggle("dark", ((!state.locked && state.own) || themeNow()) === "dark");
  let latest = 0, waiting = 0;

  /** What stands on the phone: the app itself lies over its picture once it is ready. */
  function picture(theme = themeNow()) {
    const img = new Image(880, 1760);
    img.src = `${phone.dataset.src}${theme}-${state.locked ? "lock" : state.app ? "home" : state.view}.webp`;
    img.alt = state.locked ? under.dataset.locked : state.app ? "" : $(`[data-view="${state.view}"]`).dataset.alt;
    return img;
  }
  const loaded = (img) => img.decode().catch(() => {});

  function put(img, fade) {
    const old = $$("img", screen);
    screen.prepend(img);
    if (fade) { old.forEach((o) => o.classList.add("gone")); setTimeout(() => old.forEach((o) => o.remove()), 300); } else old.forEach((o) => o.remove());
    tint();
  }

  /** Show a screen: the new picture is ready before the old one fades off it. */
  async function paint() {
    if (small.matches && !full()) return;
    const mine = ++latest, img = picture();
    await loaded(img);
    if (mine === latest) put(img, true);
  }

  // The first picture comes from <picture>, so it is right before this runs. A small
  // page keeps the empty one. Not currentSrc: on a slow line it can still be blank
  // here, and a dark page then showed the light picture.
  if (!small.matches) { const first = $("img", screen).cloneNode(); first.src = picture().src; $("picture", screen).replaceWith(first); }

  function label() {
    views.forEach((b) => b.setAttribute("aria-pressed", String(!state.app && b.dataset.view === state.view)));
    lock.classList.toggle("open", state.locked);
    lockText.textContent = state.locked ? lockText.dataset.off : lockText.dataset.on;
    live.textContent = state.app ? live.dataset.off : live.dataset.on;
    under.textContent = state.locked ? under.dataset.locked : { "": under.dataset.shown, opening: note.dataset.opening, ready: under.dataset.running, failed: note.dataset.failed }[state.app];
    note.textContent = { "": "", opening: note.dataset.opening, ready: state.sample ? note.dataset.ready : "", failed: note.dataset.failed }[state.app];
    phone.classList.toggle("locked", state.locked);
    phone.classList.toggle("ready", state.app === "ready");
    phone.classList.toggle("waiting", state.app === "opening" || state.app === "failed");
    phone.classList.toggle("failed", state.app === "failed");
  }

  /** The app is a few megabytes: until it has drawn itself, its picture stands in. */
  function startApp() {
    Object.assign(state, { app: "opening", own: "", follows: !root.dataset.theme, sample: prepareApp(root.dataset.theme || "system", JSON.parse(phone.dataset.names)) });
    frame.hidden = false;
    // The page being left still shows its text for a moment: do not take it for the new one.
    if (frame.contentDocument?.documentElement) frame.contentDocument.documentElement.dataset.left = "yes";
    // Not frame.src: that would add a step to the visitor's Back.
    frame.contentWindow.location.replace(new URL(frame.dataset.src, location.href));
    // So that the lock covers the app at once, on a slow line too.
    new Image().src = `${phone.dataset.src}${themeNow()}-lock.webp`;
    clearInterval(waiting);
    let loadedAt = 0;
    waiting = setInterval(() => {
      const page = frame.contentDocument, here = page && !page.documentElement.dataset.left && page.URL !== "about:blank";
      const app = here && page.getElementById("root"), drawn = app && app.innerText.length > 60;
      if (here && page.readyState === "complete") loadedAt ||= Date.now();
      // No page at all is the browser's own error page, and one without the app's root the
      // server's. A page that stays empty lost its script on the way.
      if (page && !drawn && !(loadedAt && (!app || Date.now() - loadedAt > 12000))) return;
      clearInterval(waiting);
      state.app = drawn ? "ready" : "failed";
      if (drawn) followSheet(app);
      label();
    }, 150);
  }

  /** A theme picked inside the app. When the app is all there is to see, it is the page's theme too. */
  function picked(theme) {
    state.own = theme;
    if (full()) keepTheme(theme);
    tint();
  }
  /** The app changes its colours under a sheet of the new page colour: the strip above
      the screen goes with the sheet, not after it. */
  function followSheet(app) {
    const follow = (sheet) => {
      if (!sheet.isConnected) return;
      const theme = parseInt(getComputedStyle(sheet).backgroundColor.slice(4), 10) < 128 ? "dark" : "light";
      if (theme !== (state.own || themeNow())) picked(theme);
    };
    // Another pick while the sheet is up: it is the same sheet, turning to another colour.
    const again = new MutationObserver((changes) => follow(changes[0].target));
    new MutationObserver((changes) => {
      const sheet = changes.flatMap((c) => [...c.addedNodes]).find((n) => n.dataset?.testid === "theme-fade");
      if (!sheet) return;
      follow(sheet);
      again.disconnect();
      again.observe(sheet, { attributes: true, attributeFilter: ["style"] });
    }).observe(app, { childList: true, subtree: true });
  }
  function stopApp() {
    clearInterval(waiting);
    Object.assign(state, { app: "", own: "" });
    frame.hidden = true;
    frame.contentWindow.location.replace("about:blank");
  }

  /** Everything beside the open app is out of reach until it is closed. */
  function rest(off) {
    for (let el = phone; el !== document.body; el = el.parentElement) {
      for (const other of el.parentElement.children) if (other !== el) other.inert = off;
    }
  }
  let wasLocked = false, leaving = 0;
  function openFull() {
    if (full()) return;
    if (!history.state?.app) history.pushState({ app: true }, "");
    // The lock button is not on this page size: open now, and locked again once the phone is back.
    wasLocked = state.locked;
    state.locked = false;
    phone.classList.add("full");
    paper = APP_PAPER;
    showTheme();
    rest(true);
    put(picture(), false);
    startApp();
    label();
    leave.focus({ preventScroll: true });
  }
  function closeFull() {
    if (!full()) return;
    phone.classList.remove("full");
    paper = PAPER;
    showTheme();
    rest(false);
    stopApp();
    state.locked = wasLocked;
    label();
    paint();
    live.focus({ preventScroll: true });
  }
  // The phone's own Back closes the app, not the site; Forward and a reload open it again.
  addEventListener("popstate", (ev) => { clearTimeout(leaving); leaving = 0; if (ev.state?.app) openFull(); else closeFull(); });
  if (history.state?.app) openFull();
  /** One step only: a second tap while the first is on its way would leave the site. */
  const goBack = () => { if (leaving || !full()) return; leaving = setTimeout(() => { leaving = 0; }, 3000); history.back(); };
  leave.addEventListener("click", goBack);
  addEventListener("keydown", (ev) => { if (ev.key === "Escape") goBack(); });
  small.addEventListener("change", () => {
    if (small.matches && state.app && !full()) { stopApp(); label(); }
    paint();
  });

  const toPhone = () => phone.scrollIntoView({ block: "center", behavior: calm.matches ? "auto" : "smooth" });
  /** On a narrow page the controls sit below the phone: bring it back when most of it is out of view. */
  const seePhone = () => {
    const { top, bottom, height } = phone.getBoundingClientRect();
    if (Math.min(bottom, innerHeight) - Math.max(top, 0) < height * 0.5) toPhone();
  };
  /** Only the lock button opens the lock. Anything else pressed meanwhile points at it. */
  const nudge = () => lock.animate(calm.matches ? [{ opacity: 1 }, { opacity: 0.5 }, { opacity: 1 }] : [0, -6, 5, -3, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 340, easing: "ease-out" });

  views.forEach((b) => b.addEventListener("click", () => {
    if (state.app) stopApp();
    state.view = b.dataset.view;
    if (state.locked) nudge();
    label();
    paint();
    seePhone();
  }));
  screen.addEventListener("click", () => { if (state.locked) nudge(); });
  lock.addEventListener("click", () => { state.locked = !state.locked; label(); paint(); seePhone(); });
  live.addEventListener("click", () => {
    if (small.matches) { openFull(); return; }
    if (state.app) stopApp(); else startApp();
    if (state.locked) nudge();
    label();
    paint();
    if (state.app) toPhone();
  });
  $$("[data-live-link]").forEach((a) => a.addEventListener("click", (ev) => {
    ev.preventDefault();
    if (small.matches || !state.app) live.click(); else toPhone();
  }));
  const headLink = $(".nav [data-live-link]");
  new IntersectionObserver(([seen]) => headLink.classList.toggle("spare", seen.isIntersecting), { rootMargin: "-64px 0px 0px" }).observe(live);

  // A hand on its way to a button: fetch the picture it will ask for.
  const fetchSoon = (el, names, theme = () => themeNow()) => el.addEventListener("pointerenter", () => names().forEach((n) => { new Image().src = `${phone.dataset.src}${theme()}-${n}.webp`; }));
  fetchSoon($(".views"), () => views.map((b) => b.dataset.view));
  fetchSoon(lock, () => ["lock", state.view]);
  if (!small.matches) $$("[data-theme-toggle], .pick:has([data-theme-set])").forEach((el) => fetchSoon(el, () => [state.locked ? "lock" : state.app ? "home" : state.view], () => (themeNow() === "dark" ? "light" : "dark")));

  withTheme.before = async (theme) => {
    if (small.matches) return null;
    const img = picture(theme);
    await Promise.race([loaded(img), new Promise((r) => setTimeout(r, 400))]);
    return img;
  };
  withTheme.change = (img) => {
    if (state.app) startApp();
    label();
    // What the phone should show may have changed while this picture was loading.
    if (img && img.src === picture().src) { latest++; put(img, false); } else paint();
  };
  systemDark.addEventListener("change", () => {
    if (root.dataset.theme) return;
    showTheme();
    // An app that follows the device is left running, with whatever is being typed in it.
    if (state.app && !state.follows) startApp();
    state.own = "";
    label();
    paint();
  });

  // The app writes its settings where this page can see them. So does the app in another tab, which is not this one's business.
  addEventListener("storage", (ev) => {
    if (ev.key !== SETTINGS || !ev.newValue || state.app !== "ready" || document.hidden) return;
    const mode = JSON.parse(ev.newValue).state.themeMode;
    state.follows = mode === "system";
    picked(mode === "system" ? systemTheme() : mode);
  });

  const fit = () => screen.style.setProperty("--fit", String(screen.clientWidth / 393));
  new ResizeObserver(fit).observe(screen);
  fit();
  label();
  tint();
} else systemDark.addEventListener("change", showTheme);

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
