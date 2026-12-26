"""De zenders: alles van de site buiten de wanden zelf.

Elke wand, elk portret en elke film is een zender, met een vast nummer: de plaats in
scripts/zenders.json. Hieruit komen de homepage (de zoeker), dezelfde zoeker onder elke
wand (nav.js, nav.css), de zoeker per zender (/zender/<slug>/), de gids (/gids/), de filmspelers (/<slug>/film/) en de beelden
(images/zenders). De vorm staat in scripts/site/, de teksten in scripts/i18n.json.
build.py roept maak_beelden() en schrijf() aan en geeft zichzelf mee als b.
"""
from __future__ import annotations

import hashlib
import json
import math
import os
import re
import shutil
import subprocess
import tempfile
from array import array
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

HIER = Path(__file__).resolve().parent
REGISTER = HIER / "zenders.json"
VORM = HIER / "site"
LUSSEN = HIER / "lussen.mjs"
KAARTEN = HIER / "kaarten.mjs"
SLEUTELS = HIER / "zenders-beelden.json"  # waaruit elk beeld gemaakt is; klopt het nog, dan blijft het staan

BEELD_VERSIE = "1"  # ophogen om alle beelden opnieuw te maken
LUS_VERSIE = "4"  # ophogen om alle lussen opnieuw op te nemen
KLANK_VERSIE = "1"  # en dit voor het geluid erbij
FLITS = 1.6  # seconden per zender in flitsen.mp3; ook in zender.js
VENSTER = (1600, 1000)
SCHAAL = 1.5
MATEN = {"g": 2400, "m": 1400, "k": 720}  # breedtes: groot, midden, klein
KAART = (1600, 840)  # het venster van een OG-kaart: de zoeker, verkleind naar 1200 bij 630
STROOK_N, STROOK_W, STROOK_H = 30, 256, 144


def lees() -> dict:
    return json.loads(REGISTER.read_text(encoding="utf-8"))


def kort(data: bytes | str) -> str:
    return hashlib.sha1(data.encode("utf-8") if isinstance(data, str) else data).hexdigest()[:10]


def letter_versie(b) -> str:
    return kort((b.HTTPDOCS / "fonts" / "archivo.woff2").read_bytes())[:6]


def losse_films() -> set[str]:
    """Films zonder eigen wand: de speler is hun pagina. Ze hebben hun naam in het register staan."""
    return {z["slug"] for z in lees()["zenders"] if z.get("film") and z.get("naam")}


def _losse_pagina(b, z: dict) -> dict:
    pad = f"/{z['slug']}/"
    return {"slug": z["slug"], "path": pad, "theme": z["bg"], "l": {
        l: {"path": b.lang_path(pad, l), "title": z["naam"][l], "subtitle": z["onder"][l], "ogImage": b.og_rel(z["slug"], l)} for l in b.LANGS}}


def zenders(b, pages: list[dict]) -> list[dict]:
    """Het register met de gegevens van de wand erbij. Een wand zonder regel in
    zenders.json doet meteen mee, met zijn eigen achtergrondkleur en achteraan."""
    reg = lees()
    per = {p["slug"]: p for p in pages}
    uit = []
    for z in reg["zenders"]:
        if z.get("film") and z.get("naam"):
            uit.append({**z, "page": _losse_pagina(b, z), "los": True})
            continue
        if z["slug"] not in per:
            print(f"  ! zenders.json noemt {z['slug']}, maar die wand is er niet: overgeslagen, de nummers erna schuiven op")
            continue
        uit.append({**z, "page": per[z["slug"]]})
    for p in pages:
        if not any(z["slug"] == p["slug"] for z in uit):
            print(f"  ! {p['slug']} staat niet in scripts/zenders.json: hij doet mee met standaardwaarden, zet er een regel voor onderaan")
            h = p["theme"].lstrip("#")
            h = "".join(c * 2 for c in h) if len(h) == 3 else h[:6]
            licht = sum(int(h[i:i + 2], 16) * w for i, w in ((0, .3), (2, .59), (4, .11))) > 140
            laatste = max((z["maand"] for z in uit), default="2026-01")
            uit.append({"slug": p["slug"], "serie": "zelfportret" if p["slug"].startswith("zelfportret-") else "wand", "maand": laatste,
                        "maker": "", "over": [], "bg": f"#{h}", "ink": "#15110d" if licht else "#f6f1e4", "midden": [.5, .5], "page": p})
    for i, z in enumerate(uit):
        z["nr"] = i + 1
    return uit


# ---------------------------------------------------------------------------
# Beelden: een still per zender in drie maten, en bij een film de strook en de lus
# ---------------------------------------------------------------------------

def _still(b, slug: str, html: str, y: int, lang: str) -> Image.Image | None:
    chrome = b.find_chrome()
    if not chrome:
        return None
    w, h = VENSTER
    with tempfile.TemporaryDirectory() as td:
        src, out = Path(td) / "index.html", Path(td) / "shot.png"
        src.write_text(b.scroll_injection(html, y, w, h) if y else html, encoding="utf-8")
        try:
            subprocess.run(
                [chrome, "--headless=new", "--disable-gpu", "--hide-scrollbars", f"--force-device-scale-factor={SCHAAL}",
                 f"--window-size={w},{h}", "--virtual-time-budget=20000", f"--user-data-dir={td}/profiel",
                 f"--screenshot={out}", src.as_uri() + "?fast&lang=" + lang],
                capture_output=True, timeout=150, check=False)
        except (subprocess.TimeoutExpired, OSError) as e:
            print(f"  ! zenderbeeld van {slug} mislukt: {e}")
        return Image.open(out).convert("RGB") if out.is_file() else None


def _wand(b, z: dict, html: str) -> str:
    """De wand zoals hij in beeld komt: zonder knoppen, en met de eigen stijl van de zender."""
    schoon = b.clean_for_shot(html)
    return schoon.replace("</head>", f"<style>{z['stijl']}</style></head>", 1) if z.get("stijl") else schoon


def _regel(slug: str) -> list[str]:
    """Wat er in de regie van de lussen over deze wand staat."""
    return re.findall(rf"^  '?{re.escape(slug)}'?: .*$|^const STANDAARD.*$", LUSSEN.read_text(encoding="utf-8"), re.M)


def _still_uit_lus(b, slug: str, html: str, y: int, lang: str) -> Image.Image | None:
    """Het eerste beeldje van de lus, op de maat van een still."""
    chrome = b.find_chrome()
    if not chrome or not shutil.which("node"):
        return None
    with tempfile.TemporaryDirectory() as td:
        bron, uit = Path(td) / "bron.html", Path(td) / "still"
        bron.write_text(html, encoding="utf-8")
        r = subprocess.run(["node", str(LUSSEN), slug, lang, str(bron), str(uit), str(y)], cwd=HIER.parent, timeout=300, capture_output=True, text=True,
                           env={**os.environ, "NUNKI_CHROME": chrome, "NUNKI_LOS": "1", "NUNKI_SCHAAL": str(SCHAAL)})
        png = Path(f"{uit}-0.png")
        if not png.is_file():
            print(f"  ! still van {slug} uit de lus mislukt: {r.stderr.strip()[:300]}")
            return None
        return Image.open(png).convert("RGB")


def _frame(bron: Path, t: float) -> Image.Image | None:
    ff = shutil.which("ffmpeg")
    if not ff:
        return None
    with tempfile.TemporaryDirectory() as td:
        out = Path(td) / "f.png"
        subprocess.run([ff, "-v", "error", "-ss", str(t), "-i", str(bron), "-frames:v", "1", str(out)], check=False)
        return Image.open(out).convert("RGB") if out.is_file() else None


def _rel(slug: str, lang: str, maat: str) -> str:
    return f"/images/zenders/{'' if lang == 'nl' else lang + '/'}{slug}-{maat}.webp"


def _bewaar(b, im: Image.Image, slug: str, lang: str) -> None:
    for maat, w in MATEN.items():
        p = b.disk(_rel(slug, lang, maat))
        p.parent.mkdir(parents=True, exist_ok=True)
        w = min(w, im.width)
        im.resize((w, round(im.height * w / im.width)), Image.Resampling.LANCZOS).save(p, "WEBP", quality=80, method=6)
        os.chmod(p, 0o644)


def maak_beelden(b, bronnen: list[tuple[str, dict]], posities: dict[str, int]) -> None:
    """Zorgt dat images/zenders klopt met de wanden. Alleen wat veranderde, wordt opnieuw gemaakt."""
    sleutels = json.loads(SLEUTELS.read_text(encoding="utf-8")) if SLEUTELS.is_file() else {}
    per = {p["slug"]: html for html, p in bronnen}
    werk = []
    for z in zenders(b, [p for _h, p in bronnen]):
        slug, film, snede = z["slug"], z.get("film"), z.get("uitsnede")
        if film:
            bron = b.disk(film["bron"])
            wat = kort(bron.read_bytes()) if bron.is_file() else "geen"
            sleutel = kort(f"{BEELD_VERSIE}|{MATEN}|{wat}|{film.get('still')}|{film.get('lus')}|srgb|{snede}")
        else:
            schoon = _wand(b, z, per[slug])
            regel = f"{LUS_VERSIE}{_regel(slug)}" if z.get("uit_lus") else ""
            sleutel = kort(f"{BEELD_VERSIE}|{MATEN}|{VENSTER}|{SCHAAL}|{posities.get(slug, 0)}|{snede}|{schoon}{regel}")
        heeft = b.disk(_rel(slug, "nl", "g")).is_file()
        if sleutels.get(slug, {}).get("bron") != sleutel or not heeft:
            werk.append((z, sleutel, None if film else schoon))

    def doe(taak):
        z, sleutel, schoon = taak
        slug, film, s = z["slug"], z.get("film"), z.get("uitsnede")
        if film:
            shots = {"nl": _frame(b.disk(film["bron"]), film.get("still", 0))}
            _film_beelden(b, slug, film)
        else:
            neem = _still_uit_lus if z.get("uit_lus") else _still
            shots = {l: neem(b, slug, schoon, posities.get(slug, 0), l) for l in b.LANGS}
        if shots["nl"] is None:
            print(f"  ! geen zenderbeeld voor {slug} (Chrome of ffmpeg ontbreekt)")
            return None
        if s:
            shots = {l: im and im.crop((int(im.width * s[0]), int(im.height * s[1]), int(im.width * s[2]), int(im.height * s[3]))) for l, im in shots.items()}
        _bewaar(b, shots["nl"], slug, "nl")
        en = shots.get("en")
        eigen_en = en is not None and not b.same_image(en, shots["nl"])
        if eigen_en:
            _bewaar(b, en, slug, "en")
        else:
            for maat in MATEN:
                b.drop(_rel(slug, "en", maat))
        return slug, {**sleutels.get(slug, {}), "bron": sleutel, "talen": ["nl", "en"] if eigen_en else ["nl"], "ar": round(shots["nl"].width / shots["nl"].height, 4)}

    if werk:
        print(f"  zenderbeelden: {len(werk)} opnieuw ({', '.join(z['slug'] for z, *_ in werk)})")
        with ThreadPoolExecutor(3) as ex:
            for r in ex.map(doe, werk):
                if r:
                    sleutels[r[0]] = r[1]
        hoort = {z["slug"] for z in lees()["zenders"]} | set(per) | {"_flitsen"}
        sleutels = {k: v for k, v in sorted(sleutels.items()) if k in hoort}
        SLEUTELS.write_text(json.dumps(sleutels, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")


def _lus_rel(slug: str, lang: str) -> str:
    return f"/images/zenders/lus/{'' if lang == 'nl' else lang + '/'}{slug}.mp4"


def maak_lussen(b, bronnen: list[tuple[str, dict]], posities: dict[str, int]) -> None:
    """De stille lus van elke wand voor de zoeker, opgenomen door scripts/lussen.mjs. Alleen wat
    veranderde (de wand, of zijn regel in de regie) wordt opnieuw opgenomen. Kan dat hier niet,
    dan blijft staan wat er is: zonder lus toont de zoeker de still."""
    sleutels = json.loads(SLEUTELS.read_text(encoding="utf-8")) if SLEUTELS.is_file() else {}
    per = {p["slug"]: html for html, p in bronnen}
    werk = []
    for z in zenders(b, [p for _h, p in bronnen]):
        slug = z["slug"]
        if z.get("film") or slug not in sleutels:
            continue
        schoon, snede, regel = _wand(b, z, per[slug]), z.get("uitsnede"), _regel(slug)
        sleutel = kort(f"{LUS_VERSIE}|{posities.get(slug, 0)}|{snede}|{regel}|{schoon}")
        talen = sleutels[slug]["talen"]
        if sleutels[slug].get("lus") != sleutel or not all(b.disk(_lus_rel(slug, l)).is_file() for l in talen):
            werk.append((slug, sleutel, schoon, snede, talen))
    if not werk:
        return
    chrome = b.find_chrome()
    if not (chrome and shutil.which("node") and shutil.which("ffmpeg") and (HIER.parent / "node_modules" / "playwright-core").is_dir()):
        print(f"  ! lussen van {', '.join(w[0] for w in werk)} niet opgenomen: daarvoor zijn Chrome, ffmpeg, node en 'npm install' nodig")
        return
    print(f"  lussen: {len(werk)} opnieuw ({', '.join(w[0] for w in werk)})")

    def neem(taak, laatste=False):
        slug, lang, schoon, snede = taak
        doel = b.disk(_lus_rel(slug, lang))
        with tempfile.TemporaryDirectory() as td:
            bron, uit = Path(td) / "bron.html", Path(td) / "lus.mp4"
            bron.write_text(schoon, encoding="utf-8")
            try:
                r = subprocess.run(["node", str(LUSSEN), slug, lang, str(bron), str(uit), str(posities.get(slug, 0))], cwd=HIER.parent, timeout=400,
                                   capture_output=True, text=True, env={**os.environ, "NUNKI_CHROME": chrome, "NUNKI_SNEDE": ",".join(map(str, snede or []))})
                goed, fout = r.returncode == 0 and uit.is_file(), r.stderr.strip()
            except subprocess.TimeoutExpired:
                goed, fout = False, "duurde te lang"
            if laatste and not goed:
                print(f"  ! lus van {slug} ({lang}): {fout[:400]}")
            if not goed:
                return False
            doel.parent.mkdir(parents=True, exist_ok=True)
            shutil.move(str(uit), doel)
            os.chmod(doel, 0o644)
        return True

    with ThreadPoolExecutor(3) as ex:
        taken = [(w[0], l, w[2], w[3]) for w in werk for l in w[4]]
        gelukt = dict(zip([t[:2] for t in taken], ex.map(neem, taken)))
    for t in taken:  # een groot doek (de luisteraar) valt om als er andere opnames naast draaien: dan nog eens, alleen
        gelukt[t[:2]] = gelukt[t[:2]] or neem(t, True)
    for slug, sleutel, _s, _u, talen in werk:
        if all(gelukt[slug, l] for l in talen):
            sleutels[slug]["lus"] = sleutel
            if "en" not in talen:
                b.drop(_lus_rel(slug, "en"))
    SLEUTELS.write_text(json.dumps(sleutels, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")


def _klank_rel(slug: str, lang: str = "nl") -> str:
    return f"/geluid/{'' if lang == 'nl' else lang + '/'}{slug}.mp3"


def maak_klanken(b, bronnen: list[tuple[str, dict]], posities: dict[str, int]) -> None:
    """Het geluid bij elke lus, even lang en met dezelfde regie (scripts/lussen.mjs), en daaruit
    flitsen.mp3: van elke zender een flard, voor onderweg op de schaal. Alleen wat veranderde.
    Spreekt de wand in de lus (stem: true in KLANK), dan krijgt elke taal een eigen spoor."""
    sleutels = json.loads(SLEUTELS.read_text(encoding="utf-8")) if SLEUTELS.is_file() else {}
    per = {p["slug"]: html for html, p in bronnen}
    tekst = LUSSEN.read_text(encoding="utf-8")
    Z, werk = zenders(b, [p for _h, p in bronnen]), []
    for z in Z:
        slug, film, talen = z["slug"], z.get("film"), ["nl"]
        if slug not in sleutels or (film and not film.get("lus")) or (not film and slug in b.ZONDER_GELUID):
            continue
        if film:
            bron = b.disk(film["bron"])
            if not bron.is_file():
                continue
            schoon, y, sleutel = None, 0, kort(f"{KLANK_VERSIE}|{film['lus']}|{kort(bron.read_bytes())}")
        else:
            schoon, y = _wand(b, z, per[slug]), posities.get(slug, 0)
            eigen = re.findall(rf"^    '?{re.escape(slug)}'?: .*$", tekst, re.M)
            sleutel = kort(f"{KLANK_VERSIE}|{LUS_VERSIE}|{y}|{_regel(slug)}|{eigen}|{schoon}")
            if any("stem: true" in e for e in eigen):
                talen, sleutel = list(b.LANGS), kort(sleutel + kort((HIER / "stem" / f"{slug}.json").read_bytes()))
        if sleutels[slug].get("klank", {}).get("sleutel") != sleutel or not all(b.disk(_klank_rel(slug, l)).is_file() for l in talen):
            werk.append((slug, sleutel, film, schoon, y, talen))
    ff, chrome = shutil.which("ffmpeg"), b.find_chrome()
    if werk and not (chrome and ff and shutil.which("node") and (HIER.parent / "node_modules" / "playwright-core").is_dir()):
        print(f"  ! geluid van {', '.join(w[0] for w in werk)} niet opgenomen: daarvoor zijn Chrome, ffmpeg, node en 'npm install' nodig")
        return

    def neem(taak):
        slug, lang, film, schoon, y = taak
        with tempfile.TemporaryDirectory() as td:
            bron, uit, fout = b.disk(film["bron"]) if film else Path(td) / "bron.html", Path(td) / "klank.mp3", ""
            for _keer in range(3):  # onder drukte haalt Chrome het soms niet binnen zijn halve minuut
                if not film:
                    bron.write_text(schoon, encoding="utf-8")
                try:
                    r = subprocess.run(["node", str(LUSSEN), slug, lang, str(bron), str(uit), str(y)], cwd=HIER.parent, timeout=120, capture_output=True, text=True,
                                       env={**os.environ, "NUNKI_CHROME": chrome, "NUNKI_KLANK": ",".join(map(str, film["lus"])) if film else "1"})
                except subprocess.TimeoutExpired:
                    fout = "duurde te lang"
                    continue
                fout = r.stderr.strip()
                if r.returncode == 0 and uit.is_file():
                    doel = b.disk(_klank_rel(slug, lang))
                    doel.parent.mkdir(parents=True, exist_ok=True)
                    shutil.move(str(uit), doel)
                    os.chmod(doel, 0o644)
                    return json.loads(r.stdout.strip().splitlines()[-1])["duur"]
        print(f"  ! geluid van {slug} ({lang}): {fout[:400]}")
        return None

    if werk:
        print(f"  geluid: {len(werk)} opnieuw ({', '.join(w[0] for w in werk)})")
        with ThreadPoolExecutor(3) as ex:
            taken = [(w[0], l, *w[2:5]) for w in werk for l in w[5]]
            gelukt = dict(zip([t[:2] for t in taken], ex.map(neem, taken)))
        for slug, sleutel, *_, talen in werk:
            if all(gelukt[slug, l] for l in talen):
                sleutels[slug]["klank"] = {"sleutel": sleutel, "duur": gelukt[slug, "nl"], **({"talen": talen} if len(talen) > 1 else {})}
    wie = [z["slug"] if sleutels.get(z["slug"], {}).get("klank") and b.disk(_klank_rel(z["slug"])).is_file() else "" for z in Z]
    sleutel = kort(f"{KLANK_VERSIE}|{FLITS}|" + "|".join(s and kort(b.disk(_klank_rel(s)).read_bytes()) for s in wie))
    if ff and (sleutels.get("_flitsen") != sleutel or not b.disk("/geluid/flitsen.mp3").is_file()):
        _flitsen(b, ff, wie)
        sleutels["_flitsen"] = sleutel
    SLEUTELS.write_text(json.dumps(sleutels, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")


def _flitsen(b, ff: str, wie: list[str]) -> None:
    """Van elke zender de rijkste FLITS seconden, achter elkaar op volgorde van nummer. Uit een kleine
    luidspreker: weinig laag, weinig hoog, en alles even hard."""
    hz, n, blok = 44100, round(FLITS * 44100), 4410
    alles = array("h")
    for slug in wie:
        if not slug:
            alles.extend(array("h", bytes(2 * n)))
            continue
        ruw = subprocess.run([ff, "-v", "error", "-i", str(b.disk(_klank_rel(slug))), "-af", "highpass=f=170,lowpass=f=5200,acompressor=threshold=0.05:ratio=4:attack=5:release=120:makeup=4",
                              "-ac", "1", "-ar", str(hz), "-f", "s16le", "-"], capture_output=True, check=True).stdout
        v = array("h")
        v.frombytes(ruw[: len(ruw) // 2 * 2])
        # gemiddeld in dB, zodat één tik niet wint van een klank
        db = [max(-70, 10 * math.log10(sum(x * x for x in v[i:i + blok]) / blok / 32768 ** 2 + 1e-12)) for i in range(0, len(v) - blok + 1, blok)]
        w = round(FLITS * 10)
        op = max(range(max(1, len(db) - w + 1)), key=lambda i: sum(db[i:i + w]))
        stuk = v[op * blok: op * blok + n]
        stuk.extend(array("h", bytes(2 * (n - len(stuk)))))
        eff = math.sqrt(sum(x * x for x in stuk) / n) / 32768 or 1
        g, a, z = 10 ** (-21 / 20) / eff, round(.02 * hz), round(.25 * hz)
        alles.extend(array("h", (max(-23000, min(23000, round(x * g * min(1, i / a, (n - i) / z)))) for i, x in enumerate(stuk))))
    doel = b.disk("/geluid/flitsen.mp3")
    doel.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([ff, "-v", "error", "-y", "-f", "s16le", "-ar", str(hz), "-ac", "1", "-i", "-", "-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", "56k", str(doel)], input=alles.tobytes(), check=True)
    os.chmod(doel, 0o644)


def _kaart(b, Z: list[dict], D: list[dict], reg: dict, lang: str, nr: int) -> str:
    """De zoeker op zender nr, zoals hij op de site staat, als losse pagina voor een OG-kaart."""
    d, (w, h) = D[nr - 1], KAART
    los = b.HTTPDOCS.as_uri()
    html = _zoeker(b, D, reg, lang, nr, "h1").replace('src="/', f'src="{los}/')
    css = _vorm("zender.css").replace("__FONT__", f"{los}/fonts/archivo.woff2")
    # het beeld ligt net als in de zoeker: het midden van de zender blijft in zicht
    bh = h - 376
    iw = max(w, bh * d["ar"])
    ih = iw / d["ar"]
    x, y = min(0, max(w - iw, w / 2 - iw * d["fx"])), min(0, max(bh - ih, bh / 2 - ih * d["fy"]))
    return (f'<!DOCTYPE html><html lang="{lang}"><meta charset="utf-8"><style>{css}html,body{{margin:0;height:100%;overflow:hidden}}.zk{{min-height:0}}'
            f'.zk-beeld img{{object-position:{x:.1f}px {y:.1f}px!important}}.zk-beeld video,.zk-nav>:not(.zk-thuis),.zk-knop-2{{display:none!important}}'
            f'.zk-nav .zk-thuis{{font-size:26px}}</style><body>{html}</body></html>')


def maak_kaarten(b, pages: list[dict]) -> None:
    """De OG-kaart van elke zender: de zoeker zelf, met beeld, naam, schaal en kleurenbalk.
    De schaal toont ook de buren, dus een nieuwe zender ververst alle kaarten."""
    sleutels = json.loads(SLEUTELS.read_text(encoding="utf-8")) if SLEUTELS.is_file() else {}
    reg, Z = lees(), zenders(b, pages)
    werk = []
    for lang in b.LANGS:
        D = _data(b, Z, reg, lang)
        for d in D:
            html, doel = _kaart(b, Z, D, reg, lang, d["nr"]), b.disk(b.og_rel(d["slug"], lang))
            sleutel = kort(html.replace(b.HTTPDOCS.as_uri(), ""))
            if d["slug"] in sleutels and (sleutels[d["slug"]].get("kaart", {}).get(lang) != sleutel or not doel.is_file()):
                werk.append((d["slug"], lang, sleutel, html, doel))
    if not werk:
        return
    chrome = b.find_chrome()
    if not (chrome and shutil.which("node") and (HIER.parent / "node_modules" / "playwright-core").is_dir()):
        print(f"  ! {len(werk)} OG-kaarten niet gemaakt: daarvoor zijn Chrome, node en 'npm install' nodig")
        return
    print(f"  OG-kaarten: {len(werk)} opnieuw")
    with tempfile.TemporaryDirectory() as td:
        for i, w in enumerate(werk):
            (Path(td) / f"{i}.html").write_text(w[3], encoding="utf-8")
        r = subprocess.run(["node", str(KAARTEN), td, str(len(werk)), str(KAART[0]), str(KAART[1])], cwd=HIER.parent, timeout=400, capture_output=True, text=True, env={**os.environ, "NUNKI_CHROME": chrome})
        if r.returncode:
            print(f"  ! OG-kaarten: {r.stderr.strip()[:400]}")
        for i, (slug, lang, sleutel, _h, doel) in enumerate(werk):
            png = Path(td) / f"{i}.png"
            if png.is_file():
                b.save_jpeg(Image.open(png).convert("RGB").resize((b.W, b.H), Image.Resampling.LANCZOS), doel, 88)
                sleutels[slug].setdefault("kaart", {})[lang] = sleutel
    SLEUTELS.write_text(json.dumps(sleutels, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")


def _film_beelden(b, slug: str, film: dict) -> None:
    """De strook met beeldjes onder de speler, en de stille lus voor de zoeker."""
    ff, bron = shutil.which("ffmpeg"), b.disk(film["bron"])
    if not ff or not bron.is_file():
        print(f"  ! geen strook en lus voor {slug}: ffmpeg of {film['bron']} ontbreekt")
        return
    doel = b.HTTPDOCS / slug / "film"
    doel.mkdir(parents=True, exist_ok=True)
    stap = film["duur"] / STROOK_N
    with tempfile.TemporaryDirectory() as td:
        subprocess.run([ff, "-v", "error", "-i", str(bron), "-vf",
                        f"fps=1/{stap},scale={STROOK_W}:{STROOK_H}:force_original_aspect_ratio=increase,crop={STROOK_W}:{STROOK_H},tile={STROOK_N}x1",
                        "-frames:v", "1", f"{td}/s.png"], check=False)
        if Path(f"{td}/s.png").is_file():
            Image.open(f"{td}/s.png").convert("RGB").save(doel / "strook.webp", "WEBP", quality=78, method=6)
            os.chmod(doel / "strook.webp", 0o644)
    if film.get("lus"):
        # het eind vloeit in een seconde over in het begin, zodat de naad niet te zien is
        a, e = film["lus"]
        d = e - a
        subprocess.run([ff, "-v", "error", "-y", "-ss", str(a), "-t", str(d), "-i", str(bron), "-an", "-filter_complex",
                        f"[0:v]scale=1600:-2,fps=24,settb=AVTB,split[x][y];[x]trim=1:{d},setpts=PTS-STARTPTS[m];[y]trim=0:1,setpts=PTS-STARTPTS[k];"
                        f"[m][k]xfade=transition=fade:duration=1:offset={d - 2},format=yuv420p,setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=iec61966-2-1[v]",
                        "-map", "[v]", "-c:v", "libx264", "-crf", "25", "-preset", "slow", "-movflags", "+faststart", str(doel / "lus.mp4")], check=False)
        if (doel / "lus.mp4").is_file():
            os.chmod(doel / "lus.mp4", 0o644)


# ---------------------------------------------------------------------------
# Pagina's
# ---------------------------------------------------------------------------

def _vul(t: str, w: dict) -> str:
    def geef(m):
        if m[1] not in w:
            raise KeyError(f"{{{{{m[1]}}}}} heeft geen waarde")
        return str(w[m[1]])
    return re.sub(r"\{\{(\w+)\}\}", geef, t)


def _vorm(naam: str) -> str:
    return (VORM / naam).read_text(encoding="utf-8")


def _js(o) -> str:
    return json.dumps(o, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")


def _duur(s: float, t: dict) -> str:
    """75 → 1 minuut 15"""
    m, r = int(s) // 60, int(s) % 60
    if not m:
        return f"{r} {t['sec']}"
    return f"{m} {t['min1'] if m == 1 else t['minn']}" + (f" {r}" if r else "")


def _klok(s: float) -> str:
    return f"{int(s) // 60}:{int(s) % 60:02d}"


def _data(b, Z: list[dict], reg: dict, lang: str) -> list[dict]:
    """Wat de zoeker en de gids van elke zender weten, in een taal."""
    t = b.I18N["site"][lang]
    series = {s["id"]: s for s in reg["series"]}
    sleutels = json.loads(SLEUTELS.read_text(encoding="utf-8")) if SLEUTELS.is_file() else {}
    uit = []
    for z in Z:
        l, film = z["page"]["l"][lang], z.get("film")
        k = sleutels.get(z["slug"], {"talen": [], "ar": 1.6})
        bl = lang if lang in k["talen"] else "nl"
        if k["talen"]:
            img = {m: f"{_rel(z['slug'], bl, m)}?v={kort(b.disk(_rel(z['slug'], bl, m)).read_bytes())[:6]}" for m in MATEN}
        else:
            img = {m: l["ogImage"] for m in MATEN}
        d = {"nr": z["nr"], "slug": z["slug"], "naam": l["title"], "onder": l["subtitle"] + (f", {_duur(film['duur'], t)}" if film else ""),
             "serie": z["serie"], "maand": z["maand"], "maker": z.get("maker") or "", "over": z.get("over", []),
             "bg": z["bg"], "ink": z["ink"], "fx": z["midden"][0], "fy": z["midden"][1], "ar": k["ar"], "img": img,
             "url": l["path"], "open": series[z["serie"]]["open"][lang]}
        if z.get("herkomst"):
            d["bron"] = [t["herkomst"].replace("{naam}", z["herkomst"]["naam"]), z["herkomst"]["url"]]
            d["bronzin"] = t["herkomst_zin"].replace("{titel}", l["title"]).replace("{naam}", z["herkomst"]["naam"]).replace("{maand}", _maand(z["maand"], t, True))
        if film and not z.get("los"):
            d["scenes"] = l["path"] + "film/"
        lus = b.HTTPDOCS / z["slug"] / "film" / "lus.mp4"
        if film and film.get("lus") and lus.is_file():
            d["lus"] = f"/{z['slug']}/film/lus.mp4?v={kort(lus.read_bytes())[:6]}"
        elif not film and k["talen"] and b.disk(_lus_rel(z["slug"], bl)).is_file():
            rel = _lus_rel(z["slug"], bl)
            d["lus"] = f"{rel}?v={kort(b.disk(rel).read_bytes())[:6]}"
        rel = _klank_rel(z["slug"], lang if lang in k.get("klank", {}).get("talen", []) else "nl")
        if k.get("klank") and b.disk(rel).is_file():
            d["klank"], d["duur"] = f"{rel}?v={kort(b.disk(rel).read_bytes())[:6]}", k["klank"]["duur"]
        uit.append(d)
    return uit


def _maand(k: str, t: dict, eerste: bool) -> str:
    j, m = k.split("-")
    naam = t["maanden"][int(m) - 1]
    return f"{naam} {j}" if eerste or m == "01" else naam


def _deel(slug: str) -> str:
    """Het adres van de zoeker op een zender. Een # ziet geen enkele site die een kaart ophaalt, een pad wel."""
    return f"/zender/{slug}/"


def _zoeker(b, D: list[dict], reg: dict, lang: str, nr: int, kop: str, pad: str = "/") -> str:
    """De zoeker als HTML, afgestemd op nummer nr. Zonder JavaScript zijn het gewone links. pad = het adres van deze pagina."""
    t, esc = b.I18N["site"][lang], b.esc
    rij = {s["id"]: i for i, s in enumerate(reg["series"])}
    nu = D[nr - 1]
    maanden, vorig = [], None
    for d in D:
        if d["maand"] != vorig:
            maanden.append(f'<span style="--i:{d["nr"]}">{esc(_maand(d["maand"], t, vorig is None))}</span>')
            vorig = d["maand"]
    maanden.append(f'<span style="--i:{len(D) + 1}">{esc(t["vrij"])}</span>')
    aan = lambda d: ' class="is"' if d["nr"] == nr else ""
    return _vul(_vorm("zoeker.html"), {
        "bg": nu["bg"], "ink": nu["ink"], "kop": kop, "naam": esc(nu["naam"]), "n": len(nu["naam"]), "onder": esc(nu["onder"]) + (", " if nu.get("bron") else ""), "bron_weg": "" if nu.get("bron") else " hidden", "bron_url": nu.get("bron", ["", "#"])[1], "bron_naam": esc(nu.get("bron", [""])[0]),
        "url": nu["url"], "open": esc(nu["open"]), "scenes": nu.get("scenes", ""), "scenes_weg": "" if nu.get("scenes") else " hidden",
        "per_scene": esc(t["per_scene"]), "img": nu["img"]["m"], "fx": round(nu["fx"] * 100, 1), "fy": round(nu["fy"] * 100, 1),
        "home": b.lang_path("/", lang), "gids_url": b.lang_path("/gids/", lang), "gids": esc(t["gids"]), "ruis": esc(t["ruis_aan"]),
        "ander": esc(t["ander"]), "ander_taal": b.other_lang(lang), "ander_url": b.lang_path(pad, b.other_lang(lang)),
        "volgende": esc(t["volgende"]), "shuffle": esc(t["shuffle"]), "shuffle_l": esc(t["shuffle_l"]), "stem": esc(t["stem"]), "logo": b.LOGO_SVG, "nr": nr, "max": len(D) + 1, "rijen": len(reg["series"]),
        "maanden": "".join(maanden),
        "namen": "".join(f'<a{aan(d)} href="{d["url"]}" tabindex="-1" draggable="false" style="--i:{d["nr"]};--r:{rij[d["serie"]]}"><i>{d["nr"]}</i>{esc(d["naam"])}</a>' for d in D),
        "series": "".join(f'<span style="--r:{i}">{esc(s["naam"][lang])}</span>' for i, s in enumerate(reg["series"])),
        "balk": "".join(f'<a{aan(d)} href="{d["url"]}" draggable="false" style="--k:{d["bg"]}" title="{d["nr"]} {esc(d["naam"])}" aria-label="{d["nr"]} {esc(d["naam"])}"></a>' for d in D),
    })


def _gids_rij(b, d: dict, lang: str, i: int) -> str:
    esc = b.esc
    return (f'<li data-nr="{d["nr"]}"><a href="{d["url"]}" style="--bg:{d["bg"]};--ink:{d["ink"]};--n:{len(d["naam"])}">'
            f'<span class="t"><i>{d["nr"]}</i><span><b>{esc(d["naam"])}</b><span>{esc(d["onder"] + (", " + d["bron"][0] if d.get("bron") else ""))}</span></span></span>'
            f'<img src="{d["img"]["m" if i < 3 else "k"]}" alt="" loading="{"eager" if i < 4 else "lazy"}" decoding="async" draggable="false" style="object-position:{d["fx"] * 100:.0f}% {d["fy"] * 100:.0f}%"></a></li>')


def schrijf(b, pages: list[dict], site: dict) -> list[str]:
    """Schrijft alles buiten de wanden. Geeft de extra adressen terug voor de sitemap."""
    reg, Z = lees(), zenders(b, pages)
    data = {l: _data(b, Z, reg, l) for l in b.LANGS}
    n = len(Z)

    # nav.css en nav.js: de zoeker zelf, voor de homepage en onder elke wand
    css = _vorm("zender.css")
    v_css = kort(css)[:6]
    v_font = letter_versie(b)
    css = css.replace("__FONT__", f"/fonts/archivo.woff2?v={v_font}")
    b.write_public(b.HTTPDOCS / "nav.css", css)
    flits = b.HTTPDOCS / "geluid" / "flitsen.mp3"  # uit maak_klanken
    v_flits = kort(flits.read_bytes())[:6] if flits.is_file() else 0
    # openen.js (een wand openen met geluid) hoort bij de zoeker en bij de gids
    openen = _vorm("openen.js").replace("__WANDEN__", _js([z["slug"] for z in Z if z["slug"] not in b.ZONDER_GELUID]))
    js = openen + _vorm("zender.js")
    for k, w in {
        "__DATA__": _js(data), "__VRIJ__": _js({**reg["vrij"], **{l: [b.I18N["site"][l]["vrij"], b.I18N["site"][l]["vrij_onder"]] for l in b.LANGS}}),
        "__T__": _js({l: {k: b.I18N["site"][l][k] for k in ("ruis_uit", "ruis_aan", "verder", "herkomst_link")} for l in b.LANGS}),
        "__VORM__": _js({l: _zoeker(b, data[l], reg, l, n, "h2") for l in b.LANGS}),
        "__CSS__": _js(f"/nav.css?v={v_css}"), "__FLITSEN__": _js(f"/geluid/flitsen.mp3?v={v_flits}"), "__LETTER__": _js(f"/fonts/archivo.woff2?v={v_font}"),
    }.items():
        js = js.replace(k, w)
    b.write_public(b.HTTPDOCS / "nav.js", js)
    v_js = kort(js)[:6]

    extra = ["/gids/"]
    og_home = {l: b.og_rel("index", l) for l in b.LANGS}
    for l in b.LANGS:
        og_beeld(b, Z, b.disk(og_home[l]))
        os.chmod(b.disk(og_home[l]), 0o644)

    for lang in b.LANGS:
        t, D = b.I18N["site"][lang], data[lang]
        kop = lambda pad: f"<script>{b.lang_js(lang, b.alt_paths(pad))}</script>"
        gemeen = {"lang": lang, "ander_taal": b.other_lang(lang), "ander": b.esc(t["ander"]), "home": b.lang_path("/", lang), "gids_url": b.lang_path("/gids/", lang),
                  "gids": b.esc(t["gids"]), "logo": b.LOGO_SVG, "css": f"/nav.css?v={v_css}", "js": f"/nav.js?v={v_js}", "font": f"/fonts/archivo.woff2?v={v_font}"}

        # de homepage: de zoeker, afgestemd op de nieuwste. en dezelfde pagina per zender, om te delen:
        # met de OG-kaart van die zender. voor zoekmachines blijft de wand zelf het hoofdadres (canonical)
        descs = json.loads(b.DESC_JSON.read_text(encoding="utf-8"))
        def thuis(pad: str, d: dict, social: str) -> None:
            b.write_lang_file(pad.lstrip("/") + "index.html", lang, _vul(_vorm("home.html"), {
                **gemeen, "bg": d["bg"], "taal_js": kop(pad), "social": social, "zoeker": _zoeker(b, D, reg, lang, d["nr"], "h1", pad)}))
        thuis("/", D[-1], b.social_block({"path": "/", "og": og_home}, site, lang, is_home=True))
        for z, d in zip(Z, D):
            pad = _deel(d["slug"])
            thuis(pad, d, b.social_lines(site, lang, d["naam"], d["onder"] or site["name"], b.text_for(descs, d["slug"], lang, z["page"].get("wallLang", "nl")) or d["onder"] or site["name"],
                                         b.alt_paths(z["page"]["path"]), z["page"]["l"][lang]["ogImage"], "CreativeWork", deel=b.lang_path(pad, lang)))

        # /zender/ zonder naam erachter: door naar de homepage
        huis = b.lang_path("/", lang)
        b.write_lang_file("zender/index.html", lang, f'''<!doctype html>
<html lang="{lang}">
<!-- Gemaakt door scripts/build.py: /zender/ zonder naam gaat naar de homepage. -->
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<link rel="canonical" href="{b.esc(b.abs_url(site, huis))}">
<meta http-equiv="refresh" content="0; url={huis}">
<title>nunkichannels</title>
<style>html{{background:{D[-1]["bg"]}}}a{{color:{D[-1]["ink"]}}}</style>
<script>location.replace('{huis}' + location.search + location.hash);</script>
</head>
<body>
<p><a href="{huis}">nunkichannels</a></p>
</body>
</html>
''')

        # de gids: alles op een rij, met een zin als filter
        nieuwst = D[::-1]
        opt = lambda paren: "".join(f'<option value="{b.esc(k)}">{b.esc(v)}</option>' for k, v in paren)
        makers = sorted({d["maker"] for d in D if d["maker"]})
        b.write_lang_file("gids/index.html", lang, _vul(_vorm("gids.html"), {
            **gemeen, **{k: b.esc(t[k]) for k in ("toon", "van", "over", "zoek", "op_naam", "soort_l", "maker_l", "over_l", "zoek_l", "niets", "wis")},
            "titel": b.esc(f"{t['gids_titel']} · {site['name']}"), "bg": nieuwst[0]["bg"], "ink": nieuwst[0]["ink"], "taal_js": kop("/gids/"),
            "ander_url": b.lang_path("/gids/", b.other_lang(lang)), "openen": openen,
            "social": b.social_lines(site, lang, t["gids_titel"], t["gids_desc"], t["gids_desc"], b.alt_paths("/gids/"), og_home[lang], "CollectionPage"),
            "soorten": opt([("", t["alles"])] + [(s["id"], s.get("filter", s["naam"])[lang]) for s in reg["series"]]),
            "makers": opt([("", t["iedereen"])] + [(m, m) for m in makers]),
            "onderwerpen": opt([("", t["van_alles"])] + [(k, w[lang]) for k, w in reg["onderwerpen"].items() if any(k in d["over"] for d in D)]),
            "telling": b.esc(t["telling"].replace("{n}", str(n))), "teksten": _js({k: t[k] for k in ("telling", "telling1")}),
            "rijen": "\n".join(_gids_rij(b, d, lang, i) for i, d in enumerate(nieuwst)),
            "data": _js({d["nr"]: {k: d[k] if k != "onder" or not d.get("bron") else d["onder"] + ", " + d["bron"][0] for k in ("naam", "onder", "serie", "maker", "over", "bg", "ink", "fx", "fy", "ar", "img")} for d in D})}))

        # een speler per film, met de schaal als tijdlijn
        for z, d in zip(Z, D):
            film = z.get("film")
            if not film:
                continue
            pad = z["page"]["path"] + ("" if z.get("los") else "film/")
            strook = b.HTTPDOCS / z["slug"] / "film" / "strook.webp"
            naam = d["naam"]
            titel = naam if z.get("los") else f"{naam}, {t['per_scene_titel']}"
            b.write_lang_file(pad.strip("/") + "/index.html", lang, _vul(_vorm("film.html"), {
                **gemeen, **{k: b.esc(t[k]) for k in ("speel", "terug", "filmpagina", "geluid_uit", "vol", "spoel", "knop_film", "film_fout")},
                "titel": b.esc(f"{titel} · {site['name']}"), "naam": b.esc(naam), "n": len(naam), "bg": z["bg"], "ink": z["ink"], "taal_js": kop(pad),
                "ander_url": b.lang_path(pad, b.other_lang(lang)), "eigen": d["url"], "eigen_weg": " hidden" if z.get("los") else "", "bron": film["bron"], "poster": d["img"]["m"],
                "terug_url": b.lang_path(_deel(z["slug"]), lang), "duur": film["duur"], "klok": _klok(film["duur"]),
                "social": b.social_lines(site, lang, titel, d["onder"], b.text_for(json.loads(b.DESC_JSON.read_text(encoding="utf-8")), z["slug"], lang) or d["onder"],
                                         b.alt_paths(pad), z["page"]["l"][lang]["ogImage"], "VideoObject",
                                         {"contentUrl": b.abs_url(site, film["bron"]), "thumbnailUrl": b.abs_url(site, z["page"]["l"][lang]["ogImage"]),
                                          "uploadDate": b.last_modified(b.disk(film["bron"])), "duration": f"PT{int(film['duur'])}S"}),
                "data": _js({"duur": film["duur"], "bg": z["bg"], "ink": z["ink"], "n": STROOK_N,
                             "strook": f"/{z['slug']}/film/strook.webp?v={kort(strook.read_bytes())[:6]}" if strook.is_file() else "",
                             "scenes": [[s["op"], s["naam"][lang], s["bij"][lang]] for s in film["scenes"]],
                             "sub": film.get("ondertitels", {}).get(lang, []),
                             "t": {k: t[k] for k in ("speel", "pauze", "geluid_aan", "geluid_uit", "vd", "spring")}})}))
            extra.append(pad) if lang == b.BASE_LANG else None
    return extra


def og_beeld(b, Z: list[dict], doel: Path) -> None:
    """De kaart voor sociale media: van elke zender een smalle strook, met de kleurenbalk eronder."""
    W, H, balk = b.W, b.H, 190
    k = 2
    im = Image.new("RGB", (W * k, H * k), Z[-1]["bg"])
    n = len(Z)
    for i, z in enumerate(Z):
        x0, x1 = round(i * W * k / n), round((i + 1) * W * k / n)
        p = b.disk(_rel(z["slug"], "nl", "m"))
        if p.is_file():
            s = Image.open(p).convert("RGB")
            h = (H - balk) * k
            s = s.resize((round(s.width * h / s.height), h), Image.Resampling.LANCZOS)
            x = min(max(0, round(s.width * z["midden"][0]) - (x1 - x0) // 2), s.width - (x1 - x0))
            im.paste(s.crop((x, 0, x + x1 - x0, h)), (x0, 0))
        ImageDraw.Draw(im).rectangle([x0, (H - 34) * k, x1, H * k], fill=z["bg"] if i < n - 1 else Z[-1]["ink"])
    d = ImageDraw.Draw(im)
    maat, ink = 132 * k, Z[-1]["ink"]
    cx, cy = (W - 48) * k - maat // 2, (H - balk + 78) * k
    d.ellipse([cx - maat // 2, cy - maat // 2, cx + maat // 2, cy + maat // 2], fill=ink)
    logo = b.nunki_logo_rgba(int(maat * .9))
    im.paste(logo, (cx - logo.width // 2, cy - logo.height // 2), logo)
    try:
        f = ImageFont.truetype(str(b.HTTPDOCS / "fonts" / "archivo.woff2"), 104 * k)
        f.set_variation_by_axes([{b"Weight": 650, b"Width": 118}.get(a.get("name"), a["default"]) for a in f.get_variation_axes()])
    except (OSError, AttributeError):
        f = b.load_font(104 * k, bold=True)
    d.text((44 * k, cy), "nunkichannels", font=f, fill=ink, anchor="lm")
    im.resize((W, H), Image.Resampling.LANCZOS).save(doel, "JPEG", quality=88, optimize=True, progressive=True)
