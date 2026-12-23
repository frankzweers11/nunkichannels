#!/usr/bin/env python3
"""Scan httpdocs/*/index.html, write pages.json, OG images, and social meta in head."""
from __future__ import annotations

import datetime
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

import zenders


def write_public(path: Path, text: str) -> None:
    path.write_text(text, encoding="utf-8")
    os.chmod(path, 0o644)

ROOT = Path(__file__).resolve().parents[1]
HTTPDOCS = ROOT / "httpdocs"
SITE_JSON = HTTPDOCS / "site.json"
PAGES_JSON = HTTPDOCS / "pages.json"
OG_DIR = HTTPDOCS / "images" / "og"
THUMB_DIR = HTTPDOCS / "images" / "thumbs"
SHOTS_JSON = ROOT / "scripts" / "shots.json"
CACHE_DIR = ROOT / ".cache" / "shots"
SHOT_VERSION = "2"  # ophogen om alle screenshots opnieuw te maken
# "zelfportret" is de oude URL van de fable-wand: alleen een doorverwijzing
SKIP_DIRS = {"images", "css", "js", "assets", "fonts", "gids", "zelfportret", "en"}

# Elke pagina bestaat in twee talen, uit één bron: Nederlands op /<slug>/ (het
# bronbestand zelf), Engels op /en/<slug>/ (gegenereerd, niet bewerken).
LANGS = ("nl", "en")
BASE_LANG = "nl"


def lang_path(path: str, lang: str) -> str:
    """Het adres van een pagina in een taal: /hart/ → /en/hart/."""
    path = "/" + path.lstrip("/")
    return path if lang == BASE_LANG else f"/{lang}{path}"


def lang_file(rel: str, lang: str) -> Path:
    """Waar de taalversie van httpdocs/<rel> op schijf staat."""
    return HTTPDOCS / rel if lang == BASE_LANG else HTTPDOCS / lang / rel


def other_lang(lang: str) -> str:
    return "en" if lang == "nl" else "nl"

W, H = 1200, 630
CREAM = (246, 241, 228)
MUTED = (180, 172, 158)

DESC_JSON = ROOT / "scripts" / "descriptions.json"
SEO_JSON = ROOT / "scripts" / "seo.json"
SEO_START = "<!-- nunki:seo -->"
SEO_END = "<!-- /nunki:seo -->"
SOCIAL_START = "<!-- nunki:social -->"
SOCIAL_END = "<!-- /nunki:social -->"
NAV_START = "<!-- nunki:nav -->"
NAV_END = "<!-- /nunki:nav -->"
MARK_START = "<!-- nunki:mark -->"
MARK_END = "<!-- /nunki:mark -->"
TOUCH_START = "<!-- nunki:touch -->"
TOUCH_END = "<!-- /nunki:touch -->"
TOUCH_JS = Path(__file__).resolve().parent / "touch.js"
LEES_START = "<!-- nunki:lees -->"
LEES_END = "<!-- /nunki:lees -->"
LEES_JS = Path(__file__).resolve().parent / "lees.js"
LEES_DIR = Path(__file__).resolve().parent / "lees"
TAAL_START = "<!-- nunki:taal -->"
TAAL_END = "<!-- /nunki:taal -->"
TAAL_JS = Path(__file__).resolve().parent / "taal.js"
TAAL_DIR = Path(__file__).resolve().parent / "taal"
I18N_JSON = Path(__file__).resolve().parent / "i18n.json"
I18N = json.loads(I18N_JSON.read_text(encoding="utf-8")) if I18N_JSON.is_file() else {"site": {}, "pages": {}}

# De taal van een pagina is de taal van haar adres: / is Nederlands, /en/ Engels.
# Dit script staat vroeg in elke pagina. Het zet data-lang op <html>, zodat CSS meteen
# de goede tekst toont (.t-nl / .t-en), en bewaart die taal als keuze (nunki:lang),
# ook als de bezoeker eerder de andere koos: het adres is wat je ziet, en wie
# verder klikt blijft in die taal. ?lang= gaat voor (screenshots, testen); zonder
# vaste taal (P) beslist de bewaarde keuze. NUNKI_SETLANG(taal) gaat naar het adres in
# die taal, op dezelfde plek: de scrollfractie gaat mee via sessionStorage (nunki:ry),
# en NUNKI_RELOADED laat een wand met een poort die overslaan. Ook vanaf file://.
def lang_js(page_lang: str | None = None, alt: dict | None = None) -> str:
    return (
        "(function(){var D=document.documentElement,P=" + json.dumps(page_lang) + ",A=" + json.dumps(alt)
        + ",K='nunki:lang',q=null,l=null;"
        "try{q=new URLSearchParams(location.search).get('lang')}catch(e){}if(q!=='nl'&&q!=='en')q=null;"
        "try{l=localStorage.getItem(K)}catch(e){}"
        "l=q||P||(l==='en'?'en':'nl');"
        "if(q||P)try{localStorage.setItem(K,l)}catch(e){}"
        "window.NUNKI_LANG=l;D.setAttribute('data-lang',l);"
        "function href(v){var u=new URL(location.href),c=P&&A&&A[P],p=u.pathname.replace(/index\\.html$/,'');"
        "u.searchParams.delete('lang');"
        "if(!c||!A[v]||(u.protocol==='file:'&&p.slice(-c.length)!==c)){u.searchParams.set('lang',v);return u.href}"
        "u.pathname=u.protocol==='file:'?p.slice(0,p.length-c.length)+A[v]+'index.html':A[v];return u.href}"
        "window.NUNKI_HREF=href;"
        "window.NUNKI_SETLANG=function(v){v=v==='en'?'en':'nl';if(v===l)return;var u=href(v);"
        "try{localStorage.setItem(K,v)}catch(e){}"
        "try{sessionStorage.setItem('nunki:ry',JSON.stringify({p:new URL(u).pathname,f:scrollY/Math.max(1,D.scrollHeight)}))}catch(e){}"
        "location.href=u};"
        "var r=null;try{r=JSON.parse(sessionStorage.getItem('nunki:ry'));sessionStorage.removeItem('nunki:ry')}catch(e){}"
        "if(r&&r.p===location.pathname){window.NUNKI_RELOADED=true;if(r.f>0){"
        "var mv=0,go=function(){if(!mv)scrollTo(0,r.f*D.scrollHeight)},st=function(){mv=1};"
        "addEventListener('load',function(){go();[120,400,900,1600].forEach(function(t){setTimeout(go,t)});"
        "setTimeout(function(){addEventListener('wheel',st,{passive:true,once:true});"
        "addEventListener('touchstart',st,{passive:true,once:true});addEventListener('keydown',st,{once:true})},0)})}}"
        "})();"
    )


def alt_paths(path: str) -> dict:
    return {l: lang_path(path, l) for l in LANGS}
LANG_CSS = 'html:not([data-lang="en"]) .t-en{display:none!important}html[data-lang="en"] .t-nl{display:none!important}'


def site_t(key: str, lang: str) -> str:
    return I18N.get("site", {}).get(lang, {}).get(key, "")


def both(page: dict) -> dict:
    """Titel en ondertitel van een wand in beide talen."""
    out = {}
    for lang in ("nl", "en"):
        tr = I18N.get("pages", {}).get(page["slug"], {}).get(lang, {})
        out[lang] = {
            "title": tr.get("title") or page["title"],
            "subtitle": tr.get("subtitle") or page.get("subtitle") or "",
        }
    return out


def bi(nl: str, en: str) -> str:
    """Tekst in twee talen voor HTML: twee spans als ze verschillen."""
    if nl == en:
        return esc(nl)
    return f'<span class="t-nl">{esc(nl)}</span><span class="t-en" lang="en">{esc(en)}</span>'

def load_site() -> dict:
    data = json.loads(SITE_JSON.read_text(encoding="utf-8"))
    base = (data.get("baseUrl") or "").rstrip("/")
    env = __import__("os").environ.get("NUNKI_BASE_URL", "").rstrip("/")
    if env:
        base = env
    data["baseUrl"] = base
    return data


def slug_dirs() -> list[Path]:
    out = []
    los = zenders.losse_films()  # hun pagina is de filmspeler, die maakt zenders.py
    for p in sorted(HTTPDOCS.iterdir()):
        if not p.is_dir() or p.name in SKIP_DIRS or p.name in los:
            continue
        if (p / "index.html").is_file():
            out.append(p)
    return out


def parse_theme(html: str) -> str:
    m = re.search(r"background:(#[0-9a-fA-F]{3,8})", html)
    return m.group(1) if m else "#181410"


def parse_comment_subtitle(html: str) -> str | None:
    m = re.search(
        r"//\s*-+\s*\n//\s*[^\n]+—\s*([^\n]+)",
        html,
        re.MULTILINE,
    )
    if not m:
        return None
    line = m.group(1).strip()
    if line.endswith("."):
        line = line[:-1]
    return line.strip()


def parse_page(slug: str, html: str) -> dict:
    tm = re.search(r"<title>([^<]+)</title>", html, re.IGNORECASE)
    raw = (tm.group(1).strip() if tm else slug)
    title, subtitle = raw, None
    if " · " in raw:
        title, subtitle = raw.split(" · ", 1)
        title, subtitle = title.strip(), subtitle.strip()
    if not subtitle:
        subtitle = parse_comment_subtitle(html) or ""
    theme = parse_theme(html)
    path = f"/{slug}/"
    og_image = f"/images/og/{slug}.jpg"
    # the language the wall itself is written in: data-wand-lang once build.py has
    # given <html> the language of its address, before that its own lang
    lm = re.search(r"<html[^>]*\bdata-wand-lang=[\"']([a-zA-Z-]+)", html) or re.search(
        r"<html[^>]*\slang=[\"']([a-zA-Z-]+)", html
    )
    return {
        "slug": slug,
        "wallLang": (lm.group(1).lower() if lm else "nl"),
        "path": path,
        "title": title,
        "subtitle": subtitle,
        "theme": theme,
        "ogImage": og_image,
    }


def hex_to_rgb(h: str) -> tuple[int, int, int]:
    h = h.lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    return int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)


def load_font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        "/System/Library/Fonts/Supplemental/Avenir Next.ttc",
        "/System/Library/Fonts/Helvetica.ttc",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ]
    for path in candidates:
        if Path(path).is_file():
            try:
                index = 1 if bold and path.endswith(".ttc") else 0
                return ImageFont.truetype(path, size, index=index)
            except OSError:
                continue
    return ImageFont.load_default()


def load_script_font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        "/System/Library/Fonts/Supplemental/Bradley Hand Bold.ttf",
        "/System/Library/Fonts/Supplemental/ChalkboardSE.ttc",
        "/System/Library/Fonts/Supplemental/Chalkboard.ttc",
    ]
    for path in candidates:
        if Path(path).is_file():
            try:
                return ImageFont.truetype(path, size)
            except OSError:
                continue
    return load_font(size)


INK = (42, 37, 31)
CLAY = (172, 80, 54)

LOGO_ORANGE = (255, 98, 0)

LOGO_SVG = (
    '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">'
    '<path fill="#ff6200" fill-rule="evenodd" d="M40.229 7.935A28 28 0 1 0 56.065 23.771A11.5 11.5 0 0 1 40.229 7.935ZM16.75 21.75H25.25V26.5C27.2 23.6 30 21.75 33.2 21.75C39.3 21.75 43.25 26.3 43.25 33.5V48H34.75V34.5C34.75 31.6 33.2 30.25 30.6 30.25C27.6 30.25 25.25 32.3 25.25 36V48H16.75ZM50 5.5C50.7 10.6 53.4 13.3 58.5 14C53.4 14.7 50.7 17.4 50 22.5C49.3 17.4 46.6 14.7 41.5 14C46.6 13.3 49.3 10.6 50 5.5Z"/></svg>'
)


def _bezier_points(p0: tuple[float, float], p1: tuple[float, float], p2: tuple[float, float], p3: tuple[float, float], steps: int = 36) -> list[tuple[float, float]]:
    out: list[tuple[float, float]] = []
    for i in range(steps + 1):
        t = i / steps
        u = 1.0 - t
        x = u**3 * p0[0] + 3 * u**2 * t * p1[0] + 3 * u * t**2 * p2[0] + t**3 * p3[0]
        y = u**3 * p0[1] + 3 * u**2 * t * p1[1] + 3 * u * t**2 * p2[1] + t**3 * p3[1]
        out.append((x, y))
    return out


def nunki_logo_rgba(size: int) -> Image.Image:
    """Nunki-logo (cirkel, uitgespaarde n, ster op de rand) gerasterd uit dezelfde vorm als LOGO_SVG."""
    k = 4  # groter tekenen en verkleinen geeft gladde randen
    big = size * k
    img = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    s = big / 64.0
    clear = (0, 0, 0, 0)

    def poly(points: list[tuple[float, float]], fill: tuple[int, ...]) -> None:
        draw.polygon([(x * s, y * s) for x, y in points], fill=fill)

    draw.ellipse([2 * s, 6 * s, 58 * s, 62 * s], fill=LOGO_ORANGE)
    draw.ellipse([38.5 * s, 2.5 * s, 61.5 * s, 25.5 * s], fill=clear)

    # de n: stok, inkeping, boog en rechterpoot
    n: list[tuple[float, float]] = [(16.75, 48.0), (16.75, 21.75), (25.25, 21.75), (25.25, 26.5)]
    n.extend(_bezier_points((25.25, 26.5), (27.2, 23.6), (30.0, 21.75), (33.2, 21.75))[1:])
    n.extend(_bezier_points((33.2, 21.75), (39.3, 21.75), (43.25, 26.3), (43.25, 33.5))[1:])
    n.extend([(43.25, 48.0), (34.75, 48.0), (34.75, 34.5)])
    n.extend(_bezier_points((34.75, 34.5), (34.75, 31.6), (33.2, 30.25), (30.6, 30.25))[1:])
    n.extend(_bezier_points((30.6, 30.25), (27.6, 30.25), (25.25, 32.3), (25.25, 36.0))[1:])
    n.append((25.25, 48.0))
    poly(n, clear)

    # de ster: vier punten met holle zijden
    star: list[tuple[float, float]] = [(50.0, 5.5)]
    star.extend(_bezier_points((50.0, 5.5), (50.7, 10.6), (53.4, 13.3), (58.5, 14.0))[1:])
    star.extend(_bezier_points((58.5, 14.0), (53.4, 14.7), (50.7, 17.4), (50.0, 22.5))[1:])
    star.extend(_bezier_points((50.0, 22.5), (49.3, 17.4), (46.6, 14.7), (41.5, 14.0))[1:])
    star.extend(_bezier_points((41.5, 14.0), (46.6, 13.3), (49.3, 10.6), (50.0, 5.5))[1:])
    poly(star, LOGO_ORANGE + (255,))

    return img.resize((size, size), Image.LANCZOS)


def composite_wand_badge(img: Image.Image, title: str, *, x: int = 24, y: int = 18) -> Image.Image:
    """Pill-badge zoals nunki-mark: logo + wandtitel linksboven op de OG."""
    from PIL import ImageFilter

    base = img.convert("RGBA") if img.mode != "RGBA" else img
    label = title.strip().lower()
    icon = 32
    pad_l, pad_r, gap = 8, 16, 7
    font_size = 28
    script = load_script_font(font_size)
    probe = ImageDraw.Draw(base)
    tw = probe.textlength(label, font=script)
    badge_h = 52
    badge_w = int(pad_l + icon + gap + tw + pad_r)
    radius = badge_h // 2

    bleed = 28
    canvas_w, canvas_h = badge_w + bleed * 2, badge_h + bleed * 2
    bx, by = bleed, bleed

    mask = Image.new("L", (badge_w, badge_h), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, badge_w - 1, badge_h - 1], radius, fill=255)
    shadow = Image.new("RGBA", (canvas_w, canvas_h), (0, 0, 0, 0))
    shadow.paste(Image.new("RGBA", (badge_w, badge_h), (0, 0, 0, 72)), (bx, by + 6), mask)
    shadow = shadow.filter(ImageFilter.GaussianBlur(12))

    pill = Image.new("RGBA", (badge_w, badge_h), (0, 0, 0, 0))
    dr = ImageDraw.Draw(pill)
    dr.rounded_rectangle([0, 0, badge_w - 1, badge_h - 1], radius, fill=(246, 241, 228, 255))
    dr.rounded_rectangle([0, 0, badge_w - 1, badge_h - 1], radius, outline=(42, 37, 31, 14), width=1)
    logo = nunki_logo_rgba(icon * 2).resize((icon, icon), Image.Resampling.LANCZOS)
    pill.alpha_composite(logo, (pad_l, (badge_h - icon) // 2))
    tx = pad_l + icon + gap
    ty = (badge_h - font_size) // 2 - 2
    dr.text((tx, ty), label, font=script, fill=(*INK, 255))

    layer = Image.new("RGBA", (canvas_w, canvas_h), (0, 0, 0, 0))
    layer.alpha_composite(shadow)
    layer.paste(pill, (bx, by), mask)

    base.alpha_composite(layer, (x - bleed, y - bleed))
    return base


def wrap_text(text: str, font: ImageFont.ImageFont, max_width: int, draw: ImageDraw.ImageDraw) -> list[str]:
    words = text.split()
    if not words:
        return []
    lines: list[str] = []
    cur = words[0]
    for word in words[1:]:
        trial = f"{cur} {word}"
        if draw.textlength(trial, font=font) <= max_width:
            cur = trial
        else:
            lines.append(cur)
            cur = word
    lines.append(cur)
    return lines


def generate_og_fallback(page: dict, out_path: Path) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    bg = hex_to_rgb(page["theme"])
    img = Image.new("RGB", (W, H), bg)
    draw = ImageDraw.Draw(img)

    # soft vignette / band
    for y in range(H):
        t = y / H
        shade = 1.0 - 0.22 * t
        row = tuple(int(c * shade) for c in bg)
        draw.line([(0, y), (W, y)], fill=row)

    accent = tuple(min(255, c + 28) for c in bg)
    draw.rectangle([0, H - 8, W, H], fill=accent)

    slug = page["slug"]
    extra = HTTPDOCS / "images" / "claude-self-portrait-website.webp"
    if slug == "zelfportret" and extra.is_file():
        try:
            art = Image.open(extra).convert("RGB")
            art.thumbnail((520, H), Image.Resampling.LANCZOS)
            img.paste(art, (W - art.width - 48, (H - art.height) // 2))
        except OSError:
            pass

    title_font = load_font(72, bold=True)
    sub_font = load_font(32)

    margin_x, margin_y = 64, 72
    max_text_w = 640 if slug == "zelfportret" else W - margin_x * 2

    title = page["title"]
    subtitle = page.get("subtitle") or ""

    draw.text((margin_x, margin_y), title, font=title_font, fill=CREAM)

    y = margin_y + 88
    for line in wrap_text(subtitle, sub_font, max_text_w, draw):
        draw.text((margin_x, y), line, font=sub_font, fill=MUTED)
        y += 40

    img = composite_wand_badge(img.convert("RGBA"), page["title"])
    img.convert("RGB").save(out_path, "JPEG", quality=88, optimize=True, progressive=True)



# ---------------------------------------------------------------------------
# Screenshots van de wanden (headless Chrome) → social cards
# ---------------------------------------------------------------------------

def find_chrome() -> str | None:
    candidates = [
        os.environ.get("NUNKI_CHROME"),
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/Applications/Chromium.app/Contents/MacOS/Chromium",
        shutil.which("google-chrome"),
        shutil.which("chromium"),
        shutil.which("chromium-browser"),
        shutil.which("chrome"),
    ]
    for c in candidates:
        if c and Path(c).is_file():
            return c
    return None


def clean_for_shot(html: str) -> str:
    """HTML zonder social-meta en zonder externe badges (Julius), voor reproduceerbare shots."""
    html = re.sub(
        re.escape(SOCIAL_START) + r".*?" + re.escape(SOCIAL_END), "", html, flags=re.DOTALL
    )
    html = re.sub(
        re.escape(NAV_START) + r".*?" + re.escape(NAV_END), "", html, flags=re.DOTALL
    )
    html = re.sub(
        re.escape(MARK_START) + r".*?" + re.escape(MARK_END), "", html, flags=re.DOTALL
    )
    html = re.sub(
        re.escape(SEO_START) + r".*?" + re.escape(SEO_END), "", html, flags=re.DOTALL
    )
    html = re.sub(
        re.escape(TOUCH_START) + r".*?" + re.escape(TOUCH_END), "", html, flags=re.DOTALL
    )
    html = re.sub(
        re.escape(LEES_START) + r".*?" + re.escape(LEES_END), "", html, flags=re.DOTALL
    )
    # the language still has to be known (?lang= in the shot's address), so that script stays,
    # and the taal block too: it draws a wall's words in the other language
    html = re.sub(r"(<body[^>]*>)", lambda m: m.group(1) + f"<script>{lang_js()}</script>", html, count=1, flags=re.IGNORECASE)
    return strip_julius(html)


def load_shot_positions() -> dict[str, int]:
    if not SHOTS_JSON.is_file():
        return {}
    data = json.loads(SHOTS_JSON.read_text(encoding="utf-8"))
    return {k: int(v) for k, v in data.items() if not k.startswith("_")}


def scroll_injection(html: str, y: int, w: int = W, h: int = H) -> str:
    """Zet de wand op positie y (zonder echt te scrollen) en activeer de tegels die in beeld komen."""
    m = re.search(r"const LW=(\d+)", html)
    lw = int(m.group(1)) if m else 1600
    k = w / lw
    inj = (
        "<style>html,body{overflow:hidden!important;height:100%!important}"
        f"#wall{{position:fixed!important;left:0;top:{-y * k:.2f}px}}</style>"
        "<script>if(typeof TILES!=='undefined')TILES.forEach(t=>{"
        f"if(t.y0>{y}-1300&&t.y0<{y}+{int(h / k) + 200})t.active=true}});</script>"
    )
    return html.replace("</body>", inj + "</body>", 1)


def capture_page(slug: str, html: str, y: int = 0, lang: str = "nl") -> Image.Image | None:
    """Screenshot (1200x630) van de wand op scrollpositie y, na het intekenen, in taal lang. Gecachet op inhoud."""
    clean = clean_for_shot(html)
    key = hashlib.sha1(f"{SHOT_VERSION}|{y}|{lang}|{clean}".encode("utf-8")).hexdigest()[:12]
    cached = CACHE_DIR / f"{slug}-{lang}-{key}.png"
    if cached.is_file():
        return Image.open(cached).convert("RGB")

    chrome = find_chrome()
    if not chrome:
        print(f"  ! geen Chrome gevonden, fallback-kaart voor {slug} (zet NUNKI_CHROME)")
        return None

    with tempfile.TemporaryDirectory() as td:
        src = Path(td) / "index.html"
        out = Path(td) / "shot.png"
        src.write_text(scroll_injection(clean, y) if y else clean, encoding="utf-8")
        try:
            subprocess.run(
                [
                    chrome,
                    "--headless=new",
                    "--disable-gpu",
                    "--hide-scrollbars",
                    "--force-device-scale-factor=1",
                    f"--window-size={W},{H}",
                    "--virtual-time-budget=20000",
                    f"--screenshot={out}",
                    src.as_uri() + "?fast&lang=" + lang,
                ],
                capture_output=True,
                timeout=120,
                check=False,
            )
        except (subprocess.TimeoutExpired, OSError) as e:
            print(f"  ! screenshot van {slug} mislukt: {e}")
            return None
        if not out.is_file():
            print(f"  ! screenshot van {slug} mislukt")
            return None
        img = Image.open(out).convert("RGB")
        CACHE_DIR.mkdir(parents=True, exist_ok=True)
        for old in CACHE_DIR.glob(f"{slug}-*.png"):
            if re.fullmatch(re.escape(slug) + r"-(" + re.escape(lang) + r"-)?[0-9a-f]{12}\.png", old.name):
                old.unlink()
        img.save(cached, "PNG")
        return img


def cover(img: Image.Image, w: int, h: int) -> Image.Image:
    scale = max(w / img.width, h / img.height)
    resized = img.resize((max(w, round(img.width * scale)), max(h, round(img.height * scale))), Image.Resampling.LANCZOS)
    left = (resized.width - w) // 2
    top = (resized.height - h) // 2
    return resized.crop((left, top, left + w, top + h))


def generate_og(page: dict, site: dict, shot: Image.Image | None, out_path: Path) -> None:
    """Social card: screenshot van de wand, met nunki-mark badge als titel."""
    if shot is None:
        generate_og_fallback(page, out_path)
        return
    out_path.parent.mkdir(parents=True, exist_ok=True)
    img = composite_wand_badge(cover(shot, W, H), page["title"])
    img.convert("RGB").save(out_path, "JPEG", quality=88, optimize=True, progressive=True)


# ---------------------------------------------------------------------------
# Onder elke wand: de zoeker, uit /nav.js en /nav.css (scripts/zenders.py)
# ---------------------------------------------------------------------------

def nav_block() -> str:
    return f'{NAV_START}<script src="/nav.js" defer></script>{NAV_END}'


MARK_CSS = LANG_CSS + """
.nunki-mark{position:fixed;z-index:60;top:clamp(10px,1.7vh,18px);left:clamp(10px,1.5vw,22px);display:flex;align-items:center;
  height:34px;padding:0 14px 0 6px;box-sizing:border-box;border-radius:17px;color:#2a251f;text-decoration:none;
  background:rgba(246,241,228,.93);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);
  box-shadow:0 1px 0 rgba(255,255,255,.6) inset,0 0 0 1px rgba(42,37,31,.07),0 8px 20px -12px rgba(0,0,0,.55);
  -webkit-tap-highlight-color:transparent;-webkit-font-smoothing:antialiased;transition:padding .4s ease,background-color .3s ease,box-shadow .3s ease}
.nunki-mark svg{display:block;width:24px;height:24px;flex:none;transition:transform .45s cubic-bezier(.2,.8,.2,1)}
.nunki-mark .nm-name{display:block;overflow:hidden;max-width:12em;margin-left:7px;white-space:nowrap;
  font:400 1.06rem/1.25 "Bradley Hand","Segoe Print","Chalkboard SE","Noteworthy","Avenir Next","Helvetica Neue",Helvetica,sans-serif;
  text-transform:lowercase;transform:translateY(1px);transition:max-width .45s ease,margin .45s ease,opacity .3s ease}
.nunki-mark.nm-min{padding:0 5px}
.nunki-mark.nm-min .nm-name{max-width:0;margin-left:0;opacity:0}
.nunki-mark:hover,.nunki-mark:focus-visible{padding:0 14px 0 6px;background:rgba(251,248,239,.97);outline:none}
.nunki-mark:hover .nm-name,.nunki-mark:focus-visible .nm-name{max-width:12em;margin-left:7px;opacity:1}
.nunki-mark:hover svg,.nunki-mark:focus-visible svg{transform:rotate(-8deg)}
.nunki-mark:focus-visible{box-shadow:0 0 0 2px #ac5036,0 8px 20px -12px rgba(0,0,0,.55)}
@media (max-width:600px){.nunki-mark,.nunki-mark:hover{padding:0 5px}.nunki-mark .nm-name{display:none}}
@media (prefers-reduced-motion:reduce){.nunki-mark,.nunki-mark svg,.nunki-mark .nm-name{transition:none}}
@media print{.nunki-mark{display:none}}
"""

MARK_JS = (
    "(function(){var m=document.querySelector('.nunki-mark');if(!m)return;var y=scrollY;"
    "addEventListener('scroll',function(){var s=scrollY;"
    "if(s>140&&s>y+3)m.classList.add('nm-min');else if(s<y-3||s<=140)m.classList.remove('nm-min');y=s},{passive:true})})();"
)


# Rechtsboven, op dezelfde hoogte en in dezelfde stijl als het label linksboven:
# de taalwissel, en daarnaast de eigen knoppen van een wand (geluid, film, bewaard).
# Een wand zet data-nunki-bar op zo'n knop, of roept NUNKI_BAR(el) aan; de knop
# schuift dan links naast de taalwissel in de rij.
BAR_CSS = """
.nunki-bar{position:fixed;z-index:61;top:clamp(10px,1.7vh,18px);right:clamp(10px,1.5vw,22px);display:flex;align-items:center;gap:8px;pointer-events:none}
.nunki-bar>*{pointer-events:auto;position:relative!important;inset:auto!important;margin:0!important;flex:none}
.nunki-lng{display:flex;align-items:center;height:34px;padding:0 13px;box-sizing:border-box;border:0;border-radius:17px;cursor:pointer;color:#2a251f;
  background:rgba(246,241,228,.93);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);
  box-shadow:0 1px 0 rgba(255,255,255,.6) inset,0 0 0 1px rgba(42,37,31,.07),0 8px 20px -12px rgba(0,0,0,.55);
  font:400 1.06rem/1 "Bradley Hand","Segoe Print","Chalkboard SE","Noteworthy","Avenir Next","Helvetica Neue",Helvetica,sans-serif;
  text-decoration:none;-webkit-tap-highlight-color:transparent;-webkit-font-smoothing:antialiased;transition:background-color .3s ease}
.nunki-lng span{display:block;transform:translateY(1px);opacity:.34;transition:opacity .3s ease}
.nunki-lng i{display:block;width:3px;height:3px;margin:2px 7px 0;border-radius:2px;background:currentColor;opacity:.3}
html:not([data-lang="en"]) .nunki-lng .l-nl,html[data-lang="en"] .nunki-lng .l-en{opacity:1}
.nunki-lng:hover{background:rgba(251,248,239,.97)}
.nunki-lng:hover span{opacity:.72}
html:not([data-lang="en"]) .nunki-lng:hover .l-nl,html[data-lang="en"] .nunki-lng:hover .l-en{opacity:1}
.nunki-lng:focus-visible{outline:none;box-shadow:0 0 0 2px #ac5036,0 8px 20px -12px rgba(0,0,0,.55)}
.nunki-bar .nunki-pill{display:flex!important;align-items:center;justify-content:center;gap:6px;height:34px!important;min-width:34px;padding:0 13px!important;box-sizing:border-box;
  border:0!important;border-radius:17px!important;cursor:pointer;color:#2a251f!important;background:rgba(246,241,228,.93)!important;
  -webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);
  box-shadow:0 1px 0 rgba(255,255,255,.6) inset,0 0 0 1px rgba(42,37,31,.07),0 8px 20px -12px rgba(0,0,0,.55)!important;
  font:400 1.06rem/1 "Bradley Hand","Segoe Print","Chalkboard SE","Noteworthy","Avenir Next","Helvetica Neue",Helvetica,sans-serif!important;
  letter-spacing:0!important;text-transform:lowercase!important;text-decoration:none!important;white-space:nowrap;
  -webkit-tap-highlight-color:transparent;-webkit-font-smoothing:antialiased;transition:background-color .3s ease,color .3s ease,opacity .4s ease}
.nunki-bar .nunki-pill:hover{background:rgba(251,248,239,.97)!important}
.nunki-bar [hidden]{display:none!important}
.nunki-bar .nunki-pill[aria-pressed="false"],.nunki-bar .nunki-pill.off{color:rgba(42,37,31,.52)!important}
.nunki-bar .nunki-pill:focus-visible{outline:none!important;box-shadow:0 0 0 2px #ac5036,0 8px 20px -12px rgba(0,0,0,.55)!important}
@media (max-width:600px){.nunki-bar{gap:6px}.nunki-lng{padding:0 11px}.nunki-lng i{margin:2px 5px 0}.nunki-bar .nunki-pill{padding:0 11px!important;font-size:1rem!important}}
@media (prefers-reduced-motion:reduce){.nunki-lng,.nunki-lng span{transition:none}}
@media print{.nunki-bar{display:none}}
"""

def bar_html(lang: str, alt: dict) -> str:
    """De taalwissel: een link naar dit adres in de andere taal."""
    o = other_lang(lang)
    return (
        f'<div class="nunki-bar"><a class="nunki-lng" href="{esc(alt[o])}" hreflang="{o}">'
        '<span class="l-nl" lang="nl">nl</span><i aria-hidden="true"></i><span class="l-en" lang="en">en</span></a></div>'
    )


# De wissel is een gewone link (ook voor zoekmachines, en cmd-klik opent een tab);
# een klik gaat via NUNKI_SETLANG, zodat je op dezelfde plek uitkomt.
BAR_JS = (
    "(function(){var b=document.querySelector('.nunki-bar');if(!b)return;var k=b.querySelector('.nunki-lng'),"
    "en=window.NUNKI_LANG==='en',o=en?'nl':'en';"
    "k.setAttribute('aria-label',en?'language: english. switch to dutch':'taal: nederlands. wissel naar engels');"
    "k.title=en?'nederlands':'english';"
    "try{k.href=window.NUNKI_HREF(o)}catch(e){}"
    "k.addEventListener('click',function(e){e.stopPropagation();if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button)return;"
    "e.preventDefault();window.NUNKI_SETLANG(o)});"
    "['pointerdown','mousedown','touchstart'].forEach(function(t){b.addEventListener(t,function(e){e.stopPropagation()},{passive:true})});"
    "window.NUNKI_BAR=function(el){if(el&&el.parentNode!==b)b.insertBefore(el,k)};"
    "function dock(){[].forEach.call(document.querySelectorAll('[data-nunki-bar]'),window.NUNKI_BAR)}"
    "if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',dock);else dock()})();"
)


def mark_block(page: dict, lang: str) -> str:
    """Het vaste label linksboven: het logo en de naam van de wand, en een weg naar huis; rechtsboven de taalwissel."""
    b = both(page)
    name = esc(b[lang]["title"])
    alt = alt_paths(page["path"])
    home = lang_path("/", lang)
    aria = f"{name}, on nunkichannels. to all walls" if lang == "en" else f"{name}, op nunkichannels. naar alle wanden"
    return (
        f"{MARK_START}\n<script>{lang_js(lang, alt)}</script>\n<style>{MARK_CSS}</style>\n"
        f'<a class="nunki-mark" href="{home}" title="{esc(site_t("home", lang))}" aria-label="{aria}">'
        f'{LOGO_SVG}<span class="nm-name">{bi(b["nl"]["title"], b["en"]["title"])}</span></a>\n'
        f"<style>{BAR_CSS}</style>{bar_html(lang, alt)}\n"
        f"<script>{MARK_JS}{BAR_JS}</script>\n{MARK_END}"
    )


def inject_mark(html: str, block: str) -> str:
    html = re.sub(r"\s*" + re.escape(MARK_START) + r".*?" + re.escape(MARK_END), "", html, flags=re.DOTALL)
    m = re.search(r"<body[^>]*>", html, re.IGNORECASE)
    if not m:
        return html
    return html[: m.end()] + "\n" + block + html[m.end():]


# Hoe een wand op een touch-scherm meedoet (zie scripts/touch.js).
# hand: 'move' = vinger stilhouden en bewegen is de muis, 'press' = ook ingedrukt
# (tekenen), 'off' = de wand regelt touch zelf. motion: kantelen/schudden gebruikt.
# shake: 'tap' = schudden is een tik midden in beeld, 'own' = de wand doet het zelf.
TOUCH_CFG = {
    "getij": {"hand": "move", "motion": True, "shake": "own"},
    "ringen": {"hand": "move", "motion": True, "shake": "own"},
    "velden": {"hand": "press", "motion": True, "shake": "tap"},
    "patronen": {"hand": "move", "motion": True, "shake": "tap"},
    "adem": {"hand": "move", "motion": True, "shake": "own"},
    "hart": {"hand": "move", "motion": True, "shake": "tap"},
    "vuur": {"hand": "move", "motion": True, "shake": "own"},
    "cel": {"hand": "off"},
    "scherf": {"hand": "press", "motion": True, "shake": "tap"},
    "zelfportret-fable-5": {"hand": "move"},
    "zelfportret-haiku-5-5": {"hand": "off"},
    "zelfportret-opus-5-6": {"hand": "press", "motion": True},
    "zelfportret-opus-5-6-luisteraar": {"hand": "move"},
    "zelfportret-opus-5-6-neiging": {"hand": "off", "sound": False},
    "zelfportret-sonnet-5-6": {"hand": "off", "sound": False},
    "lieve-nunki": {"hand": "off", "sound": False},
}
TOUCH_DEFAULT = {"hand": "off"}


def touch_block(page: dict) -> str:
    """Geluid, de vinger als hand, kantelen en trillen op telefoon en iPad."""
    cfg = TOUCH_CFG.get(page["slug"], TOUCH_DEFAULT)
    js = TOUCH_JS.read_text(encoding="utf-8")
    return (
        f"{TOUCH_START}\n<script>window.NUNKI_CFG={json.dumps(cfg)};</script>\n"
        f"<script>{js}</script>\n{TOUCH_END}"
    )


def inject_touch(html: str, block: str) -> str:
    html = re.sub(r"\s*" + re.escape(TOUCH_START) + r".*?" + re.escape(TOUCH_END), "", html, flags=re.DOTALL)
    i = html.find(MARK_END)
    if i != -1:
        i += len(MARK_END)
    else:
        m = re.search(r"<body[^>]*>", html, re.IGNORECASE)
        if not m:
            return html
        i = m.end()
    return html[:i] + "\n" + block + html[i:]


def taal_block(page: dict) -> str:
    """De getekende tekst van een wand in de andere taal, uit scripts/taal/<slug>.json."""
    src = TAAL_DIR / f"{page['slug']}.json"
    if not src.is_file():
        return ""
    data = json.loads(src.read_text(encoding="utf-8"))
    data = {k: v for k, v in data.items() if not k.startswith("_")}
    js = TAAL_JS.read_text(encoding="utf-8")
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    return f"{TAAL_START}\n<script>window.NUNKI_TAAL={payload};</script>\n<script>{js}</script>\n{TAAL_END}"


def inject_taal(html: str, block: str) -> str:
    """Direct na het label, vóór de eigen scripts van de wand."""
    html = re.sub(r"\s*" + re.escape(TAAL_START) + r".*?" + re.escape(TAAL_END), "", html, flags=re.DOTALL)
    if not block:
        return html
    i = html.find(MARK_END)
    if i == -1:
        return html
    i += len(MARK_END)
    return html[:i] + "\n" + block + html[i:]


def lees_block(page: dict) -> str:
    """De leeslaag: de zinnen per vel in NL en EN, uit scripts/lees/<slug>.json."""
    src = LEES_DIR / f"{page['slug']}.json"
    if not src.is_file():
        return ""
    data = json.loads(src.read_text(encoding="utf-8"))
    js = LEES_JS.read_text(encoding="utf-8")
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    return f"{LEES_START}\n<script>window.NUNKI_LEES={payload};</script>\n<script>{js}</script>\n{LEES_END}"


def inject_lees(html: str, block: str) -> str:
    html = re.sub(r"\s*" + re.escape(LEES_START) + r".*?" + re.escape(LEES_END), "", html, flags=re.DOTALL)
    if not block:
        return html
    i = html.find(NAV_START)
    if i == -1:
        i = html.lower().rfind("</body>")
    if i == -1:
        return html + "\n" + block
    return html[:i] + block + "\n" + html[i:]


def inject_nav(html: str, block: str) -> str:
    html = re.sub(
        r"\s*" + re.escape(NAV_START) + r".*?" + re.escape(NAV_END), "", html, flags=re.DOTALL
    )
    if not block:
        return html
    i = html.lower().rfind("</body>")
    if i == -1:
        return html + "\n" + block
    return html[:i] + block + "\n" + html[i:]


def abs_url(site: dict, path: str) -> str:
    base = site.get("baseUrl") or ""
    if not base:
        return path
    if not path.startswith("/"):
        path = "/" + path
    return base + path


def text_for(table: dict, key: str, lang: str, own: str = "nl") -> str:
    """Een tekst uit descriptions.json of seo.json in een taal ({"nl": .., "en": ..}, of één tekst in de taal van de wand)."""
    v = table.get(key, "")
    if isinstance(v, dict):
        return v.get(lang, "")
    return v if lang == own else ""


LOCALES = {"nl": "nl_NL", "en": "en_US"}


def social_block(page: dict, site: dict, lang: str, *, is_home: bool = False) -> str:
    """De kop van een wand of van de homepage in een taal."""
    descs = json.loads(DESC_JSON.read_text(encoding="utf-8")) if DESC_JSON.is_file() else {}
    if is_home:
        sub = site_t("tagline", lang) or site["name"]
        return social_lines(site, lang, site["name"], sub, text_for(descs, "_home", lang) or sub, alt_paths("/"), page["og"][lang], "WebSite")
    b = both(page)[lang]
    desc = text_for(descs, page["slug"], lang, page["wallLang"]) or b["subtitle"] or site["name"]
    return social_lines(site, lang, b["title"], b["subtitle"] or site["name"], desc, alt_paths(page["path"]), page["l"][lang]["ogImage"], "CreativeWork")


def social_lines(site: dict, lang: str, title: str, sub: str, desc: str, alt: dict, og: str, kind: str, extra: dict | None = None) -> str:
    """De kop van een pagina in een taal: description, canonical naar zichzelf, hreflang naar beide talen, OG/Twitter en JSON-LD."""
    img = abs_url(site, og)
    alt_text = f"{title} — {sub}"
    url = abs_url(site, alt[lang])
    links = "\n".join(
        f'<link rel="alternate" hreflang="{l}" href="{esc(abs_url(site, alt[l]))}">' for l in LANGS
    ) + f'\n<link rel="alternate" hreflang="x-default" href="{esc(abs_url(site, alt[BASE_LANG]))}">'
    locale = LOCALES.get(lang, lang)
    locale_alt = "\n".join(
        f'<meta property="og:locale:alternate" content="{LOCALES.get(l, l)}">' for l in LANGS if l != lang
    )
    ld = {"@context": "https://schema.org", "@type": kind, "name": title}
    if kind == "WebSite":
        ld |= {"url": url, "description": desc, "inLanguage": lang}
    else:
        ld |= {
            "headline": f"{title} · {sub}" if sub else title,
            "description": desc,
            "url": url,
            "image": img,
            "inLanguage": lang,
            "isPartOf": {"@type": "WebSite", "name": site["name"], "url": abs_url(site, lang_path("/", lang))},
        }
    ld |= extra or {}
    ld_json = json.dumps(ld, ensure_ascii=False).replace("</", "<\\/")
    lines = [
        SOCIAL_START,
        f'<meta name="description" content="{esc(desc)}">',
        f'<link rel="canonical" href="{esc(url)}">',
        links,
        '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
        '<link rel="icon" href="/favicon.ico" sizes="any">',
        '<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
        f'<meta property="og:site_name" content="{esc(site["name"])}">',
        f'<meta property="og:title" content="{esc(title)}">',
        f'<meta property="og:description" content="{esc(desc)}">',
        '<meta property="og:type" content="website">',
        f'<meta property="og:locale" content="{locale}">',
        locale_alt,
        f'<meta property="og:url" content="{esc(url)}">',
        f'<meta property="og:image" content="{esc(img)}">',
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        f'<meta property="og:image:alt" content="{esc(alt_text)}">',
        '<meta name="twitter:card" content="summary_large_image">',
        f'<meta name="twitter:title" content="{esc(title)}">',
        f'<meta name="twitter:description" content="{esc(desc)}">',
        f'<meta name="twitter:image" content="{esc(img)}">',
        f'<meta name="twitter:image:alt" content="{esc(alt_text)}">',
        f'<script type="application/ld+json">{ld_json}</script>',
        SOCIAL_END,
    ]
    return "\n".join(lines)


def set_title(html: str, text: str) -> str:
    """De <title> van de pagina, in de taal van het adres."""
    return re.sub(r"<title>[^<]*</title>", lambda _m: f"<title>{esc(text)}</title>", html, count=1, flags=re.IGNORECASE)


def set_html_lang(html: str, lang: str, wall_lang: str | None = None) -> str:
    """<html lang> in de taal van het adres; data-wand-lang onthoudt in welke taal de wand zelf geschreven is."""
    def fix(m: re.Match) -> str:
        tag = m.group(0)
        tag = re.sub(r'\s(lang|data-wand-lang)="[^"]*"', "", tag)
        extra = f' data-wand-lang="{wall_lang}"' if wall_lang else ""
        return tag[:5] + f' lang="{lang}"{extra}' + tag[5:]
    return re.sub(r"<html\b[^>]*>", fix, html, count=1, flags=re.IGNORECASE)


def esc(s: str) -> str:
    return (
        s.replace("&", "&amp;")
        .replace('"', "&quot;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )


def last_modified(path: Path) -> str:
    """Datum van de laatste commit die dit bestand raakte (fallback: mtime)."""
    try:
        out = subprocess.run(
            ["git", "log", "-1", "--format=%cs", "--", str(path)],
            cwd=ROOT, capture_output=True, text=True, check=True,
        ).stdout.strip()
        if out:
            return out
    except Exception:
        pass
    return datetime.date.fromtimestamp(path.stat().st_mtime).isoformat()


def write_sitemap(site: dict, pages: list[dict], extra: list[str]) -> None:
    """Elke pagina in beide talen, met de taalversies als xhtml:link-alternates."""
    entries = [("/", last_modified(HTTPDOCS / "index.html"), "1.0")]
    for p in pages:
        entries.append((p["path"], last_modified(HTTPDOCS / p["slug"] / "index.html"), "0.8"))
    # de homepage verandert mee met de nieuwste wand, en de gids ook
    nieuwst = max(e[1] for e in entries)
    entries[0] = ("/", nieuwst, "1.0")
    entries[1:1] = [(path, nieuwst if path == "/gids/" else last_modified(HTTPDOCS / path.strip("/") / "index.html"), "0.6") for path in extra]
    urls = []
    for path, lm, pr in entries:
        alts = "".join(
            f'\n    <xhtml:link rel="alternate" hreflang="{l}" href="{esc(abs_url(site, lang_path(path, l)))}"/>'
            for l in LANGS
        ) + f'\n    <xhtml:link rel="alternate" hreflang="x-default" href="{esc(abs_url(site, path))}"/>'
        for lang in LANGS:
            urls.append(
                f"  <url>\n    <loc>{esc(abs_url(site, lang_path(path, lang)))}</loc>{alts}\n"
                f"    <lastmod>{lm}</lastmod>\n    <priority>{pr}</priority>\n  </url>"
            )
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
        + "\n".join(urls)
        + "\n</urlset>\n"
    )
    write_public(HTTPDOCS / "sitemap.xml", xml)
    write_public(
        HTTPDOCS / "robots.txt",
        f"User-agent: *\nAllow: /\n\nSitemap: {abs_url(site, '/sitemap.xml')}\n",
    )


SEO_CSS = (
    "position:absolute;width:1px;height:1px;margin:-1px;padding:0;"
    "overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0"
)


def seo_block(page: dict, html: str, text: str, lang: str) -> str:
    """Leesbare tekst voor zoekmachines en schermlezers (visueel verborgen), in de taal van het adres."""
    plain = re.sub(re.escape(SEO_START) + r".*?" + re.escape(SEO_END), "", html, flags=re.DOTALL)
    has_h1 = re.search(r"<h1[\s>]", plain, re.IGNORECASE) is not None
    head = "" if has_h1 else f"<h1>{esc(both(page)[lang]['title'])}</h1>"
    return (
        f'{SEO_START}\n<div style="{SEO_CSS}" lang="{lang}">{head}<p>{esc(text)}</p></div>\n{SEO_END}'
    )


def inject_seo(html: str, block: str) -> str:
    html = re.sub(
        r"\s*" + re.escape(SEO_START) + r".*?" + re.escape(SEO_END), "", html, flags=re.DOTALL
    )
    if not block:
        return html
    m = re.search(r"<body[^>]*>", html, re.IGNORECASE)
    if not m:
        return html
    return html[: m.end()] + "\n" + block + html[m.end() :]


def strip_julius(html: str) -> str:
    html = re.sub(
        r"\s*<iframe[^>]*data-julius-public-artifact-badge.*?</iframe>",
        "",
        html,
        flags=re.DOTALL,
    )
    html = re.sub(r"\s*<meta[^>]*data-julius-public-artifact-og[^>]*>", "", html)
    html = re.sub(
        r"\s*<script[^>]*data-julius-public-artifact-analytics[^>]*></script>",
        "",
        html,
    )
    return html


def inject_social(html: str, block: str) -> str:
    html = strip_julius(html)
    pattern = re.compile(
        re.escape(SOCIAL_START) + r".*?" + re.escape(SOCIAL_END),
        re.DOTALL,
    )
    if pattern.search(html):
        return pattern.sub(block, html)
    m = re.search(
        r'(<meta name="viewport"[^>]*>\s*)',
        html,
        re.IGNORECASE,
    )
    if m:
        return html[: m.end()] + "\n" + block + "\n" + html[m.end() :]
    m = re.search(r"(<head[^>]*>\s*)", html, re.IGNORECASE)
    if m:
        return html[: m.end()] + block + "\n" + html[m.end() :]
    return html


def render_wall(html: str, page: dict, site: dict, lang: str) -> str:
    """De wand in een taal: dezelfde bron, met kop, label, taalwissel en SEO-tekst in die taal."""
    b = both(page)[lang]
    html = set_html_lang(html, lang, page["wallLang"])
    html = set_title(html, f"{b['title']} · {b['subtitle']}" if b["subtitle"] else b["title"])
    html = inject_social(html, social_block(page, site, lang))
    seo_text = text_for(json.loads(SEO_JSON.read_text(encoding="utf-8")), page["slug"], lang, page["wallLang"])
    html = inject_seo(html, seo_block(page, html, seo_text, lang) if seo_text else "")
    html = inject_mark(html, mark_block(page, lang))
    html = inject_touch(html, touch_block(page))
    html = inject_taal(html, taal_block(page))
    html = inject_nav(html, nav_block())
    return inject_lees(html, lees_block(page))


def write_lang_file(rel: str, lang: str, html: str) -> None:
    path = lang_file(rel, lang)
    path.parent.mkdir(parents=True, exist_ok=True)
    write_public(path, html)


def same_image(a: Image.Image, b: Image.Image) -> bool:
    from PIL import ImageChops

    return a.size == b.size and ImageChops.difference(a, b).getbbox() is None


def save_jpeg(img: Image.Image, path: Path, quality: int) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, "JPEG", quality=quality, optimize=True, progressive=True)
    os.chmod(path, 0o644)


def og_rel(name: str, lang: str) -> str:
    return f"/images/og/{name}.jpg" if lang == BASE_LANG else f"/images/og/{lang}/{name}.jpg"


def thumb_rel(name: str, lang: str) -> str:
    return f"/images/thumbs/{name}.jpg" if lang == BASE_LANG else f"/images/thumbs/{lang}/{name}.jpg"


def disk(rel: str) -> Path:
    return HTTPDOCS / rel.lstrip("/")


def drop(rel: str) -> None:
    """Een beeld per taal dat niet meer nodig is (de taalversie ziet er hetzelfde uit)."""
    path = disk(rel)
    if path.is_file():
        path.unlink()


def wall_images(page: dict, site: dict, html: str, y: int) -> None:
    """Screenshot, OG-kaart en thumbnail per taal. Een taal krijgt alleen eigen
    beelden als hij er anders uitziet: zelfde shot en zelfde titel = de Nederlandse."""
    slug = page["slug"]
    shots: dict[str, Image.Image | None] = {}
    page["l"] = {}
    base = None
    for lang in LANGS:
        shot = capture_page(slug, html, y, lang)
        shots[lang] = shot
        b = both(page)[lang]
        view = {**page, "title": b["title"], "subtitle": b["subtitle"]}
        same_shot = base is not None and shot is not None and shots[BASE_LANG] is not None and same_image(shot, shots[BASE_LANG])
        og = og_rel(slug, lang)
        if same_shot and b["title"] == base["title"]:
            drop(og)
            og = base["ogImage"]
        else:
            generate_og(view, site, shot, disk(og))
            os.chmod(disk(og), 0o644)
        th = thumb_rel(slug, lang)
        if shot is None:
            drop(th)
            th = og
        elif same_shot:
            drop(th)
            th = base["thumb"]
        else:
            # schone thumbnail (zonder label) voor de kaarten op de homepage en onder de wanden
            save_jpeg(cover(shot, 800, 420), disk(th), 84)
        page["l"][lang] = {
            "path": lang_path(page["path"], lang),
            "title": b["title"],
            "subtitle": b["subtitle"],
            "ogImage": og,
            "thumb": th,
            "v": hashlib.sha1(disk(th).read_bytes()).hexdigest()[:8],
        }
        if lang == BASE_LANG:
            base = page["l"][lang]
    page["ogImage"] = base["ogImage"]
    page["thumb"] = base["thumb"]


def main() -> None:
    site = load_site()
    pages: list[dict] = []
    positions = load_shot_positions()
    sources: list[tuple[str, dict]] = []
    for d in slug_dirs():
        slug = d.name
        html = (d / "index.html").read_text(encoding="utf-8")
        page = parse_page(slug, html)
        wall_images(page, site, html, positions.get(slug, 0))
        pages.append(page)
        sources.append((html, page))

    # één bron per wand: Nederlands op /<slug>/ (het bronbestand), Engels op /en/<slug>/
    for html, page in sources:
        for lang in LANGS:
            write_lang_file(f"{page['slug']}/index.html", lang, render_wall(html, page, site, lang))

    public_pages = [
        {**{k: v for k, v in p.items() if k != "l"}, "languages": {l: {k: v for k, v in p["l"][l].items() if k != "v"} for l in LANGS}}
        for p in pages
    ]
    payload = {"site": {"name": site["name"], "baseUrl": site["baseUrl"]}, "pages": public_pages}
    write_public(
        PAGES_JSON,
        json.dumps(payload, indent=2, ensure_ascii=False) + "\n",
    )

    # alles buiten de wanden: homepage, gids, filmspelers, nav.js en nav.css
    zenders.maak_beelden(sys.modules[__name__], sources, positions)
    zenders.maak_lussen(sys.modules[__name__], sources, positions)
    extra = zenders.schrijf(sys.modules[__name__], pages, site)
    write_sitemap(site, pages, extra)
    print(f"Built {len(pages)} pages in {len(LANGS)} languages → {PAGES_JSON.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
