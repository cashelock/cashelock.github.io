"""Build the Cashelock landing pages from one template and four language files.

    python tools/build.py

Reads tools/i18n/{az,en,ru,tr}.json and writes index.html (Azerbaijani, the
default), en/index.html, ru/index.html and tr/index.html. No dependencies
beyond the Python standard library. Edit copy in the JSON files, layout here.
"""
import html
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
LANGS = ["az", "en", "ru", "tr"]
SHOTS = ["1-dashboard", "2-budgets", "3-calendar", "4-analytics", "5-add-expense", "6-settings"]
ASSET_VERSION = "25"
# Public address. Only the head tags that must be absolute use it (canonical,
# hreflang, og:url, og:image). Change it here if the site moves.
SITE = "https://lvusall.github.io/cashelock.github.io/"


def e(s):
    return html.escape(str(s), quote=True)


ICON = {
    "check": '<path d="M20 6 9 17l-5-5"/>',
    "arrow": '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    "globe": '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
    "user": '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    "phone": '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>',
    "lock": '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    "bank": '<path d="M3 21h18"/><path d="M5 18v-7M9.5 18v-7M14.5 18v-7M19 18v-7"/><path d="M12 3 21 8H3z"/>',
    "userx": '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0"/><path d="m17 8 5 5M22 8l-5 5"/>',
    "eyeoff": '<path d="M10.7 5.1A10 10 0 0 1 12 5c5 0 9 4.5 10 7a13 13 0 0 1-2.2 3.3"/><path d="M6.6 6.6C4.4 8 2.8 10.2 2 12c1 2.5 5 7 10 7 1.9 0 3.6-.6 5.1-1.5"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="m2 2 20 20"/>',
    "serveroff": '<path d="M7 2h13a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-5"/><path d="M10 10H4a2 2 0 0 1-2-2V4a2 2 0 0 1 1.3-1.9"/><path d="M22 17v-1a2 2 0 0 0-2-2h-1"/><path d="M4 14a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h16a2 2 0 0 0 1.3-.5"/><path d="M6 6h.01M6 18h.01"/><path d="m2 2 20 20"/>',
    "key": '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
    "wifioff": '<path d="M12 20h.01"/><path d="M8.5 16.4a5 5 0 0 1 7 0"/><path d="M2 8.8a15 15 0 0 1 4.2-2.6"/><path d="M10.7 5A15 15 0 0 1 22 8.8"/><path d="M5 12.9a10 10 0 0 1 5.2-2.7"/><path d="M16.9 13.5A10 10 0 0 1 19 12.9"/><path d="m2 2 20 20"/>',
    "cloudoff": '<path d="m2 2 20 20"/><path d="M5.8 5.8A7 7 0 0 0 9 19h8.5a4.5 4.5 0 0 0 1.3-.2"/><path d="M21.5 16.5A4.5 4.5 0 0 0 17.5 10h-1.8A7 7 0 0 0 10 5.1"/>',
    "chev": '<path d="m6 9 6 6 6-6"/>',
}


def icon(name, cls=""):
    return ('<svg class="%s" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" '
            'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">%s</svg>') % (cls, ICON[name])


STATUS_BAR = ('<div class="bar" aria-hidden="true"><span>9:41</span><span class="ic">'
              '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="2" y="15" width="3.5" height="6" rx="1"/><rect x="7.5" y="11" width="3.5" height="10" rx="1"/><rect x="13" y="7" width="3.5" height="14" rx="1"/><rect x="18.5" y="3" width="3.5" height="18" rx="1"/></svg>'
              '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 20.5 1.6 8.9a15 15 0 0 1 20.8 0z"/></svg>'
              '<svg viewBox="0 0 28 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="1.5" y="6" width="22" height="12" rx="3.5"/><rect x="4" y="8.5" width="15" height="7" rx="1.5" fill="currentColor" stroke="none"/></svg>'
              '</span></div>')


def device(r, shot, alt, night=False, eager=False, inner_extra="", follow_scheme=True):
    """An Android phone. The screen keeps the screenshot's own aspect ratio, so
    nothing is cropped. With follow_scheme the dark screenshot shows when the
    visitor's system is in dark mode."""
    mode = "dark" if night else "light"
    load = 'fetchpriority="high"' if eager else 'loading="lazy" decoding="async"'
    src = "%sassets/shots/%s%s-%s.webp" % (r, "{L}", mode, shot)
    img = '<img src="%s" alt="%s" width="1100" height="2200" %s>' % (src, e(alt), load)
    if follow_scheme and not night:
        img = '<picture><source srcset="%s" media="(prefers-color-scheme: dark)">%s</picture>' % (src.replace("light-", "dark-"), img)
    return ('<div class="device%s%s"><div class="glass">%s<span class="cam" aria-hidden="true"></span>'
            '<div class="screen">%s%s</div></div></div>') % (
        " night" if night else "", " follow" if follow_scheme else "", STATUS_BAR, img, inner_extra)


def rel(t, other):
    """Relative link from page t to the root of page other."""
    up = "" if t["lang"] == "az" else "../"
    target = up + ("" if other["lang"] == "az" else other["lang"] + "/")
    return target or "./"


def absolute(t):
    """Public URL of a language's page."""
    return SITE + ("" if t["lang"] == "az" else t["lang"] + "/")


def local_money(t, markup):
    """Sample amounts in the format the app uses for the page's language."""
    seps = {"ru": ("\u00a0", ","), "tr": (".", ",")}.get(t["lang"])
    if not seps:
        return markup
    return re.sub(r"(?<=[₼$€])([\d,]+)\.(\d\d)", lambda m: m[1].replace(",", seps[0]) + seps[1] + m[2], markup)


def lang_menu(t, all_t, cls=""):
    items = "".join('<li><a href="%s" lang="%s" hreflang="%s"%s>%s</a></li>' % (
        rel(t, o), o["lang"], o["lang"], ' aria-current="true"' if o["lang"] == t["lang"] else "", e(o["name"])) for o in all_t)
    return ('<details class="lang %s"><summary aria-label="%s">%s<span>%s</span>%s</summary><ul>%s</ul></details>') % (
        cls, e(t["nav"]["lang"]), icon("globe"), e(t["short"]), icon("chev"), items)


def page(t, all_t):
    r = "" if t["lang"] == "az" else "../"
    priv = r + "privacy/#" + ("az" if t["lang"] == "az" else "en")
    n, h, p, f, s, hw, c, sec, fq, fn, ft = (t[k] for k in ("nav", "hero", "privacy", "features", "show", "how", "cur", "sec", "faq", "final", "footer"))

    alternates = "".join('<link rel="alternate" hreflang="%s" href="%s">' % (o["lang"], absolute(o)) for o in all_t)
    alternates += '<link rel="alternate" hreflang="x-default" href="%s">' % SITE
    nav_links = ('<a href="#features">%s</a><a href="#privacy">%s</a><a href="#how">%s</a><a href="#faq">%s</a>' % (
        e(n["features"]), e(n["privacy"]), e(n["how"]), e(n["faq"])))
    sheet_langs = "".join('<a href="%s" lang="%s" hreflang="%s"%s>%s</a>' % (
        rel(t, o), o["lang"], o["lang"], ' aria-current="true"' if o["lang"] == t["lang"] else "", e(o["name"])) for o in all_t)

    facts = "".join("<li>%s%s</li>" % (icon("check"), e(x)) for x in h["facts"])

    points_icons = ["userx", "eyeoff", "serveroff", "key", "wifioff", "cloudoff"]
    points = "".join("<li>%s<div><b>%s</b><p>%s</p></div></li>" % (icon(i), e(a), e(b)) for i, (a, b) in zip(points_icons, p["points"]))

    def ticks(lst):
        return "".join("<li>%s<span>%s<small>%s</small></span></li>" % (icon("check"), e(a), e(b)) for a, b in lst)

    s1, s2, s3, pr, s5 = f["s1"], f["s2"], f["s3"], f["pair"], f["s5"]
    plan = "".join("<li><b>%s</b><p>%s</p></li>" % (e(a), e(b)) for a, b in s3["list"])

    tabs = "".join(
        '<button type="button" role="tab" id="tab-%d" aria-controls="stage" aria-selected="%s" tabindex="%s" data-src="%sassets/shots/{L}light-%s.webp" data-alt="%s" data-note="%s">%s<small>%s</small></button>' % (
            i, "true" if i == 0 else "false", "0" if i == 0 else "-1", r, shot, e(lbl), e(note), e(lbl), e(note))
        for i, (shot, (lbl, note)) in enumerate(zip(SHOTS, s["tabs"])))

    minis = [
        '<div class="mini" aria-hidden="true"><div class="mini-row"><span><i style="background:#2563eb"></i>%s</span><span class="money">₼3,331.90</span></div><div class="mini-row"><span><i style="background:#7c3aed"></i>%s</span><span class="money">₼152.70</span></div></div>' % (e(hw["bank"]), e(hw["w_cash"])),
        '<div class="mini" aria-hidden="true"><div class="mini-row"><span><i style="background:#16a06a"></i>%s</span><span class="money pos">+₼1,850.00</span></div><div class="mini-row"><span><i style="background:#f97316"></i>%s</span><span class="money neg">−₼24.60</span></div></div>' % (e(hw["tx_income"]), e(hw["tx_food"])),
        '<div class="mini" aria-hidden="true"><div class="mini-row"><span><i style="background:#f97316"></i>%s</span><span class="money">₼182.10 / ₼400.00</span></div><div class="mini-bar"><i style="width:45.5%%"></i></div><small><span>%s</span><span class="money">₼217.90</span></small></div>' % (e(hw["budget"]), e(hw["left"])),
    ]
    steps = "".join('<li class="step reveal"><span class="no" aria-hidden="true">%d</span><div><h3>%s</h3><p>%s</p>%s</div></li>' % (
        i + 1, e(a), e(b), local_money(t, minis[i])) for i, (a, b) in enumerate(hw["steps"]))

    wallet_rows = [("AZN", c["w"][0][0], "₼3,331.90"), ("USD", c["w"][1][0], "$420.00"), ("EUR", c["w"][2][0], "€150.00")]
    wallets = "".join('<li class="wallet"><span class="code">%s</span><span><b>%s</b><small>%s</small></span><span class="money">%s</span></li>' % (
        code, e(name), e(sub), local_money(t, amt)) for (code, name, amt), (_, sub) in zip(wallet_rows, c["w"]))

    spec = "".join("<div><dt>%s</dt><dd>%s</dd></div>" % (e(a), b) for a, b in sec["rows"])  # dd is trusted markup from our own JSON (may hold <code>)
    faq = "".join('<details><summary>%s<span class="pm" aria-hidden="true"></span></summary><p>%s</p></details>' % (e(q), e(a)) for q, a in fq["items"])

    ld = {
        "@context": "https://schema.org", "@type": "SoftwareApplication", "name": "Cashelock",
        "operatingSystem": "Android", "applicationCategory": "FinanceApplication",
        "description": t["meta"]["desc"], "inLanguage": ["az", "en", "ru", "tr"],
    }
    compare_extra = ('<img class="night" src="%sassets/shots/{L}dark-1-dashboard.webp" alt="%s" width="1100" height="2200" loading="lazy" decoding="async">'
                     '<span class="split" aria-hidden="true"></span><input type="range" min="0" max="100" value="50" aria-label="%s">') % (r, e(s5["dark"]), e(s5["slider"]))
    frame_extra = '<iframe title="%s" data-src="%sapp/" hidden></iframe>' % (e(s["frame_title"]), r)

    return f'''<!doctype html>
<html lang="{t["lang"]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(t["meta"]["title"])}</title>
<meta name="description" content="{e(t["meta"]["desc"])}">
<meta name="theme-color" content="#101d1b">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Cashelock">
<meta property="og:title" content="{e(t["meta"]["title"])}">
<meta property="og:description" content="{e(t["meta"]["desc"])}">
<meta property="og:locale" content="{t["meta"]["og_locale"]}">
<meta property="og:url" content="{absolute(t)}">
<meta property="og:image" content="{SITE}assets/og-{t["lang"]}.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{r}assets/favicon.png">
<link rel="canonical" href="{absolute(t)}">
{alternates}
<link rel="preload" href="{r}assets/fonts/Geist_600SemiBold.ttf" as="font" type="font/ttf" crossorigin>
<link rel="preload" href="{r}assets/shots/{{L}}light-1-dashboard.webp" as="image" media="(prefers-color-scheme: light)">
<link rel="preload" href="{r}assets/shots/{{L}}dark-1-dashboard.webp" as="image" media="(prefers-color-scheme: dark)">
<script>document.documentElement.classList.add("js")</script>
<link rel="stylesheet" href="{r}assets/site.css?v={ASSET_VERSION}">
<script type="module" src="{r}assets/site.js?v={ASSET_VERSION}"></script>
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
</head>
<body>
<a class="skip" href="#main">{e(t["skip"])}</a>

<header class="nav">
  <div class="wrap">
    <a class="brand" href="./"><span class="mark" aria-hidden="true"><i></i><i></i><i></i></span>Cashelock</a>
    <nav class="nav-links" aria-label="{e(n["main"])}">{nav_links}</nav>
    <div class="nav-actions">
      {lang_menu(t, all_t)}
      <a class="btn btn-jade nav-cta" href="#explore">{e(n["cta"])}</a>
      <button class="menu-btn" type="button" aria-expanded="false" aria-controls="sheet" aria-label="{e(n["menu"])}"><span></span></button>
    </div>
  </div>
</header>
<div class="sheet" id="sheet" hidden>
  {nav_links}
  <a class="btn btn-jade" href="#explore">{e(n["cta"])}</a>
  <div class="langs" role="group" aria-label="{e(n["lang"])}">{sheet_langs}</div>
</div>

<main id="main">
  <section class="hero dark" aria-labelledby="hero-title">
    <div class="wrap hero-grid">
      <div>
        <h1 class="display in" id="hero-title" lang="en"><span>Your Money.</span><span>Your Device.</span><span>Your Control.</span></h1>
        <p class="lead in d1">{e(h["sub"])}</p>
        <p class="actions in d2"><a class="btn btn-jade" href="#explore">{e(h["cta1"])}{icon("arrow", "arrow")}</a><a class="btn btn-line" href="#how">{e(h["cta2"])}</a></p>
        <ul class="facts in d3">{facts}</ul>
        <p class="release in d4"><i aria-hidden="true"></i>{e(h["release"])}</p>
      </div>
      <div class="boundary">
        <span class="boundary-label"><i aria-hidden="true"></i>{e(h["boundary"])}</span>
        {device(r, "1-dashboard", h["alt"], eager=True)}
        <span class="boundary-foot">{e(h["boundary_foot"])}</span>
      </div>
    </div>
  </section>

  <section class="section" id="privacy" aria-labelledby="privacy-title">
    <div class="wrap">
      <div class="head reveal">
        <h2 class="h2" id="privacy-title">{e(p["h"])}</h2>
        <p class="lead">{e(p["lead"])}</p>
      </div>
      <div class="arch reveal" data-path="records">
        <div class="arch-switch" role="group" aria-label="{e(p["switch_label"])}">
          <button type="button" class="r" aria-pressed="true" data-path="records" data-caption="{e(p["cap_records"])}"><i aria-hidden="true"></i>{e(p["switch_records"])}</button>
          <button type="button" class="x" aria-pressed="false" data-path="rates" data-caption="{e(p["cap_rates"])}"><i aria-hidden="true"></i>{e(p["switch_rates"])}</button>
        </div>
        <div class="flow">
          <div class="zone-device">
            <span class="boundary-label"><i aria-hidden="true"></i>{e(h["boundary"])}</span>
            <div class="chain">
              <div class="node" data-k="you"><span class="ni">{icon("user")}</span><span><b>{e(p["you"])}</b><small>{e(p["you_sub"])}</small></span></div>
              <div class="link-v" aria-hidden="true"></div>
              <div class="node" data-k="app"><span class="ni">{icon("phone")}</span><span><b>{e(p["app"])}</b><small>{e(p["app_sub"])}</small></span></div>
              <div class="link-v" aria-hidden="true"></div>
              <div class="node" data-k="store"><span class="ni">{icon("lock")}</span><span><b>{e(p["store"])}</b><small>{e(p["store_sub"])}</small></span></div>
            </div>
          </div>
          <div class="zone-out">
            <div class="node"><span class="ni">{icon("bank")}</span><span><b>{e(p["rates"])}</b><small>{e(p["rates_sub"])}</small><span class="hosts">cbar.az, open.er-api.com</span></span></div>
            <div class="link-in"><span class="pipe" aria-hidden="true"></span>{e(p["rates_in"])}</div>
          </div>
        </div>
        <p class="arch-caption" aria-live="polite">{e(p["cap_records"])}</p>
        <div class="legend"><span><i aria-hidden="true"></i>{e(p["legend_records"])}</span><span><i class="g" aria-hidden="true"></i>{e(p["legend_rates"])}</span></div>
      </div>
      <ul class="points">{points}</ul>
    </div>
  </section>

  <section class="section" id="features" aria-labelledby="features-title">
    <div class="wrap">
      <div class="head reveal">
        <h2 class="h2" id="features-title">{e(f["h"])}</h2>
        <p class="lead">{e(f["lead"])}</p>
      </div>

      <article class="story">
        <div class="copy reveal"><p class="tag">{e(s1["tag"])}</p><h3 class="h3">{e(s1["h"])}</h3><p class="body">{e(s1["body"])}</p><ul class="ticks">{ticks(s1["ticks"])}</ul></div>
        <div class="figure reveal"><span class="boundary-label light"><i aria-hidden="true"></i>{e(h["boundary"])}</span>{device(r, "1-dashboard", s1["alt"])}</div>
      </article>

      <article class="story flip capture dark">
        <div class="copy reveal"><p class="tag">{e(s2["tag"])}</p><h3 class="h3">{e(s2["h"])}</h3><p class="body">{e(s2["body"])}</p><ul class="ticks">{ticks(s2["ticks"])}</ul></div>
        <div class="figure reveal">{device(r, "5-add-expense", s2["alt"])}<div class="callout callout-scan"><b>{e(s2["callout_t"])}</b><small>{e(s2["callout_s"])}</small></div></div>
      </article>

      <article class="story">
        <div class="copy reveal"><p class="tag">{e(s3["tag"])}</p><h3 class="h3">{e(s3["h"])}</h3><p class="body">{e(s3["body"])}</p><ul class="plan-list">{plan}</ul></div>
        <div class="figure reveal">{device(r, "2-budgets", s3["alt"])}</div>
      </article>

      <div class="pair">
        <div class="intro reveal"><p class="tag">{e(pr["tag"])}</p><h3 class="h3">{e(pr["h"])}</h3></div>
        <figure class="reveal">{device(r, "4-analytics", pr["a"][0])}<figcaption><b>{e(pr["a"][0])}</b><span>{e(pr["a"][1])}</span></figcaption></figure>
        <figure class="reveal">{device(r, "3-calendar", pr["b"][0])}<figcaption><b>{e(pr["b"][0])}</b><span>{e(pr["b"][1])}</span></figcaption></figure>
      </div>

      <article class="story flip">
        <div class="copy reveal"><p class="tag">{e(s5["tag"])}</p><h3 class="h3">{e(s5["h"])}</h3><p class="body">{e(s5["body"])}</p><ul class="ticks">{ticks(s5["ticks"])}</ul></div>
        <div class="figure compare reveal">
          {device(r, "1-dashboard", s5["light"], inner_extra=compare_extra, follow_scheme=False)}
          <p class="compare-hint">{e(s5["hint"])}</p>
        </div>
      </article>
    </div>
  </section>

  <section class="section dark showcase" id="explore" aria-labelledby="explore-title">
    <div class="wrap showcase-grid">
      <div class="col reveal">
        <h2 class="h2" id="explore-title">{e(s["h"])}</h2>
        <p class="lead">{e(s["lead"])}</p>
        <div class="screens" role="tablist" aria-label="{e(s["tabs_label"])}">{tabs}</div>
        <p class="screen-note" aria-live="polite">{e(s["tabs"][0][1])}</p>
        <div class="live">
          <button class="btn btn-jade" type="button" data-run>{e(s["run"])}</button>
          <button class="btn btn-line" type="button" data-back hidden>{e(s["back"])}</button>
          <a class="btn btn-line" href="{r}app/">{e(s["full"])}</a>
        </div>
        <p class="live-note">{e(s["note"])}</p>
      </div>
      <div class="stage reveal" id="stage" role="tabpanel" aria-labelledby="tab-0">
        {device(r, SHOTS[0], s["tabs"][0][0], inner_extra=frame_extra, follow_scheme=False)}
        <p class="stage-status"><i aria-hidden="true"></i><span data-shots="{e(s["status_shots"])}" data-live="{e(s["status_live"])}">{e(s["status_shots"])}</span></p>
      </div>
    </div>
  </section>

  <section class="section" id="how" aria-labelledby="how-title">
    <div class="wrap">
      <div class="head reveal"><h2 class="h2" id="how-title">{e(hw["h"])}</h2><p class="lead">{e(hw["lead"])}</p></div>
      <ol class="steps">{steps}</ol>
    </div>
  </section>

  <section class="section dark" id="currencies" aria-labelledby="cur-title">
    <div class="wrap cur-grid">
      <div class="reveal">
        <h2 class="h2" id="cur-title">{e(c["h"])}</h2>
        <p class="lead" style="margin-top:var(--s-5)">{e(c["lead"])}</p>
        <p class="body" style="margin-top:var(--s-4)">{e(c["body"])}</p>
        <div class="rate-src"><span><i aria-hidden="true"></i>{e(c["src1"])}</span><span><i aria-hidden="true"></i>{e(c["src2"])}</span></div>
      </div>
      <div class="reveal">
        <ul class="wallets" aria-label="{e(c["wallets_label"])}">{wallets}</ul>
        <div class="transfer">
          <div class="legs">
            <div class="leg"><small>{e(c["from"])}</small><b>{e(c["w"][1][0])}</b><span class="money">{local_money(t, "$100.00")}</span></div>
            {icon("arrow")}
            <div class="leg"><small>{e(c["to"])}</small><b>{e(c["w"][0][0])}</b><span>{e(c["at_rate"])}</span></div>
          </div>
          <p>{e(c["transfer_note"])}</p>
        </div>
      </div>
    </div>
  </section>

  <section class="section" id="security" aria-labelledby="sec-title">
    <div class="wrap">
      <div class="head reveal"><h2 class="h2" id="sec-title">{e(sec["h"])}</h2><p class="lead">{e(sec["lead"])}</p></div>
      <dl class="spec reveal">{spec}</dl>
    </div>
  </section>

  <section class="section" id="faq" aria-labelledby="faq-title">
    <div class="wrap faq-grid">
      <div class="head"><h2 class="h2" id="faq-title">{e(fq["h"])}</h2><p class="lead">{e(fq["lead"])}</p></div>
      <div class="faq">{faq}</div>
    </div>
  </section>

  <section class="final dark" aria-labelledby="final-title">
    <span class="ring" aria-hidden="true"></span>
    <div class="wrap">
      <h2 class="h2" id="final-title">{e(fn["h"])}</h2>
      <p class="lead">{e(fn["lead"])}</p>
      <p class="actions"><a class="btn btn-jade" href="#explore">{e(fn["cta"])}{icon("arrow", "arrow")}</a><span class="release" style="margin:0"><i aria-hidden="true"></i>{e(fn["status"])}</span></p>
    </div>
  </section>
</main>

<footer class="footer dark">
  <div class="wrap">
    <div class="footer-grid">
      <div>
        <a class="brand" href="./"><span class="mark" aria-hidden="true"><i></i><i></i><i></i></span>Cashelock</a>
        <p class="tagline" lang="en">Your Money. Your Device. Your Control.</p>
      </div>
      <nav aria-label="{e(ft["product"])}"><h2>{e(ft["product"])}</h2><ul><li><a href="#features">{e(n["features"])}</a></li><li><a href="#privacy">{e(n["privacy"])}</a></li><li><a href="#how">{e(n["how"])}</a></li><li><a href="#explore">{e(n["cta"])}</a></li></ul></nav>
      <nav aria-label="{e(ft["legal"])}"><h2>{e(ft["legal"])}</h2><ul><li><a href="{priv}">{e(ft["privacy_policy"])}</a></li><li><a href="#security">{e(ft["security"])}</a></li><li><a href="#faq">{e(n["faq"])}</a></li></ul></nav>
    </div>
    <div class="base">
      <span>© 2026 Cashelock</span>
      {lang_menu(t, all_t, "up")}
    </div>
  </div>
</footer>
</body>
</html>
'''


def demo_cyrillic():
    """Space Grotesk, the demo's font, has no Cyrillic, and desktop browsers fall
    back to a serif. Lend it Geist's Cyrillic. Safe to run again after a new export."""
    f = ROOT / "app" / "index.html"
    s = f.read_text(encoding="utf-8")
    if "cyrillic-fallback" in s:
        return
    weights = {"400Regular": "400Regular", "500Medium": "500Medium", "600SemiBold": "600SemiBold", "700Bold": "600SemiBold"}
    css = "".join('@font-face{font-family:"SpaceGrotesk_%s";src:url("../assets/fonts/Geist_%s.ttf");unicode-range:U+0400-04FF}' % w for w in weights.items())
    f.write_text(s.replace("</head>", '<style id="cyrillic-fallback">%s</style></head>' % css, 1), encoding="utf-8", newline="\n")
    print("patched app/index.html")


def main():
    demo_cyrillic()
    all_t = []
    for code in LANGS:
        t = json.loads((ROOT / "tools" / "i18n" / f"{code}.json").read_text(encoding="utf-8"))
        assert t["lang"] == code, code
        all_t.append(t)
    for t in all_t:
        out = ROOT / ("index.html" if t["lang"] == "az" else f'{t["lang"]}/index.html')
        out.parent.mkdir(parents=True, exist_ok=True)
        # Localised screenshots live in assets/shots/<lang>/; Azerbaijani (and any
        # language without its own set yet) uses the store set in assets/shots/.
        own = (ROOT / "assets" / "shots" / t["lang"] / "light-1-dashboard.webp").exists() and t["lang"] != "az"
        html_out = page(t, all_t).replace("{L}", t["lang"] + "/" if own else "")
        out.write_text(html_out, encoding="utf-8", newline="\n")
        print("wrote", out.relative_to(ROOT).as_posix())


if __name__ == "__main__":
    main()
