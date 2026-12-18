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
    const step = reel.children[1] ? reel.children[1].offsetLeft - reel.children[0].offsetLeft : reel.clientWidth;
    const i = Math.round(reel.scrollLeft / step);
    dots.forEach((d, n) => d.setAttribute("aria-current", n === i ? "true" : "false"));
  };
  reel.addEventListener("scroll", mark, { passive: true });
  dots.forEach((d, n) => d.addEventListener("click", () => reel.children[n].scrollIntoView({ inline: "center", block: "nearest", behavior: reduced ? "auto" : "smooth" })));
  mark();
}

// Segmented controls.
const demoPhone = document.querySelector(".demo-phone");
document.querySelectorAll(".seg").forEach((seg) => {
  const buttons = [...seg.querySelectorAll("button")];
  buttons.forEach((b) => b.addEventListener("click", () => {
    buttons.forEach((o) => o.setAttribute("aria-pressed", o === b));
    const kind = seg.dataset.kind;
    if (kind === "lang") {
      const label = document.getElementById("lang-label");
      label.classList.add("out");
      setTimeout(() => { label.textContent = b.dataset.text; label.lang = b.dataset.lang; label.classList.remove("out"); }, 160);
    } else if (kind === "mode") {
      swap(document.getElementById("mode-img"), b.dataset.src);
    } else if (kind === "frame" && demoPhone) {
      demoPhone.classList.toggle("ios", b.dataset.frame === "ios");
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
