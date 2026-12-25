"""Build the Cashelock site from one template and four language files.

    python tools/build.py

Reads tools/i18n/{az,en,ru,tr}.json. Azerbaijani is the default language and
lives at the root. Python standard library only. Copy lives in the JSON files,
layout here, looks in assets/site.css.
"""
import html
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
LANGS = ["az", "en", "ru", "tr"]
VIEWS = ["home", "add", "budgets", "analytics", "calendar"]
ASSET_VERSION = "41"
# Public address. Only head tags that must be absolute use it. Change it here
# if the site moves.
SITE = "https://cashelock.github.io/"

e = lambda s: html.escape(str(s), quote=True)

MARK = '<span class="mark" aria-hidden="true"><i></i><i></i><i></i></span>'
LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="11" width="15" height="9.5" rx="2.5"/><path class="shut" d="M8 11V7.5a4 4 0 0 1 8 0V11"/><path class="ajar" d="M8 11V6.5a4 4 0 0 1 7.8-1.2"/></svg>'
MOON = '<svg class="moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.4A8.3 8.3 0 0 1 9.6 4 8.3 8.3 0 1 0 20 14.4z"/></svg>'
SUN = '<svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.8v1.8M12 19.4v1.8M2.8 12h1.8M19.4 12h1.8M5.5 5.5l1.3 1.3M17.2 17.2l1.3 1.3M18.5 5.5l-1.3 1.3M6.8 17.2l-1.3 1.3"/></svg>'
BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>'
# A small page has no phone picture, so it downloads none.
BLANK = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="
STATUS_BAR = ('<div class="top" aria-hidden="true">21:40<span>'
              '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 20.5 1.6 8.9a15 15 0 0 1 20.8 0z"/></svg>'
              '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M22 3v18H4z"/></svg>'
              '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="7" y="4" width="10" height="17" rx="2.5"/><rect x="10" y="2" width="4" height="3" rx="1"/></svg>'
              '</span></div>')


def rel(t, other):
    """Relative link from language t's root page to language other's."""
    up = "" if t["lang"] == "az" else "../"
    return (up + ("" if other["lang"] == "az" else other["lang"] + "/")) or "./"


def absolute(t):
    return SITE + ("" if t["lang"] == "az" else t["lang"] + "/")


def phone(t, r):
    src = f'{r}assets/screens/{t["lang"]}/'
    return (f'<div class="phone" data-src="{src}" data-names="{e(json.dumps(t["hero"]["names"], ensure_ascii=False))}"><div class="glass">'
            f'<div class="leave"><button type="button" data-leave>{BACK}{e(t["hero"]["back"])}</button><span role="status" data-opening="{e(t["hero"]["opening"])}" data-ready="{e(t["hero"]["sample"])}" data-failed="{e(t["hero"]["failed"])}"></span></div>{STATUS_BAR}<span class="cam" aria-hidden="true"></span>'
            f'<div class="screen"><picture><source srcset="{BLANK}" media="(max-width: 699px), (max-width: 1099px) and (max-height: 480px)"><source srcset="{src}dark-home.webp" media="(prefers-color-scheme: dark)">'
            f'<img src="{src}light-home.webp" alt="{e(t["hero"]["views"][0][1])}" width="880" height="1760" fetchpriority="high"></picture>'
            f'<iframe title="{e(t["hero"]["frame"])}" data-src="{r}app/" hidden></iframe><p class="fail">{e(t["hero"]["failed_help"])}</p></div></div></div>')


def hero(t, all_t, r):
    h = t["hero"]
    views = "".join(f'<button type="button" data-view="{v}" data-alt="{e(alt)}" aria-pressed="{"true" if i == 0 else "false"}">{e(label)}</button>'
                    for i, (v, (label, alt)) in enumerate(zip(VIEWS, h["views"])))
    langs = "".join(f'<a href="{rel(t, o)}" lang="{o["lang"]}" hreflang="{o["lang"]}" aria-label="{o["short"]}, {e(o["name"])}"{" aria-current=true" if o is t else ""}>{o["short"]}</a>' for o in all_t)
    return f'''<section class="hero" aria-labelledby="tagline">
  <h1 class="sr" id="tagline" lang="en">Your Money. Your Device. Your Control.</h1>
  <div class="wrap chart">
    <div class="intro">
      <p class="lead">{e(h["lead"])}</p>
      <p class="go"><button class="btn btn-main" type="button" data-live data-on="{e(h["live"])}" data-off="{e(h["live_stop"])}">{e(h["live"])}</button></p>
      <p class="status">{e(h["status"])}</p>
    </div>
    <div class="col money">
      <p class="phrase" lang="en" aria-hidden="true">Your Money.</p>
      <div class="bar">
        <span class="ask" id="ask-view">{e(h["ask_view"])}</span>
        <div class="views" role="group" aria-labelledby="ask-view">{views}</div>
      </div>
    </div>
    <div class="col device">
      <p class="phrase" lang="en" aria-hidden="true">Your Device.</p>
      <div class="device-bar"></div>
      <div class="stage"><i></i><i></i><i></i>{phone(t, r)}<p class="under" role="status" data-shown="{e(h["shown"])}" data-running="{e(h["running"])}" data-locked="{e(h["locked"])}">{e(h["shown"])}</p></div>
    </div>
    <div class="col control">
      <p class="phrase" lang="en" aria-hidden="true">Your Control.</p>
      <div class="bar">
        <div class="controls">
          <div><span class="ask" id="ask-theme">{e(h["ask_theme"])}</span><div class="pick" role="group" aria-labelledby="ask-theme"><button type="button" data-theme-set="light" aria-pressed="false">{e(h["light"])}</button><button type="button" data-theme-set="dark" aria-pressed="false">{e(h["dark"])}</button></div></div>
          <div><span class="ask" id="ask-lang">{e(h["ask_lang"])}</span><nav class="pick" aria-labelledby="ask-lang">{langs}</nav></div>
          <button class="lock" type="button" data-lock>{LOCK}<span data-on="{e(h["lock"])}" data-off="{e(h["unlock"])}">{e(h["lock"])}</span></button>
        </div>
        <p class="free">{" ".join(f"<span>{e(x)}</span>" for x in h["free"])}</p>
      </div>
    </div>
  </div>
</section>'''


def only(t):
    o = t["only"]
    facts = "".join(f"<div><h3>{e(a)}</h3><p>{e(b)}</p></div>" for a, b in o["facts"])
    return f'''<section class="only" id="device" aria-labelledby="only-title">
  <div class="wrap">
    <h2 id="only-title">{e(o["h"])}</h2>
    <p class="lead">{e(o["lead"])}</p>
    <div class="split">
      <div class="inside"><p>{e(o["in_label"])}</p><p class="words">{e(o["words"])}</p></div>
      <div class="outside"><h3>{e(o["out_h"])}</h3><code>GET https://www.cbar.az/<wbr>currencies/<wbr>23.12.2026.xml</code>{"".join(f"<p>{e(x)}</p>" for x in o["out"]).replace("open.er-api.com", '<span class="host">open.er-api.com</span>')}</div>
    </div>
    <div class="facts">{facts}</div>
  </div>
</section>'''


def money(t, minor, cur="₼", sign=""):
    """A sample amount, written the way the app writes it in this language."""
    dot, comma = {"en": (",", "."), "ru": ("\u00a0", ",")}.get(t["lang"], (".", ","))
    return f'{sign}{cur}{minor // 100:,}'.replace(",", dot) + f"{comma}{minor % 100:02d}"


# One December. The same entries are in the app screens (assets/screens) and in
# the sample the live app starts with (assets/site.js), so every total agrees.
DAYS = [(1, 326000), (5, 314970), (9, 312370), (14, 307420), (17, 307420), (20, 301000), (22, 294710), (23, 294710)]
SPENT = {3: 3, 5: 2, 8: 1, 11: 2, 14: 1, 18: 3, 22: 3}


def fragment(t, day):
    """A piece of the app's own screen for that day, drawn in its colours."""
    f, m = t["month"]["frag"], lambda *a, **k: money(t, *a, **k)
    row = lambda dot, name, sub, amount, cls: f'<div class="row"><i style="background:{dot}"></i><span>{e(name)}<small>{e(sub)}</small></span><b class="{cls}">{amount}</b></div>'
    bar = lambda share, colour: f'<div class="track"><i style="width:{share}%;background:{colour}"></i></div>'
    return {
        1: lambda: f'<div class="wallets">{"".join(f"<div><small>{e(kind)}</small>{e(name)}<b>{amount}</b></div>" for kind, name, amount in ((f["bank"], f["card"], m(249000)), (f["cash_kind"], f["cash"], m(12000)), (f["savings"], f["trip"], m(0, "$"))))}</div>',
        5: lambda: f'<dl class="form"><div><dt>{e(f["amount"])}</dt><dd><b>{m(4830)}</b></dd></div><div><dt>{e(f["shop"])}</dt><dd>{e(f["market"])}</dd></div><div><dt>{e(f["date"])}</dt><dd>{e(f["d5"])}</dd></div></dl>',
        9: lambda: f'<div class="legs"><div><small>{e(f["card"])}</small><b class="minus">{m(17011, sign="−")}</b></div><div><small>{e(f["trip"])}</small><b class="plus">{m(10000, "$", "+")}</b></div></div>',
        14: lambda: row("#a78bfa", f["music"], f["sub_day"], m(990, sign="−"), "minus"),
        17: lambda: row("#60a5fa", f["friend"], f["owes"], m(5000), "plus"),
        20: lambda: f'<div class="plan"><p>{e(f["laptop"])}<small>36%</small></p>{bar(36.1, "#a78bfa")}<p><b>{m(65000)}</b><small>{m(180000)}</small></p></div>',
        22: lambda: f'<div class="plan"><p>{e(f["food"])}<small>{e(f["left"])} {m(3500)}</small></p>{bar(86, "#fb923c")}<p><b>{m(21500)}</b><small>{m(25000)}</small></p></div>',
        23: lambda: '<div class="plan cats">' + "".join(f'<p>{e(n)}<b>{m(v)}</b></p>{bar(round(v / 215, 1), c)}' for n, v, c in zip(f["cats"], (21500, 6200, 2600, 990), ("#fb923c", "#fbbf24", "#60a5fa", "#a78bfa"))) + "</div>",
    }[day]()


def month(t):
    o = t["month"]
    # December 2026 starts on a Tuesday. English weeks start on Sunday in the app.
    lead = 2 if t["lang"] == "en" else 1
    cells = "<i></i>" * lead + "".join(f'<span data-d="{d}"{f" data-heat={SPENT[d]}" if d in SPENT else ""}>{d}</span>' for d in range(1, 32))
    days = "".join(f'<li data-day="{d}" data-label="{e(o["date"].format(d))}" data-sum="{total}"><p class="date" aria-hidden="true">{d}</p><div><h3><span class="sr">{e(o["date"].format(d))}. </span>{e(h)}</h3><p class="soft">{e(b)}</p><div class="frag" role="img" aria-label="{e(alt)}"><div aria-hidden="true">{fragment(t, d)}</div></div></div></li>'
                   for (d, total), (h, b, alt) in zip(DAYS, o["days"]))
    last = DAYS[-1]
    return f'''<section class="month" id="month" aria-labelledby="month-title">
  <div class="wrap">
    <h2 id="month-title">{e(o["h"])}</h2>
    <p class="lead soft">{e(o["lead"])}</p>
    <div class="run">
      <div class="now" aria-hidden="true"><p class="when">{e(o["date"].format(last[0]))}</p><p class="sum" data-lang="{t["lang"]}">{money(t, last[1])}</p><p class="soft total">{e(o["total"])}</p><div class="cal">{cells}</div></div>
      <ol class="days">{days}</ol>
    </div>
  </div>
</section>'''


def control(t):
    o = t["control"]
    rows = "".join(f"<div><dt>{e(a)}</dt><dd>{e(b)}</dd></div>" for a, b in o["rows"])
    return f'''<section class="control-section" id="control" aria-labelledby="control-title">
  <div class="wrap"><h2 id="control-title">{e(o["h"])}</h2><dl class="terms">{rows}</dl></div>
</section>'''


def questions(items):
    return "".join(f'<details><summary>{e(q)}</summary>{"".join(f"<p>{e(x)}</p>" for x in a.split("|"))}</details>' for q, a in items)


def faq(t):
    o = t["faq"]
    return f'''<section class="faq" id="faq" aria-labelledby="faq-title">
  <div class="wrap"><h2 id="faq-title">{e(o["h"])}</h2><div class="qs">{questions(o["items"])}</div></div>
</section>'''


def end(t):
    o = t["end"]
    return f'''<section class="end" aria-labelledby="end-title">
  <div class="wrap"><h2 id="end-title">{e(o["h"])}</h2><p class="lead">{e(o["lead"])}</p><p class="go"><a class="btn" href="#tagline" data-live-link>{e(t["hero"]["live"])}</a></p></div>
</section>'''


def footer(t, all_t, r, page=""):
    """Page is "" on a landing page, or the name of a page one level down."""
    o = t["footer"]
    home = "../" if page else ""
    langs = "".join(f'<li><a href="{lang_link(t, x, "" if page == "privacy" else page) if page != "privacy" else "../" + ("" if x["lang"] == "az" else x["lang"] + "/")}" lang="{x["lang"]}" hreflang="{x["lang"]}"{" aria-current=true" if x is t and page != "privacy" else ""}>{e(x["name"])}</a></li>' for x in all_t)
    return f'''<footer class="foot"><div class="wrap">
  <a class="brand" href="{home or "./"}">{MARK}Cashelock</a>
  <ul class="parts">{"".join(f'<li><a href="{home}#{a}">{e(b)}</a></li>' for a, b in t["nav"]["links"])}</ul>
  <ul><li><a href="{home}support/">{e(o["support"])}</a></li><li><a href="{r}privacy/{"#az" if t["lang"] == "az" else "#en"}">{e(o["privacy"])}</a></li></ul>
  <ul class="langs">{langs}</ul>
  <p>{e(o["legal"])}</p>
</div></footer>'''


def support(t, all_t):
    """The support page: what both stores ask for behind their Support link."""
    o = t["support"]
    mail = contact()
    return f'''<section class="page">
  <div class="wrap">
    <h1>{e(o["h"])}</h1>
    <p class="lead">{e(o["lead"])}</p>
    <p class="mail"><a href="mailto:{mail}">{mail.replace("@", "<wbr>@")}</a></p>
    <p class="soft note">{e(o["note"])}</p>
    <h2>{e(o["h2"])}</h2>
    <div class="qs">{questions(o["items"])}</div>
  </div>
</section>'''


POLICY = ROOT / "tools" / "privacy-source.html"


def contact():
    """The address in the privacy policy. One place, so the two never differ."""
    return re.search(r"<strong>([\w.+-]+@[\w.-]+)</strong>", POLICY.read_text(encoding="utf-8"))[1]


def privacy(all_t):
    """The policy as the app repository generates it, in this site's frame."""
    src = POLICY.read_text(encoding="utf-8")
    body = src[src.index("<main>") + 6:src.index("</main>")]
    mail = contact()
    body = body.replace(f"<strong>{mail}</strong>", f'<strong><a href="mailto:{mail}">{mail}</a></strong>')
    return f'<div class="page policy"><div class="wrap">{body}</div></div>'


def lang_link(t, other, page=""):
    """The same page in another language."""
    up = ("" if t["lang"] == "az" else "../") + ("../" if page else "")
    return (up + ("" if other["lang"] == "az" else other["lang"] + "/") + (page + "/" if page else "")) or "./"


def shell(t, all_t, r, title, desc, body, page=""):
    n = t["nav"]
    tail = f"{page}/" if page else ""
    home = "../" if page else ""
    foot = footer(t, all_t, r, page)
    alternates = "" if page == "privacy" else "".join(f'<link rel="alternate" hreflang="{o["lang"]}" href="{absolute(o)}{tail}">' for o in all_t) + f'<link rel="alternate" hreflang="x-default" href="{SITE}{tail}">'
    app = json.dumps({"@context": "https://schema.org", "@type": "SoftwareApplication", "name": "Cashelock", "operatingSystem": "Android", "applicationCategory": "FinanceApplication", "description": t["meta"]["desc"], "inLanguage": LANGS}, ensure_ascii=False)
    data = "" if page else f'<script type="application/ld+json">{app}</script>\n'
    return f'''<!doctype html>
<html lang="{t["lang"]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<meta name="theme-color" content="#f6f5fa" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0c0d0f" media="(prefers-color-scheme: dark)">
<link rel="icon" href="{r}assets/favicon.png">
<link rel="canonical" href="{absolute(t)}{tail}">
{alternates}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Cashelock">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{absolute(t)}{tail}">
<meta property="og:image" content="{SITE}assets/og-{t["lang"]}.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
{data}<link rel="preload" href="{r}assets/fonts/RobotoFlex-Tall.woff" as="font" type="font/woff" crossorigin>
<link rel="stylesheet" href="{r}assets/site.css?v={ASSET_VERSION}">
<script>document.documentElement.classList.add("js");try{{const t=sessionStorage.getItem("theme");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}}catch{{}}</script>
<script type="module" src="{r}assets/site.js?v={ASSET_VERSION}"></script>
</head>
<body>
<a class="skip" href="#main">{e(t["skip"])}</a>
<header class="nav"><div class="wrap">
  <a class="brand" href="{home or "./"}">{MARK}Cashelock</a>
  <nav aria-label="{e(n["label"])}"><ul>{"".join(f'<li><a href="{home}#{a}">{e(b)}</a></li>' for a, b in n["links"])}</ul></nav>
  <a class="btn btn-main" href="{home}#tagline"{"" if page else " data-live-link"}>{e(n["cta"])}</a>
  <button class="tone" type="button" data-theme-toggle aria-label="{e(t["hero"]["ask_theme"])}: {e(t["hero"]["dark"])}">{MOON}{SUN}</button>
</div></header>
<main id="main">
{body}
</main>
{foot}
</body>
</html>
'''


def demo_page():
    """What a new export of the demo lacks. Its typeface has no Cyrillic: a phone
    fills in with Roboto and so does the demo. It is a part of the site, not a page
    of its own to be found in a search. And its colours are its own. Safe to run
    again."""
    f = ROOT / "app" / "index.html"
    s = f.read_text(encoding="utf-8")
    if 'name="robots"' not in s:
        s = s.replace("</head>", '<meta name="robots" content="noindex"></head>', 1)
        f.write_text(s, encoding="utf-8", newline="\n")
        print("patched app/index.html: noindex")
    if "demo-colours" not in s:
        # Android can darken light pages by itself: the app has its own dark theme.
        # A switch that is on gets a green thumb in the web build, whatever the accent. And
        # sums that Android shrinks to fit their card (adjustsFontSizeToFit) are cut off here.
        fix = ':root{color-scheme:only light}[role="switch"]:has(>input:checked)>div:nth-of-type(2){background-color:#fff!important}[style*="JetBrainsMono_600SemiBold"][style*="font-size: 18px"]{font-size:min(18px,3.9vw)!important}'
        s = s.replace("</head>", f'<style id="demo-colours">{fix}</style></head>', 1)
        f.write_text(s, encoding="utf-8", newline="\n")
        print("patched app/index.html: colours")
    if "cyrillic-fallback" in s:
        return
    weights = {"400Regular": "400", "500Medium": "500", "600SemiBold": "600", "700Bold": "600"}
    css = "".join(f'@font-face{{font-family:"SpaceGrotesk_{k}";src:url("../assets/fonts/Geist-{v}.woff");unicode-range:U+0400-04FF}}' for k, v in weights.items())
    f.write_text(s.replace("</head>", f'<style id="cyrillic-fallback">{css}</style></head>', 1), encoding="utf-8", newline="\n")
    print("patched app/index.html")


def write(path, text):
    out = ROOT / path
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(text, encoding="utf-8", newline="\n")
    print("wrote", path)


def main():
    demo_page()
    all_t = [json.loads((ROOT / "tools" / "i18n" / f"{c}.json").read_text(encoding="utf-8")) for c in LANGS]
    for t in all_t:
        root = t["lang"] == "az"
        r, folder = ("", "") if root else ("../", t["lang"] + "/")
        body = "\n".join([hero(t, all_t, r), month(t), only(t), control(t), faq(t), end(t)])
        write(folder + "index.html", shell(t, all_t, r, t["meta"]["title"], t["meta"]["desc"], body))
        o = t["support"]
        write(folder + "support/index.html", shell(t, all_t, r + "../", o["title"], o["desc"], support(t, all_t), "support"))
    az = all_t[0]
    write("privacy/index.html", shell(az, all_t, "../", "Cashelock: Privacy Policy / Məxfilik siyasəti", "What Cashelock stores on your phone, what it sends, and how to delete it.", privacy(all_t), "privacy"))


if __name__ == "__main__":
    main()
