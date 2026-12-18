#!/usr/bin/env python3
"""Build site/ from the Chinese guides plus the official slides and the CS 329Z community wiki.

Usage: python3 build.py          # site/: full local site with slides
       python3 build.py --web    # also dist/: public site without slide files

Needs pandoc and poppler (pdftoppm, pdftotext) on PATH, plus git and network on the first run:
- slides are downloaded from the official course site into slides/ (not committed; Stanford owns them)
- the community wiki (bohr109/cs329z-learning-notes) is cloned into .cache/ unless CS329Z_WIKI points at a local clone
"""
import html as H
import json, os, re, shutil, subprocess, sys, urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
SITE = HERE / "site"
ORDER = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12", "13", "15", "17", "18", "19"]
WIKI_REPO = "https://github.com/bohr109/cs329z-learning-notes.git"
WIKI = Path(os.environ.get("CS329Z_WIKI") or HERE / ".cache" / "cs329z-learning-notes")
SLIDES_URL = "https://web.stanford.edu/class/cs329z/slides/lecture{n}.pdf"


def ensure_wiki():
    if (WIKI / "INDEX.md").exists():
        return
    print(f"cloning {WIKI_REPO} -> {WIKI}")
    WIKI.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(["git", "clone", "--depth", "1", WIKI_REPO, str(WIKI)], check=True)


def ensure_slides(n):
    """Download lecture n's PDF and extract per-page text, once."""
    pdf = HERE / "slides" / f"lecture{n}.pdf"
    if not pdf.exists():
        pdf.parent.mkdir(exist_ok=True)
        url = SLIDES_URL.format(n=n)
        print(f"downloading {url}")
        tmp = pdf.with_suffix(".part")
        with urllib.request.urlopen(url) as r, open(tmp, "wb") as f:
            shutil.copyfileobj(r, f)
        tmp.rename(pdf)
    txt = HERE / "slidetext" / f"lecture{n}.txt"
    if not txt.exists():
        txt.parent.mkdir(exist_ok=True)
        out = []
        for i in range(1, pages(pdf) + 1):
            t = subprocess.run(["pdftotext", "-f", str(i), "-l", str(i), "-layout", str(pdf), "-"],
                               capture_output=True, text=True, check=True).stdout
            out.append(f"=== PAGE {i} ===\n{t}")
        txt.write_text("\n".join(out))
    return pdf
TOPIC_ZH = {"Model foundations and inference": "模型基礎與推論", "Context and memory": "上下文與記憶", "Retrieval and grounding": "檢索與依據",
            "Workflows and orchestration": "工作流程與編排", "Tools and execution boundaries": "工具與執行邊界", "Evaluation and reliability": "評估與可靠度",
            "Learning and optimization": "學習與最佳化", "Multi-agent coordination": "多代理人協作", "Safety and security": "安全與資安"}
UNITS = ["基礎", "建構代理人", "資料與最佳化", "評估與安全", "程式與主動式代理人"]


def pages(pdf):
    out = subprocess.run(["pdfinfo", str(pdf)], capture_output=True, text=True).stdout
    return int(re.search(r"^Pages:\s+(\d+)", out, re.M).group(1))


def parse(md):
    m = re.match(r"---\n(.*?)\n---\n", md, re.S)
    meta = {}
    for line in m.group(1).splitlines():
        if ":" in line:
            k, v = line.split(":", 1)
            meta[k.strip()] = v.strip().strip('"')
    return meta, md[m.end():]


def plain(h):
    return re.sub(r"\s+", " ", H.unescape(re.sub(r"<[^>]+>", " ", h))).strip()


def sections(html):
    out = []
    parts = re.split(r'(<h2 [^>]*>.*?</h2>)', html, flags=re.S)
    for i in range(1, len(parts), 2):
        sl = re.search(r'data-slides="(\d+)(?:-(\d+))?"', parts[i])
        hid = re.search(r'id="([^"]*)"', parts[i])
        a, b = int(sl.group(1)), int(sl.group(2) or sl.group(1))
        title = re.sub(r"^<h2[^>]*>|</h2>$", "", parts[i])
        out.append({"id": hid.group(1) if hid else "", "title": plain(title), "a": a, "b": b, "text": plain(parts[i + 1])})
    return out


def parse_terms(md, n, secs):
    """Terms come from `::: term` blocks: **EN**（ZH）：definition   (ZH optional; EN may hold an alias in （）)."""
    terms = []
    chunks = re.split(r"^## ", md, flags=re.M)[1:]
    for si, chunk in enumerate(chunks):
        for blk in re.findall(r"::: ?term\n(.*?)\n:::", chunk, re.S):
            m = re.match(r"\*\*(.+?)\*\*\s*(?:[（(]([^）)]+)[）)])?\s*[：:]\s*(.+)", blk.strip(), re.S)
            if not m:
                continue
            name, zh, d = m.group(1).strip(), (m.group(2) or "").strip(), m.group(3).strip()
            alias = ""
            am = re.match(r"(.+?)[（(](.+)[）)]$", name)
            if am:
                name, alias = am.group(1).strip(), am.group(2).strip()
            terms.append({"en": name, "alias": alias, "zh": zh, "def": d, "n": n, "sec": min(si, len(secs) - 1)})
    return terms


def term_regex(s):
    s = s.strip()
    if not s:
        return None
    esc = re.escape(s)
    if re.match(r"^[\x00-\x7f]+$", s):
        return re.compile(r"(?<![A-Za-z0-9])" + esc + r"(?![A-Za-z0-9])", re.I if len(s) > 3 else 0)
    return re.compile(esc) if len(s) >= 2 else None


def lec_of(ref):
    m = re.search(r"lectures/(\d\d)[a-z]?-", ref)
    return m.group(1) if m else None


GH = "https://github.com/bohr109/cs329z-learning-notes/blob/main/"


def render_links(md):
    """[[L02:6-23|label]] [[L04]] [[C:slug|label]] [[F:slug|label]] [[E:path|label]] [[G:id|label]] -> HTML links."""
    def lec(m):
        n, a, b, label = m.group(1), m.group(2), m.group(3), m.group(4)
        href = f"#/l/{n}" + (f"?p={a}" if a else "")
        auto = f"Lecture {int(n)}" + (f" · 投影片 {a}" + (f"–{b}" if b else "") if a else "")
        cls = "sref" if not label else "lref"
        return f'<a class="{cls}" href="{href}">{label or auto}</a>' + (f' <a class="sref" href="{href}">{auto}</a>' if label and a else "")
    md = re.sub(r"\[\[L(\d\d)(?::(\d+)(?:[-–](\d+))?)?(?:\|([^\]]+))?\]\]", lec, md)
    md = re.sub(r"\[\[C:([a-z0-9-]+)\|([^\]]+)\]\]", r'<a class="cref" href="#/c/\1">\2</a>', md)
    md = re.sub(r"\[\[F:([a-z0-9-]+)\|([^\]]+)\]\]", rf'<a class="fref" target="_blank" href="{GH}field-notes/\1.md">\2 ↗</a>', md)
    md = re.sub(r"\[\[E:([^|\]]+)\|([^\]]+)\]\]", rf'<a class="fref" target="_blank" href="{GH}\1">\2 ↗</a>', md)
    md = re.sub(r"\[\[G:([a-z0-9-]+)\|([^\]]+)\]\]", r'<a class="cref" href="#/guide?g=\1">\2</a>', md)
    return md


def studyguide():
    f = HERE / "studyguide_zh.md"
    if not f.exists():
        return ""
    return subprocess.run(["pandoc", "-f", "markdown", "-t", "html5"], input=render_links(f.read_text()),
                          capture_output=True, text=True, check=True).stdout


def concepts_data():
    """73 wiki concept pages: topic + question from INDEX.md, lecture/slide/concept links from the page, Chinese version if present."""
    idx = (WIKI / "INDEX.md").read_text()
    sec = idx[idx.index("## Concepts"):idx.index("## Field notes")]
    meta, topic = {}, None
    for line in sec.splitlines():
        if line.startswith("### "):
            topic = line[4:].strip()
        m = re.match(r"- \[(.+?)\]\(concepts/([a-z0-9-]+)\.md\) - (.+)", line)
        if m:
            meta[m.group(2)] = {"en_title": m.group(1), "question_en": m.group(3).strip(), "topic": TOPIC_ZH.get(topic, topic)}
    out = []
    for f in sorted((WIKI / "concepts").glob("*.md")):
        if f.stem == "README":
            continue
        s = f.read_text()
        title = re.search(r"^# (.+)", s, re.M).group(1).strip()
        m = meta.get(f.stem, {"en_title": title, "question_en": "", "topic": "其他"})
        pages = {}
        for n, pg in re.findall(r"lecture(\d\d)\.pdf#page=(\d+)", s):
            pages.setdefault(n, set()).add(int(pg))
        lecs = {}
        for ref in re.findall(r"\]\((?:\.\./)?lectures/[^)]+\)", s):
            n = lec_of(ref)
            if n in ORDER:
                lecs[n] = lecs.get(n, 0) + 1
        for n, ps in pages.items():
            if n in ORDER:
                lecs[n] = lecs.get(n, 0) + len(ps)
        links = sorted(set(re.findall(r"\]\((?:\.\./concepts/)?([a-z0-9-]+)\.md(?:#[^)]*)?\)", s)) - {f.stem, "README"})
        c = {"slug": f.stem, "en_title": m["en_title"], "question_en": m["question_en"], "topic": m["topic"],
             "lecs": [[n, lecs[n], sorted(pages.get(n, []))[:1]] for n in ORDER if n in lecs],
             "links": links, "src": f"{GH}concepts/{f.stem}.md"}
        zh = HERE / "concepts_zh" / f"{f.stem}.md"
        if zh.exists():
            zmeta, zbody = parse(zh.read_text())
            zbody = render_links(zbody)
            c["zh"] = {"title": zmeta.get("title", ""), "question": zmeta.get("question", ""),
                       "html": subprocess.run(["pandoc", "-f", "markdown", "-t", "html5"], input=zbody,
                                              capture_output=True, text=True, check=True).stdout}
        out.append(c)
    return out


def wiki_glossary():
    g = (WIKI / "GLOSSARY.md").read_text()
    zh = {}
    zf = HERE / "glossary_zh.json"
    if zf.exists():
        zh = json.loads(zf.read_text())
    out, group = [], None
    for block in re.split(r"(?=^## |^### )", g, flags=re.M):
        if block.startswith("## "):
            group = block[3:].splitlines()[0].strip()
            continue
        if not block.startswith("### "):
            continue
        head = block[4:].splitlines()[0].strip()
        body = block[len(head) + 5:]
        d = re.search(r"^- (?!\*Course)(.+)", body, re.M)
        refs = body[body.find("*Course reference:*"):] if "*Course reference:*" in body else ""
        lecs = sorted({lec_of(r) for r in re.findall(r"\]\(lectures/[^)]+\)", refs)} - {None} & set(ORDER))
        cons = sorted(set(re.findall(r"\]\(concepts/([a-z0-9-]+)\.md", refs)))
        z = zh.get(head, {})
        out.append({"head": head, "group_en": group, "def_en": d.group(1).strip() if d else "",
                    "zh": z.get("zh", ""), "def": z.get("def", ""), "group": z.get("group", ""), "lecs": lecs, "concepts": cons})
    return out


def split_head(h):
    m = re.match(r"(.+?)\s*\((.+)\)$", h)
    return (m.group(1).strip(), m.group(2).strip()) if m else (h.strip(), "")


def main():
    SITE.mkdir(exist_ok=True)
    (SITE / "slides").mkdir(exist_ok=True)
    lectures, problems, all_terms, slidetext = [], [], [], {}
    ensure_wiki()
    for n in ORDER:
        g = HERE / "guides" / f"lecture{n}.md"
        pdf = ensure_slides(n)
        dst = SITE / "slides" / pdf.name
        if not dst.exists():
            shutil.copy(pdf, dst)
        total = pages(pdf)
        imgdir = SITE / "img" / f"lecture{n}"
        if len(list(imgdir.glob("p-*.jpg"))) != total:
            imgdir.mkdir(parents=True, exist_ok=True)
            subprocess.run(["pdftoppm", "-jpeg", "-jpegopt", "quality=82", "-scale-to", "1400",
                            str(pdf), str(imgdir / "p")], check=True)
            for f in imgdir.glob("p-*.jpg"):
                f.rename(imgdir / f"p-{int(f.stem.split('-')[1])}.jpg")
        txt = (HERE / "slidetext" / f"lecture{n}.txt").read_text()
        slidetext[n] = [re.sub(r"\s+", " ", t).strip() for t in re.split(r"^=== PAGE \d+ ===$", txt, flags=re.M)[1:]]
        meta, body = parse(g.read_text())
        html = subprocess.run(["pandoc", "-f", "markdown", "-t", "html5", "--no-highlight"],
                              input=body, capture_output=True, text=True, check=True).stdout
        secs = sections(html)
        for s in secs:
            if not (1 <= s["a"] <= s["b"] <= total):
                problems.append(f"lecture{n}: slides {s['a']}-{s['b']} outside 1-{total}")
        if meta.get("unit") not in UNITS:
            problems.append(f"lecture{n}: unit {meta.get('unit')!r}")
        all_terms += parse_terms(body, n, secs)
        lectures.append({"n": n, "pages": total, "html": html, "secs": secs, **meta})

    # merge duplicate terms, then find where each one is mentioned (guide sections + slide pages)
    merged = {}
    for t in all_terms:
        k = t["en"].lower()
        if k in merged:
            merged[k]["defs"].append({"n": t["n"], "sec": t["sec"], "def": t["def"]})
            merged[k]["zh"] = merged[k]["zh"] or t["zh"]
        else:
            merged[k] = {"k": re.sub(r"[^a-z0-9]+", "-", k).strip("-") or k, "en": t["en"], "alias": t["alias"],
                         "zh": t["zh"], "defs": [{"n": t["n"], "sec": t["sec"], "def": t["def"]}]}
    for w in wiki_glossary():
        base, alias = split_head(w["head"])
        hit = next((t for t in merged.values() if base.lower() in (t["en"].lower(), t["alias"].lower()) or (alias and alias.lower() in (t["en"].lower(), t["alias"].lower()))), None)
        wd = {"def": w["def"], "def_en": w["def_en"], "group": w["group"] or w["group_en"], "lecs": w["lecs"]}
        if hit:
            hit["wiki"] = wd; hit["concepts"] = w["concepts"]; hit["zh"] = hit["zh"] or w["zh"]; hit["alias"] = hit["alias"] or alias
        else:
            k = base.lower()
            merged[k] = {"k": re.sub(r"[^a-z0-9]+", "-", k).strip("-"), "en": base, "alias": alias, "zh": w["zh"], "defs": [], "wiki": wd, "concepts": w["concepts"]}
    terms = list(merged.values())
    for t in terms:
        pats = [p for p in (term_regex(t["en"]), term_regex(t["alias"]), term_regex(t["zh"])) if p]
        t["secs"], t["slides"] = [], []
        for l in lectures:
            for si, s in enumerate(l["secs"]):
                c = sum(len(p.findall(s["title"] + " " + s["text"])) for p in pats)
                if c:
                    t["secs"].append([l["n"], si, c])
            for pi, ptxt in enumerate(slidetext[l["n"]]):
                if any(p.search(ptxt) for p in pats):
                    t["slides"].append([l["n"], pi + 1])
    terms.sort(key=lambda t: t["en"].lower())

    concepts = concepts_data()
    for l in lectures:
        for s in l["secs"]:
            del s["text"]
    (SITE / "data.js").write_text(
        "window.LECTURES=" + json.dumps(lectures, ensure_ascii=False) +
        ";window.UNITS=" + json.dumps(UNITS, ensure_ascii=False) +
        ";window.TERMS=" + json.dumps(terms, ensure_ascii=False) +
        ";window.CONCEPTS=" + json.dumps(concepts, ensure_ascii=False) +
        ";window.STUDYGUIDE=" + json.dumps(studyguide(), ensure_ascii=False) + ";")
    (SITE / "slidetext.js").write_text("window.SLIDETEXT=" + json.dumps(slidetext, ensure_ascii=False) + ";")
    for f in ("index.html", "app.js", "app.css"):
        shutil.copy(HERE / f, SITE / f)
    print(f"concepts {len(concepts)} ({sum(1 for c in concepts if 'zh' in c)} zh), wiki-merged terms {sum(1 for t in terms if 'wiki' in t)}")
    print(f"built {len(lectures)} lectures, {len(terms)} terms, "
          f"{sum(len(t['secs']) for t in terms)} term-section links")
    for p in problems:
        print("WARN", p)
    if "--web" in sys.argv:
        web_dist()
    return 1 if problems else 0


def web_dist():
    """dist/: the public site. No slide images, PDFs or slide text; the reader embeds Stanford's PDF."""
    dist = HERE / "dist"
    shutil.rmtree(dist, ignore_errors=True)
    shutil.copytree(SITE, dist, ignore=shutil.ignore_patterns("img", "slides", "slidetext.js", "_*"))
    data = dist / "data.js"
    data.write_text("window.WEB=true;" + data.read_text())
    (dist / ".nojekyll").write_text("")
    size = sum(f.stat().st_size for f in dist.rglob("*") if f.is_file())
    print(f"web build -> {dist} ({size / 1e6:.1f} MB)")


if __name__ == "__main__":
    sys.exit(main())
