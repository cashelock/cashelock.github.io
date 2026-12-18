// Cashelock site interactions. No dependencies.
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Header gets a surface once the page scrolls.
const top = document.querySelector(".top");
const onScroll = () => top.classList.toggle("scrolled", scrollY > 8);
addEventListener("scroll", onScroll, { passive: true });
onScroll();

// Sections fade in once as they enter the viewport.
const reveals = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window && !reduced) {
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -10% 0px" });
  reveals.forEach((el) => io.observe(el));
} else {
  reveals.forEach((el) => el.classList.add("in"));
}

// Hero: swipeable screens with dots.
const reel = document.querySelector(".reel");
if (reel) {
  const dots = [...document.querySelectorAll(".hero .dots button")];
  const mark = () => {
    const step = reel.children[1] ? reel.children[1].offsetLeft - reel.children[0].offsetLeft : reel.clientWidth;
    const i = Math.round(reel.scrollLeft / step);
    dots.forEach((d, n) => d.setAttribute("aria-current", n === i ? "true" : "false"));
  };
  reel.addEventListener("scroll", mark, { passive: true });
  dots.forEach((d, n) => d.addEventListener("click", () => reel.children[n].scrollIntoView({ inline: "center", block: "nearest", behavior: reduced ? "auto" : "smooth" })));
  mark();
}

// Segmented controls: demo frame and the translated balance card.
const demoPhone = document.querySelector(".demo-phone");
const L10N = {
  az: { total: "ÜMUMİ BALANS", up: "↑ +₼1,850.00 bu ay", down: "↓ -₼295.40 bu ay", wallets: "Cüzdanlarım", all: "Hamısını gör" },
  en: { total: "TOTAL BALANCE", up: "↑ +₼1,850.00 this month", down: "↓ -₼295.40 this month", wallets: "My Wallets", all: "See All" },
  ru: { total: "ОБЩИЙ БАЛАНС", up: "↑ +₼1,850.00 в этом месяце", down: "↓ -₼295.40 в этом месяце", wallets: "Мои Кошельки", all: "Все" },
  tr: { total: "TOPLAM BAKİYE", up: "↑ +₼1,850.00 bu ay", down: "↓ -₼295.40 bu ay", wallets: "Cüzdanlarım", all: "Tümünü Gör" },
};
document.querySelectorAll(".seg").forEach((seg) => {
  const buttons = [...seg.querySelectorAll("button")];
  buttons.forEach((b) => b.addEventListener("click", () => {
    buttons.forEach((o) => o.setAttribute("aria-pressed", o === b));
    if (seg.dataset.kind === "lang") {
      const card = document.getElementById("lang-card");
      const t = L10N[b.dataset.lang];
      card.classList.add("swapping");
      setTimeout(() => {
        card.querySelectorAll("[data-t]").forEach((el) => { el.textContent = t[el.dataset.t]; });
        card.lang = b.dataset.lang;
        card.classList.remove("swapping");
      }, reduced ? 0 : 160);
    } else if (seg.dataset.kind === "frame" && demoPhone) {
      demoPhone.classList.toggle("ios", b.dataset.frame === "ios");
    }
  }));
});

// Privacy: a destination row lights up its line on the map.
const map = document.querySelector(".map");
document.querySelectorAll(".dest li").forEach((li) => {
  const on = () => {
    map.dataset.on = li.dataset.k;
    map.querySelectorAll(".node").forEach((n) => n.classList.toggle("on", n.dataset.k === li.dataset.k));
    document.querySelectorAll(".dest li").forEach((o) => o.classList.toggle("on", o === li));
  };
  const off = () => {
    delete map.dataset.on;
    map.querySelectorAll(".node.on").forEach((n) => n.classList.remove("on"));
    li.classList.remove("on");
  };
  li.addEventListener("pointerenter", on);
  li.addEventListener("pointerleave", off);
  li.addEventListener("focus", on);
  li.addEventListener("blur", off);
  li.addEventListener("click", on);
});

// Light and dark: drag the divider inside the phone.
document.querySelectorAll(".cmp").forEach((cmp) => {
  const view = cmp.querySelector(".view");
  const range = cmp.querySelector("input[type=range]");
  const set = () => view.style.setProperty("--pos", `${range.value}%`);
  range.addEventListener("input", set);
  set();
});

// Wallet cards fan out on tap.
document.querySelectorAll(".fan").forEach((fan) => fan.addEventListener("click", () => {
  const open = fan.classList.toggle("open");
  fan.setAttribute("aria-expanded", open);
}));

// A PIN pad that works. The code is shown in the copy above it.
document.querySelectorAll(".pin").forEach((pin) => {
  const dots = [...pin.querySelectorAll(".dots4 i")];
  const msg = pin.querySelector(".msg");
  let code = "";
  const paint = () => dots.forEach((d, i) => d.classList.toggle("f", i < code.length));
  const reset = () => { code = ""; pin.classList.remove("ok", "shake"); paint(); };
  pin.querySelectorAll(".pad button:not(.ghost)").forEach((b) => b.addEventListener("click", () => {
    if (pin.classList.contains("ok")) reset();
    if (b.hasAttribute("data-del")) { code = code.slice(0, -1); paint(); msg.textContent = ""; return; }
    if (code.length >= 4) return;
    code += b.textContent;
    paint();
    if (code.length < 4) { msg.textContent = ""; return; }
    if (code === pin.dataset.code) {
      pin.classList.add("ok");
      msg.style.color = "";
      msg.textContent = pin.dataset.ok;
      setTimeout(reset, 1800);
    } else {
      pin.classList.add("shake");
      msg.style.color = "#c2410c";
      msg.textContent = pin.dataset.bad;
      setTimeout(() => { reset(); }, 700);
    }
  }));
});

// Live demo loads only on request: the app bundle is large.
const start = document.getElementById("demo-start");
const frame = document.getElementById("demo-frame");
if (start && frame) start.addEventListener("click", () => {
  frame.src = frame.dataset.src;
  frame.hidden = false;
  start.closest(".poster").hidden = true;
  frame.focus();
});
