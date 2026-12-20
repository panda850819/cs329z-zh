"use strict";
const L = window.LECTURES, U = window.UNITS, T = window.TERMS, C = window.CONCEPTS || [];
const conBySlug = Object.fromEntries(C.map(c => [c.slug, c]));
const ctitle = c => c.zh ? c.zh.title : c.en_title;
const tdef = t => t.defs[0]?.def || t.wiki?.def || t.wiki?.def_en || "";
const UNITCOLOR = u => `var(--u${Math.max(0, U.indexOf(u))})`;
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem("cs329z:" + k)) ?? d } catch { return d } },
  set(k, v) { localStorage.setItem("cs329z:" + k, JSON.stringify(v)) }
};
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $("#app");
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const lnum = n => String(+n);
const byN = n => L.find(l => l.n === n);
const short = l => l.title.replace(/^(第\s*\d+\s*講|Lecture \d+)[：:]\s*/, "");
const readSet = () => new Set(store.get("read", []));
const notesAll = () => store.get("notes", []);
const termByK = Object.fromEntries(T.map(t => [t.k, t]));
const termLectures = t => { const m = new Map(); for (const [n, s, c] of t.secs) { if (!m.has(n)) m.set(n, { n, first: s, c: 0, secs: 0 }); const e = m.get(n); e.c += c; e.secs++; } for (const n of t.wiki?.lecs || []) if (!m.has(n)) m.set(n, { n, first: 0, c: 0, secs: 0 }); return [...m.values()].sort((a, b) => a.n.localeCompare(b.n)); };
// WEB: the public build serves no slide files; the left pane embeds Stanford's own PDF instead
const WEB = !!window.WEB;
const pdfUrl = n => WEB ? `https://web.stanford.edu/class/cs329z/slides/lecture${n}.pdf` : `slides/lecture${n}.pdf`;
const narrow = () => matchMedia("(max-width:760px)").matches;
function closePops() { $$(".pop,.selbtn").forEach(e => e.remove()); }
function pop(html, x, y, cls = "") {
  closePops();
  const p = document.createElement("div"); p.className = "pop " + cls; p.innerHTML = html; document.body.appendChild(p);
  const r = p.getBoundingClientRect();
  p.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, x)) + "px";
  p.style.top = (y + r.height + 12 > innerHeight ? Math.max(8, y - r.height - 28) : y + 4) + "px";
  return p;
}
document.addEventListener("mousedown", e => { if (!e.target.closest(".pop,.selbtn,.tw,mark.cm")) closePops(); });

function themeSwitch() {
  const dark = document.documentElement.dataset.theme === "dark";
  return `<button class="daynight" onclick="toggleTheme()" aria-label="${dark ? "切換到白天模式" : "切換到黑夜模式"}" title="${dark ? "切換到白天模式" : "切換到黑夜模式"}">${dark ? "☾" : "☀"}</button>`;
}
function toggleTheme() {
  const k = document.documentElement.dataset.theme === "dark" ? "white" : "dark";
  document.documentElement.dataset.theme = k; localStorage.setItem("cs329z:theme", k);
  $$(".daynight").forEach(b => b.outerHTML = themeSwitch());
}
function sitenav(on) {
  const tab = (h, k, t) => `<a class="tab ${on === k ? "on" : ""}" href="${h}">${t}</a>`;
  return `<nav class="sitenav"><a class="brand" href="#/">CS 329Z 中文陪讀</a>
  ${tab("#/", "home", "Lectures")}${tab("#/guide", "guide", "怎麼讀")}${tab("#/concepts", "concepts", "概念")}${tab("#/terms", "terms", "詞彙表")}${tab("#/notes", "notes", "我的筆記")}
  <span class="sp"></span><button class="searchbtn" onclick="openSearch()">搜尋導讀、投影片、詞彙…<kbd>⌘K</kbd></button>${themeSwitch()}</nav>`;
}

/* ================= home ================= */
function home() {
  document.title = "CS 329Z 中文陪讀";
  const read = readSet(), last = store.get("last", null);
  const resume = last && byN(last.n);
  const next = resume || L.find(l => !read.has(l.n)) || L[0];
  const sec = resume && last.sec >= 0 ? next.secs[last.sec] : null;
  const thumb = sec ? sec.a : 1;
  let h = sitenav("home") + `<div class="page home">
  <h1>CS 329Z 中文陪讀</h1>
  <p class="sub">Stanford CS 329Z（Engineering AI Agents）的 ${L.length} 個 Lecture。左邊是官方投影片，右邊是中文導讀，往下讀時投影片會跟著翻到對應頁。</p>
  <a class="resume${WEB ? " noimg" : ""}" href="#/l/${next.n}${sec ? `?s=${last.sec}` : ""}">
    ${WEB ? "" : `<img src="img/lecture${next.n}/p-${thumb}.jpg" alt="Lecture ${lnum(next.n)} 投影片 ${thumb}" width="1400" height="788">`}
    <div><div class="kicker">${resume ? "繼續讀" : read.size ? "下一個" : "從這裡開始"} · Lecture ${lnum(next.n)}${sec ? ` · ${esc(sec.title)}` : ""}</div>
      <h2>${esc(short(next))}</h2><p>${esc(next.takeaway)}</p>
      <span class="go">${resume ? "繼續讀" : "開始讀"} →</span></div></a>
  <p class="also">${read.size ? `已讀 ${read.size} / ${L.length} · ` : `第一次來？先看<a href="#/guide">怎麼讀</a> · `}也可以從 <a href="#/concepts">概念（${C.length} 篇）</a>或<a href="#/terms">詞彙表（${T.length} 個）</a>開始${notesAll().length ? ` · <a href="#/notes">我的筆記（${notesAll().length}）</a>` : ""}</p>`;
  for (const u of U) {
    const ls = L.filter(l => l.unit === u);
    if (!ls.length) continue;
    h += `<section class="unit"><h2>${esc(u)}</h2>`;
    for (const l of ls) h += `<a class="card ${read.has(l.n) ? "read" : ""}" href="#/l/${l.n}"><div class="num">${l.n}</div>
      <div><h3>${esc(short(l))}</h3><p>${esc(l.takeaway)}</p></div>
      <div class="meta">${read.has(l.n) ? "已讀 ✓" : `${esc(l.minutes)} 分`}</div></a>`;
    h += `</section>`;
  }
  app.innerHTML = h + CREDIT + `</div>`;
}

/* ================= term wrapping ================= */
let TERM_RE = null, TERM_OF = null;
function termMatcher() {
  if (TERM_RE) return;
  const names = [];
  TERM_OF = new Map();
  for (const t of T) for (const nm of [t.en, t.alias, t.zh]) {
    if (!nm) continue;
    const ascii = /^[\x00-\x7f]+$/.test(nm);
    if (!ascii && nm.length < 3) continue;
    if (ascii && nm.length < 2) continue;
    TERM_OF.set(nm.toLowerCase(), t.k);
    names.push(nm);
  }
  names.sort((a, b) => b.length - a.length);
  TERM_RE = new RegExp(names.map(nm => /^[\x00-\x7f]+$/.test(nm) ? `(?<![A-Za-z0-9])${reEsc(nm)}(?![A-Za-z0-9])` : reEsc(nm)).join("|"), "gi");
}
function textNodes(root, skip) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest(skip) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
  const out = []; while (w.nextNode()) out.push(w.currentNode); return out;
}
function wrapTerms(article, selfN) {
  termMatcher();
  const seen = new Set();
  for (const node of textNodes(article, "h1,h2,.term,.notes,code,a,mark,.kicker,.en,.related,.endnav")) {
    const s = node.nodeValue; TERM_RE.lastIndex = 0;
    let m, last = 0, frag = null;
    while ((m = TERM_RE.exec(s))) {
      const k = TERM_OF.get(m[0].toLowerCase());
      if (!k || seen.has(k)) continue;
      seen.add(k);
      frag ??= document.createDocumentFragment();
      frag.append(s.slice(last, m.index));
      const sp = document.createElement("span"); sp.className = "tw"; sp.dataset.k = k; sp.textContent = m[0];
      frag.append(sp); last = m.index + m[0].length;
    }
    if (frag) { frag.append(s.slice(last)); node.replaceWith(frag); }
  }
  for (const b of $$(".term strong", article)) {
    const k = TERM_OF.get(b.textContent.replace(/[（(].*$/, "").trim().toLowerCase());
    if (k) b.innerHTML = `<a class="tk" href="#/terms?t=${k}">${b.innerHTML}</a>`;
  }
  article.addEventListener("click", e => {
    const sp = e.target.closest(".tw"); if (!sp) return;
    const r = sp.getBoundingClientRect(); termPop(sp.dataset.k, r.left, r.bottom, selfN);
  });
}
function termPop(k, x, y, selfN) {
  const t = termByK[k]; if (!t) return;
  const ls = termLectures(t);
  pop(`<h4>${esc(t.en)}${t.zh ? `<small>${esc(t.zh)}</small>` : ""}</h4><p>${esc(tdef(t))}</p>
   <div class="where">出現在：${ls.map(e => e.n === selfN ? `<b>這個 Lecture</b> ` : `<a href="#/l/${e.n}?s=${e.first}">Lecture ${lnum(e.n)}</a>`).join("") || "—"}
   ${t.slides.length ? `· 投影片 ${t.slides.length} 頁` : ""}<br><a href="#/terms?t=${k}">在詞彙表查看 →</a></div>`, x, y);
}

/* ================= reader ================= */
function reader(n, q) {
  const l = byN(n); if (!l) return (location.hash = "#/");
  document.title = l.title + " · CS 329Z";
  const i = L.indexOf(l), prev = L[i - 1], next = L[i + 1], read = readSet();
  const textonly = store.get("textonly", false);
  app.innerHTML = `<div class="reader ${textonly ? "textonly" : ""}" style="--split:${Math.max(25, Math.min(store.get("split", 58), 100 * (innerWidth - 360) / innerWidth, 80))}%">
  ${WEB ? `<div class="pdfpane web"><iframe id="pdfv" title="Stanford CS 329Z 官方投影片" src="${pdfUrl(l.n)}#page=1&view=FitH"></iframe><a class="pdfout" href="${pdfUrl(l.n)}" target="_blank" rel="noopener">投影片來自 Stanford 官方網站 · 沒顯示？在新分頁開啟 ↗</a><div class="slides" id="pdf" hidden></div></div>` : ""}<div class="pdfpane"${WEB ? " hidden" : ""}><div class="slides" id="pdf${WEB ? "-off" : ""}">${Array.from({ length: WEB ? 0 : l.pages }, (_, k) => `<figure data-p="${k + 1}"><img loading="lazy" src="img/lecture${l.n}/p-${k + 1}.jpg" alt="投影片 ${k + 1}"><figcaption>${k + 1}</figcaption></figure>`).join("")}</div></div>
  <div class="drag" id="drag"></div>
  <div class="gcol" id="gcol">
    <div class="top"><a href="#/" class="back">← CS 329Z</a><span class="where">Lecture ${lnum(l.n)}</span><span class="sp"></span>
      <button onclick="openSearch()" title="搜尋（⌘K）" aria-label="搜尋">搜尋 <kbd>⌘K</kbd></button>
      ${WEB ? "" : `<button id="follow" class="switch" role="switch" aria-checked="${store.get("follow", true)}" title="捲動導讀時，投影片自動翻到對應頁"><i></i>同步投影片</button>`}
      <button id="textonly" class="hide-sm">${textonly ? "顯示投影片" : "只看導讀"}</button>
      <a href="${pdfUrl(l.n)}" target="_blank" rel="noopener" class="hide-sm" title="在新分頁開啟原始 PDF">PDF ↗</a>${themeSwitch()}
      <div class="progress" id="prog"></div></div>
    <div class="toc" id="toc"></div>
    <div class="guide" id="guide"><article id="art">
      <div class="kicker">${esc(l.unit)} · Lecture ${lnum(l.n)} · 約 ${esc(l.minutes)} 分鐘 · ${l.pages} 頁投影片</div>
      <h1>${esc(l.title)}</h1><p class="en">${esc(l.en_title)}</p>
      <div class="takeaway"><b>這個 Lecture 最重要的一件事</b>${esc(l.takeaway)}</div>
      <div id="body">${l.html}</div>
      ${relatedConcepts(l)}${related(l)}
      <p class="nudge">想要有人一步步帶讀、出題考你？看<a href="#/guide?g=ai">讓 AI 助理帶你讀</a>。</p>${CREDIT}
      <div class="endnav">
        ${prev ? `<a href="#/l/${prev.n}"><small>← 上一個 Lecture</small>${esc(prev.title)}</a>` : ""}
        <button id="mark" class="${read.has(l.n) ? "done" : ""}">${read.has(l.n) ? "✓ 已讀完" : "標記為讀完"}<small>${read.has(l.n) ? "再點一下取消" : "記錄你的閱讀進度"}</small></button>
        ${next ? `<a class="next" href="#/l/${next.n}"><small>下一個 Lecture →</small>${esc(next.title)}</a>` : ""}
      </div>
    </article></div></div></div>`;

  const pdf = $("#pdf"), guide = $("#guide"), art = $("#art"), gcol = $("#gcol"), root = app.firstElementChild;
  // wrap each h2 + following nodes into <section>
  const body = $("#body"), secs = [];
  for (const node of [...body.childNodes]) {
    if (node.nodeName === "H2") { const s = document.createElement("section"); s.className = "sec"; s.dataset.i = secs.length; body.insertBefore(s, node); secs.push(s); }
    if (secs.length) secs[secs.length - 1].appendChild(node);
  }
  const heads = secs.map(s => $("h2", s));
  const range = k => [l.secs[k].a, l.secs[k].b];
  heads.forEach((h, k) => {
    const [a, b] = range(k), c = document.createElement("button");
    c.className = "chip"; c.textContent = a === b ? `投影片 ${a}` : `投影片 ${a}–${b}`;
    if (WEB) c.title = `左邊翻到第 ${a} 頁（重新載入投影片，約需數十秒）`;
    c.onclick = e => { e.stopPropagation(); if (WEB && narrow()) return window.open(`${pdfUrl(l.n)}#page=${a}`, "_blank", "noopener"); mark(a, b); cur = 0; go(a); };
    h.appendChild(c);
  });
  wrapTerms(art, l.n);

  // slides
  const figs = $$("figure", pdf);
  let cur = 0;
  const mark = (a, b) => WEB || figs.forEach((f, k) => f.classList.toggle("in", k + 1 >= a && k + 1 <= b));
  const go = (p, instant) => {
    p = Math.max(1, Math.min(l.pages, +p)); if (p === cur) return; cur = p;
    // Chrome and Safari's PDF viewers ignore a #page change on a loaded iframe, so swap in a fresh one (the PDF comes from cache)
    if (WEB) { const v = $("#pdfv"); if (v && !narrow()) { const w = v.cloneNode(); w.src = `${pdfUrl(l.n)}#page=${p}&view=FitH`; v.replaceWith(w); } return; }
    const f = figs[p - 1];
    if (pdf.scrollWidth > pdf.clientWidth + 4) {   // small screens: slides are a horizontal strip
      const left = f.offsetLeft - 12, far = Math.abs(left - pdf.scrollLeft) > 3 * pdf.clientWidth;
      return pdf.scrollTo({ left, behavior: instant || far ? "instant" : "smooth" });
    }
    const top = f.offsetTop - 18, far = Math.abs(top - pdf.scrollTop) > 3 * pdf.clientHeight;
    pdf.scrollTo({ top, behavior: instant || far ? "instant" : "smooth" });
  };

  // TOC
  const toc = $("#toc");
  const tocWide = () => gcol.clientWidth >= 1060;
  let tocNarrowOpen = false;
  const padTop = () => gcol.classList.contains("wide") ? 14 : 52;
  const renderToc = () => {
    const wide = tocWide(), open = wide ? store.get("tocopen", true) : !!tocNarrowOpen;
    const nc = notesAll().filter(x => x.n === l.n);
    toc.className = "toc" + (open ? " open" : "");
    gcol.classList.toggle("wide", wide);
    gcol.classList.toggle("tocopen", open && wide);
    toc.innerHTML = `<button class="pill" id="tocbtn"><b id="tocnow">目錄</b><span>${open ? "收起 ▴" : "展開 ▾"}</span></button>
    <ol>${l.secs.map((s, k) => { const c = nc.filter(x => x.sec === k).length; return `<li data-i="${k}"><a href="#" data-i="${k}"><span>${esc(s.title)}${c ? `<span class="nc">💬${c}</span>` : ""}</span><small>${s.a === s.b ? s.a : s.a + "–" + s.b}</small></a></li>`; }).join("")}</ol>`;
    $("#tocbtn").onclick = () => { if (tocWide()) store.set("tocopen", !store.get("tocopen", true)); else tocNarrowOpen = !tocNarrowOpen; renderToc(); onScroll(); };
    $$("ol a", toc).forEach(a => a.onclick = e => {
      e.preventDefault(); const k = +a.dataset.i;
      guide.scrollTo({ top: heads[k].offsetTop - padTop(), behavior: "smooth" });
      if (!WEB) { mark(...range(k)); cur = 0; go(range(k)[0]); }
      if (!tocWide()) { tocNarrowOpen = false; renderToc(); onScroll(); }
    });
  };

  // notes
  const renderNotes = () => {
    $$(".notes", art).forEach(e => e.remove());
    $$("mark.cm", art).forEach(m => m.replaceWith(...m.childNodes));
    art.normalize();
    for (const nt of notesAll().filter(x => x.n === l.n)) {
      const sec = secs[nt.sec] || secs[secs.length - 1]; if (!sec) continue;
      let box = $(".notes", sec);
      if (!box) { box = document.createElement("div"); box.className = "notes"; sec.appendChild(box); }
      const d = document.createElement("div"); d.className = "note"; d.id = "note-" + nt.id;
      d.innerHTML = `${nt.quote ? `<q>${esc(nt.quote)}</q>` : ""}${esc(nt.note).replace(/\n/g, "<br>")}<time>${new Date(nt.ts).toLocaleString("zh-TW")}</time><button class="del" title="刪除">✕</button>`;
      $(".del", d).onclick = () => { if (confirm("刪除這則註解？")) { store.set("notes", notesAll().filter(x => x.id !== nt.id)); renderNotes(); renderToc(); onScroll(); } };
      box.appendChild(d);
      if (nt.quote) markQuote(sec, nt.quote, nt.id);
    }
  };
  art.addEventListener("click", e => {
    const m = e.target.closest("mark.cm"); if (!m) return;
    const d = $("#note-" + m.dataset.id); if (!d) return;
    d.scrollIntoView({ behavior: "smooth", block: "center" }); d.classList.remove("flash"); void d.offsetWidth; d.classList.add("flash");
  });
  art.addEventListener("mouseup", () => setTimeout(() => {
    const sel = getSelection(), txt = sel.toString().trim();
    if (!txt || txt.length < 2 || !sel.rangeCount) return;
    const node = sel.anchorNode.nodeType === 3 ? sel.anchorNode.parentElement : sel.anchorNode;
    const sec = node.closest("section.sec"); if (!sec || node.closest(".notes")) return;
    const r = sel.getRangeAt(0).getBoundingClientRect();
    closePops();
    const b = document.createElement("button"); b.className = "selbtn"; b.textContent = "💬 加註解";
    b.style.left = (r.left + r.width / 2 - 40) + "px"; b.style.top = Math.max(8, r.top - 40) + "px";
    b.onmousedown = e => e.preventDefault();
    b.onclick = () => {
      const quote = txt.replace(/\s+/g, " ").slice(0, 300);
      const p = pop(`<div class="noteform"><q>${esc(quote)}</q><textarea placeholder="寫下你的想法、疑問或連結…"></textarea>
        <div class="row"><button class="btn" data-x>取消</button><button class="btn pri" data-ok>儲存（⌘↵）</button></div></div>`, r.left, r.bottom);
      const ta = $("textarea", p); ta.focus();
      const save = () => {
        if (!ta.value.trim()) return;
        store.set("notes", [...notesAll(), { id: Date.now().toString(36), n: l.n, sec: +sec.dataset.i, quote, note: ta.value.trim(), ts: Date.now() }]);
        closePops(); getSelection().removeAllRanges(); renderNotes(); renderToc(); onScroll();
      };
      $("[data-ok]", p).onclick = save; $("[data-x]", p).onclick = closePops;
      ta.onkeydown = e => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) save(); if (e.key === "Escape") closePops(); };
    };
    document.body.appendChild(b);
  }, 10));

  // scroll sync
  let t;
  function onScroll() {
    if (!guide.isConnected) return;
    $("#prog").style.width = (100 * guide.scrollTop / Math.max(1, guide.scrollHeight - guide.clientHeight)) + "%";
    const lim = guide.getBoundingClientRect().top + guide.clientHeight * 0.3;
    let idx = -1; heads.forEach((h, k) => { if (h.getBoundingClientRect().top < lim) idx = k; });
    heads.forEach((h, k) => { h.classList.toggle("active", k === idx); secs[k].classList.toggle("on", k === idx); });
    $$("li", toc).forEach(li => li.classList.toggle("active", +li.dataset.i === idx));
    const now = $("#tocnow"); if (now) now.textContent = idx >= 0 ? `目錄 ${idx + 1}/${heads.length} · ${l.secs[idx].title}` : `目錄 · ${heads.length} 節`;
    root.classList.toggle("allslides", idx < 0);
    if (idx >= 0) mark(...range(idx));
    store.set("last", { n: l.n, sec: idx });
    clearTimeout(t);
    // public build: every page change reloads Stanford's whole PDF, so the slides move only on a slide-range click
    if (!WEB && store.get("follow", true) && idx >= 0) t = setTimeout(() => go(range(idx)[0]), 200);
  }
  guide.addEventListener("scroll", onScroll);
  renderToc(); renderNotes();

  // query highlight
  if (q) {
    const rx = new RegExp(reEsc(q), "gi");
    for (const tn of textNodes(body, ".notes,.chip")) {
      const s = tn.nodeValue; rx.lastIndex = 0; if (!rx.test(s)) continue;
      const frag = document.createDocumentFragment(); let last = 0; rx.lastIndex = 0; let m;
      while ((m = rx.exec(s))) { frag.append(s.slice(last, m.index)); const mk = document.createElement("mark"); mk.className = "q"; mk.textContent = m[0]; frag.append(mk); last = m.index + m[0].length; }
      frag.append(s.slice(last)); tn.replaceWith(frag);
    }
  }

  // initial position: ?p= slide, ?s= section, else resume
  const P = routeParams();
  const secOfPage = p => { let k = l.secs.findIndex(s => p >= s.a && p <= s.b); if (k < 0) k = l.secs.reduce((best, s, j) => s.a <= p ? j : best, 0); return k; };
  const saved = store.get("last", null);
  let startSec = P.s != null ? +P.s : P.p ? secOfPage(+P.p) : saved && saved.n === l.n ? saved.sec : -1;
  requestAnimationFrame(() => {
    guide.style.scrollBehavior = "auto";
    const firstQ = q && P.s == null && !P.p ? $("mark.q", body) : null;
    if (firstQ) guide.scrollTop = firstQ.getBoundingClientRect().top - guide.getBoundingClientRect().top - 140;
    else if (startSec >= 0 && heads[startSec]) guide.scrollTop = heads[startSec].offsetTop - padTop();
    guide.style.scrollBehavior = "";
    onScroll();
    if (P.p) { clearTimeout(t); cur = 0; go(+P.p, true); figs[+P.p - 1]?.classList.add("flash"); }
    else if (startSec >= 0 && heads[startSec]) { clearTimeout(t); go(range(startSec)[0], true); }
  });

  if (!WEB) $("#follow").onclick = e => { const v = !store.get("follow", true); store.set("follow", v); e.currentTarget.setAttribute("aria-checked", v); };
  $("#textonly").onclick = () => { store.set("textonly", !store.get("textonly", false)); route(); };
  $("#mark").onclick = () => {
    const s = readSet(); s.has(l.n) ? s.delete(l.n) : s.add(l.n); store.set("read", [...s]);
    if (s.has(l.n) && next) location.hash = `#/l/${next.n}`; else route();
  };
  // drag the divider. Pointer capture keeps the drag alive over the PDF iframe, and the guide keeps >= 360px
  const drag = $("#drag");
  drag.onpointerdown = e => {
    e.preventDefault(); try { drag.setPointerCapture(e.pointerId); } catch {} root.classList.add("dragging");
    const mv = ev => {
      const max = Math.min(80, 100 * (innerWidth - 360) / innerWidth);
      const v = Math.max(25, Math.min(max, 100 * ev.clientX / innerWidth));
      root.style.setProperty("--split", v + "%"); store.set("split", v);
    };
    const up = () => {
      drag.removeEventListener("pointermove", mv); drag.removeEventListener("pointerup", up); drag.removeEventListener("pointercancel", up);
      root.classList.remove("dragging"); renderToc(); onScroll();
    };
    drag.addEventListener("pointermove", mv); drag.addEventListener("pointerup", up); drag.addEventListener("pointercancel", up);
  };
}
// highlight a quote that may span several text nodes (e.g. across a wrapped term)
function markQuote(root, quote, id) {
  const nodes = textNodes(root, ".notes,.chip");
  let full = ""; const map = [];
  for (const tn of nodes) { map.push([tn, full.length]); full += tn.nodeValue; }
  const m = new RegExp(quote.trim().split(/\s+/).map(reEsc).join("\\s*")).exec(full); if (!m) return;
  const at = m.index, end = at + m[0].length;
  for (const [tn, off] of map) {
    const a = Math.max(at, off), b = Math.min(end, off + tn.nodeValue.length);
    if (a >= b) continue;
    const r = document.createRange(); r.setStart(tn, a - off); r.setEnd(tn, b - off);
    const mk = document.createElement("mark"); mk.className = "cm"; mk.dataset.id = id; r.surroundContents(mk);
  }
}
function relatedConcepts(l) {
  const cs = C.map(c => ({ c, e: c.lecs.find(x => x[0] === l.n) })).filter(x => x.e).sort((a, b) => b.e[1] - a.e[1]);
  if (!cs.length) return "";
  return `<div class="related"><h3>延伸概念（${cs.length}）</h3>${cs.map(({ c, e }) =>
    `<a href="#/c/${c.slug}">${esc(ctitle(c))}${c.zh ? "" : ' <span class="badge">英文</span>'}<small>${esc(c.zh?.question || c.question_en)}${e[2].length ? ` · 從投影片 ${e[2][0]} 頁起` : ""}</small></a>`).join("")}</div>`;
}
function related(l) {
  const mine = new Set(T.filter(t => t.secs.some(s => s[0] === l.n)).map(t => t.k));
  const scores = L.filter(x => x !== l).map(x => {
    const shared = T.filter(t => mine.has(t.k) && t.secs.some(s => s[0] === x.n));
    return { x, shared };
  }).filter(e => e.shared.length).sort((a, b) => b.shared.length - a.shared.length).slice(0, 4);
  if (!scores.length) return "";
  return `<div class="related"><h3>相關的 Lecture（共享的詞彙）</h3>${scores.map(({ x, shared }) =>
    `<a href="#/l/${x.n}">Lecture ${lnum(x.n)}：${esc(short(x))}<small>${shared.slice(0, 5).map(t => esc(t.en)).join("、")}${shared.length > 5 ? ` 等 ${shared.length} 個` : ""}</small></a>`).join("")}</div>`;
}

/* ================= search ================= */
let SECIDX = null, SLIDES_LOADING = null;
function secIndex() {
  if (SECIDX) return SECIDX;
  SECIDX = [];
  for (const l of L) {
    const d = document.createElement("div"); d.innerHTML = l.html;
    let k = -1, buf = [];
    const flush = () => { if (k >= 0) SECIDX.push({ n: l.n, i: k, title: l.secs[k].title, text: buf.join(" ").replace(/\s+/g, " ") }); buf = []; };
    for (const c of d.children) { if (c.tagName === "H2") { flush(); k++; } else buf.push(c.textContent); }
    flush();
  }
  return SECIDX;
}
function loadSlides() {
  if (WEB) { window.SLIDETEXT = {}; return Promise.resolve(); }
  return SLIDES_LOADING ??= new Promise(r => { const s = document.createElement("script"); s.src = "slidetext.js"; s.onload = r; document.head.appendChild(s); });
}
function snippet(text, q, w = 60) {
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return esc(text.slice(0, w * 2));
  const a = Math.max(0, i - w), b = Math.min(text.length, i + q.length + w);
  return (a ? "…" : "") + esc(text.slice(a, i)) + `<mark>${esc(text.slice(i, i + q.length))}</mark>` + esc(text.slice(i + q.length, b)) + (b < text.length ? "…" : "");
}
function openSearch(initial = "") {
  if ($(".overlay")) return;
  const ov = document.createElement("div"); ov.className = "overlay";
  ov.innerHTML = `<div class="sbox"><input placeholder="搜尋中文導讀、投影片原文、詞彙（例如：RAG、記憶、reward hacking）" value="${esc(initial)}"><div class="sres"><div class="empty">輸入關鍵字。↑↓ 選擇，Enter 開啟，Esc 關閉。</div></div></div>`;
  document.body.appendChild(ov);
  const inp = $("input", ov), res = $(".sres", ov);
  const close = () => ov.remove();
  ov.onclick = e => { if (e.target === ov) close(); };
  let sel = 0, tmr;
  const run = async () => {
    const q = inp.value.trim(); store.set("lastq", q);
    if (!q) { res.innerHTML = `<div class="empty">輸入關鍵字。↑↓ 選擇，Enter 開啟，Esc 關閉。</div>`; return; }
    const ql = q.toLowerCase(), enc = encodeURIComponent(q);
    const terms = T.filter(t => [t.en, t.alias, t.zh, tdef(t), ...t.defs.map(d => d.def)].some(s => s && s.toLowerCase().includes(ql))).slice(0, 6);
    const cons = C.filter(c => [c.en_title, c.question_en, c.zh?.title, c.zh?.question].some(s => s && s.toLowerCase().includes(ql))).slice(0, 6);
    const secs = secIndex().filter(s => (s.title + " " + s.text).toLowerCase().includes(ql)).slice(0, 25);
    await loadSlides();
    const slides = [];
    for (const l of L) (window.SLIDETEXT[l.n] || []).forEach((tx, i) => { if (tx.toLowerCase().includes(ql)) slides.push({ n: l.n, p: i + 1, tx }); });
    if (inp.value.trim() !== q) return;
    let h = "";
    if (terms.length) h += `<h5>詞彙</h5>` + terms.map(t => `<a href="#/terms?t=${t.k}"><span class="tag">詞彙</span>${esc(t.en)} ${t.zh ? `· ${esc(t.zh)}` : ""}<small>${snippet(tdef(t), q, 50)}</small></a>`).join("");
    if (cons.length) h += `<h5>概念</h5>` + cons.map(c => `<a href="#/c/${c.slug}"><span class="tag">概念</span>${esc(ctitle(c))}<small>${esc(c.zh?.question || c.question_en)}</small></a>`).join("");
    if (secs.length) h += `<h5>中文導讀 · ${secs.length}${secs.length === 25 ? "+" : ""} 段</h5>` + secs.map(s => `<a href="#/l/${s.n}?s=${s.i}&q=${enc}"><span class="tag">Lecture ${lnum(s.n)}</span>${esc(s.title)}<small>${snippet(s.text, q)}</small></a>`).join("");
    if (slides.length) h += `<h5>投影片原文 · ${slides.length} 頁</h5>` + slides.slice(0, 30).map(s => `<a class="slidehit" href="#/l/${s.n}?p=${s.p}&q=${enc}"><img loading="lazy" src="img/lecture${s.n}/p-${s.p}.jpg"><span><span class="tag">Lecture ${lnum(s.n)} · 第 ${s.p} 頁</span><small>${snippet(s.tx, q, 70)}</small></span></a>`).join("");
    res.innerHTML = h || `<div class="empty">找不到「${esc(q)}」</div>`;
    sel = 0; hl();
  };
  const items = () => $$("a", res);
  const hl = () => items().forEach((a, i) => a.classList.toggle("sel", i === sel));
  inp.oninput = () => { clearTimeout(tmr); tmr = setTimeout(run, 120); };
  inp.onkeydown = e => {
    const it = items();
    if (e.key === "Escape") close();
    else if (e.key === "ArrowDown") { e.preventDefault(); sel = Math.min(it.length - 1, sel + 1); hl(); it[sel]?.scrollIntoView({ block: "nearest" }); }
    else if (e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(0, sel - 1); hl(); it[sel]?.scrollIntoView({ block: "nearest" }); }
    else if (e.key === "Enter" && it[sel]) { location.hash = it[sel].getAttribute("href"); close(); }
  };
  res.onclick = e => { if (e.target.closest("a")) close(); };
  inp.focus(); inp.select(); if (initial) run();
}
addEventListener("keydown", e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openSearch(store.get("lastq", "")); }
  else if (e.key === "/" && !e.target.closest("input,textarea")) { e.preventDefault(); openSearch(); }
});

/* ================= glossary ================= */
function glossary(sel) {
  document.title = "詞彙表 · CS 329Z";
  const mode = store.get("gsort", "az");
  app.innerHTML = sitenav("terms") + `<div class="page"><h1>詞彙表</h1>
  <p class="sub">課程裡的 ${T.length} 個關鍵詞（中文導讀標出的詞，加上社群 wiki 詞彙表），每個都有白話解釋。看不懂的詞先查這裡：點 Lecture 標籤會帶你到出現它的那一段，點投影片頁碼會直接翻到那頁。讀導讀時，虛線底的詞點一下也會跳出解釋。</p>
  <div class="gtools"><input id="gq" placeholder="篩選詞彙（英文、中文或解釋內容）">
    <button data-s="az" class="${mode === "az" ? "on" : ""}">A–Z</button><button data-s="lec" class="${mode === "lec" ? "on" : ""}">依 Lecture</button><button data-s="freq" class="${mode === "freq" ? "on" : ""}">跨最多 Lecture</button></div>
  <div id="gl"></div></div>`;
  const draw = () => {
    const q = $("#gq").value.trim().toLowerCase(), mode = store.get("gsort", "az");
    let ts = T.filter(t => !q || [t.en, t.alias, t.zh, tdef(t), ...t.defs.map(d => d.def)].some(s => s && s.toLowerCase().includes(q)));
    const homeN = t => t.defs[0]?.n || termLectures(t)[0]?.n || "99";
    if (mode === "lec") ts = [...ts].sort((a, b) => homeN(a).localeCompare(homeN(b)) || (a.defs[0]?.sec ?? 99) - (b.defs[0]?.sec ?? 99));
    if (mode === "freq") ts = [...ts].sort((a, b) => termLectures(b).length - termLectures(a).length || b.slides.length - a.slides.length);
    let h = "", group = null;
    if (mode === "az" && !q) h += `<div class="letters">${[...new Set(ts.map(t => t.en[0].toUpperCase()))].map(c => `<a href="#" data-l="${c}">${c}</a>`).join("")}</div>`;
    for (const t of ts) {
      const g = mode === "az" ? t.en[0].toUpperCase() : mode === "lec" ? homeN(t) : null;
      if (g !== group && mode === "lec") h += `<div class="unit" style="margin:26px 0 0"><h2>${byN(g) ? `Lecture ${lnum(g)}：${esc(short(byN(g)))}` : "其他"}</h2></div>`;
      const anchor = g !== group && mode === "az" ? ` data-letter="${g}"` : "";
      group = g;
      const ls = termLectures(t), home = t.defs[0] || {};
      const slidesBy = {}; for (const [n, p] of t.slides) (slidesBy[n] ??= []).push(p);
      h += `<div class="tcard" id="t-${t.k}"${anchor}><h3>${esc(t.en)}${t.alias ? ` <small>${esc(t.alias)}</small>` : ""}${t.zh ? `<small>${esc(t.zh)}</small>` : ""}</h3>
        ${t.defs.map(d => `<p>${esc(d.def)}</p><div class="src">定義於 <a href="#/l/${d.n}?s=${d.sec}">Lecture ${lnum(d.n)}〈${esc(byN(d.n).secs[d.sec]?.title || "")}〉</a></div>`).join("")}
        ${t.wiki ? `<div class="wikidef"><span class="badge">wiki 詞彙表 · ${esc(t.wiki.group)}</span>${t.wiki.def ? esc(t.wiki.def) : `<span lang="en">${esc(t.wiki.def_en)}</span>`}</div>` : ""}
        ${(t.concepts || []).length ? `<div class="chips"><span class="src">相關概念：</span>${t.concepts.filter(c => conBySlug[c]).map(c => `<a class="con" href="#/c/${c}">${esc(ctitle(conBySlug[c]))}</a>`).join("")}</div>` : ""}
        <div class="chips">${ls.map(e => `<a class="${e.n === home.n ? "home" : ""}" href="#/l/${e.n}?s=${e.first}&q=${encodeURIComponent(t.en)}" title="${e.secs} 個段落提到">Lecture ${lnum(e.n)} · ${esc(short(byN(e.n)))}</a>`).join("")}</div>
        ${t.slides.length ? `<details><summary>投影片原文提到 ${t.slides.length} 頁</summary>${Object.entries(slidesBy).map(([n, ps]) => `<div>Lecture ${lnum(n)}：${ps.map(p => `<a href="#/l/${n}?p=${p}&q=${encodeURIComponent(t.en)}">p.${p}</a>`).join("")}</div>`).join("")}</details>` : ""}
      </div>`;
    }
    $("#gl").innerHTML = h || `<p class="sub">沒有符合的詞彙。</p>`;
    $$(".letters a").forEach(a => a.onclick = e => { e.preventDefault(); $(`[data-letter="${a.dataset.l}"]`)?.scrollIntoView({ behavior: "smooth" }); });
  };
  $("#gq").oninput = draw;
  $$(".gtools button").forEach(b => b.onclick = () => { store.set("gsort", b.dataset.s); $$(".gtools button").forEach(x => x.classList.toggle("on", x === b)); draw(); });
  draw();
  if (sel) requestAnimationFrame(() => { const c = $("#t-" + sel); if (c) { c.scrollIntoView({ block: "start" }); c.classList.add("flash"); } });
}

/* ================= knowledge graph ================= */
function graph() {
  document.title = "知識圖譜 · CS 329Z";
  const minL = store.get("gmin", 2), showCon = store.get("gcon", true), showTerm = store.get("gterm", false);
  app.innerHTML = sitenav("graph") + `<div class="graphpage"><svg id="g"></svg><div class="side" id="side"></div></div>`;
  const svg = $("#g"), side = $("#side");
  const nodes = [], links = [], idx = {};
  L.forEach((l, i) => { const a = 2 * Math.PI * i / L.length; idx["L" + l.n] = nodes.push({ id: "L" + l.n, lec: l, x: 600 * Math.cos(a), y: 600 * Math.sin(a), r: 13 }) - 1; });
  const near = ns => ({ x: ns.reduce((s, p) => s + p.x, 0) / ns.length + Math.random() * 40 - 20, y: ns.reduce((s, p) => s + p.y, 0) / ns.length + Math.random() * 40 - 20 });
  if (showCon) for (const c of C) {
    const ps = c.lecs.map(e => nodes[idx["L" + e[0]]]).filter(Boolean); if (!ps.length) continue;
    const n = { id: "C" + c.slug, con: c, ...near(ps), r: 5 + Math.min(5, c.lecs.length) };
    idx[n.id] = nodes.push(n) - 1;
    for (const e of c.lecs) links.push({ s: idx[n.id], t: idx["L" + e[0]], w: Math.min(6, e[1]) * 0.5 });
  }
  if (showCon) for (const c of C) for (const o of c.links) if (idx["C" + o] != null && c.slug < o) links.push({ s: idx["C" + c.slug], t: idx["C" + o], w: 0.5, cc: true });
  if (showTerm) for (const t of T) {
    const ls = termLectures(t); if (ls.length < minL) continue;
    const tgt = [...ls.map(e => idx["L" + e.n]), ...(showCon ? (t.concepts || []).map(c => idx["C" + c]) : [])].filter(v => v != null);
    const n = { id: "T" + t.k, term: t, ...near(tgt.map(i => nodes[i])), r: 3 + Math.min(4, ls.length) };
    idx[n.id] = nodes.push(n) - 1;
    for (const e of ls) links.push({ s: idx[n.id], t: idx["L" + e.n], w: Math.max(0.4, e.secs * 0.4) });
    if (showCon) for (const c of t.concepts || []) if (idx["C" + c] != null) links.push({ s: idx[n.id], t: idx["C" + c], w: 0.4 });
  }
  // force layout (repulsion + springs + collision)
  const N = nodes.length;
  for (let it = 0; it < 700; it++) {
    const alpha = Math.max(0.02, 1 - it / 600);
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
      const a = nodes[i], b = nodes[j]; let dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy + 0.01;
      const f = (a.lec && b.lec ? 90000 : a.lec || b.lec ? 12000 : 7000) / d2 * alpha, d = Math.sqrt(d2);
      a.x += dx / d * f; a.y += dy / d * f; b.x -= dx / d * f; b.y -= dy / d * f;
    }
    for (const k of links) {
      const a = nodes[k.s], b = nodes[k.t], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      const f = (d - 130) * 0.03 * alpha;
      a.x += dx / d * f * 1.7; a.y += dy / d * f * 1.7; b.x -= dx / d * f * 0.3; b.y -= dy / d * f * 0.3;
    }
    for (const n of nodes) { n.x *= 1 - 0.004 * alpha; n.y *= 1 - 0.004 * alpha; }
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {   // keep circles + a label gap apart
      const a = nodes[i], b = nodes[j], dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy) || 0.1;
      const min = a.r + b.r + (a.lec || b.lec ? 40 : 18);
      if (d < min) { const m = (min - d) / 2; a.x += dx / d * m; a.y += dy / d * m; b.x -= dx / d * m; b.y -= dy / d * m; }
    }
  }
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent && parent.appendChild(e); return e; };
  const gAll = el("g", {}, svg), gL = el("g", {}, gAll), gN = el("g", {}, gAll);
  const lineEls = links.map(k => el("line", { class: "gl" + (k.cc ? " cc" : ""), "stroke-width": Math.min(4, 0.6 + k.w * 0.5) }, gL));
  const nodeEls = nodes.map((n, i) => {
    const g = el("g", { class: "gn " + (n.lec ? "lec" : n.con ? "con" : "term") }, gN);
    const c = el("circle", { r: n.r }, g);
    if (n.lec) c.style.fill = UNITCOLOR(n.lec.unit);
    const tx = el("text", { x: n.r + 4, y: 4 }, g);
    tx.textContent = n.lec ? `${lnum(n.lec.n)} ${short(n.lec)}` : n.con ? ctitle(n.con) : n.term.en;
    g.addEventListener("mouseenter", () => focus(i)); g.addEventListener("mouseleave", () => focus(-1));
    g.addEventListener("mousedown", e => { e.stopPropagation(); dragNode = i; moved = false; });
    g.addEventListener("click", () => { if (!moved) show(i); });
    return g;
  });
  const adj = nodes.map(() => new Set());
  links.forEach((k, i) => { adj[k.s].add(i); adj[k.t].add(i); });
  const place = () => {
    nodes.forEach((n, i) => nodeEls[i].setAttribute("transform", `translate(${n.x},${n.y})`));
    links.forEach((k, i) => { const a = nodes[k.s], b = nodes[k.t]; Object.entries({ x1: a.x, y1: a.y, x2: b.x, y2: b.y }).forEach(([k2, v]) => lineEls[i].setAttribute(k2, v)); });
  };
  let pinned = -1;
  const focus = i => {
    if (i < 0) i = pinned;
    svg.classList.toggle("focus", i >= 0);
    $$(".hot", svg).forEach(e => e.classList.remove("hot"));
    if (i < 0) return;
    nodeEls[i].classList.add("hot");
    for (const li of adj[i]) { lineEls[li].classList.add("hot"); nodeEls[links[li].s].classList.add("hot"); nodeEls[links[li].t].classList.add("hot"); }
  };
  const show = i => {
    pinned = i; focus(i);
    const n = nodes[i];
    if (n.con) {
      const c = n.con;
      side.innerHTML = `<div class="hint">${esc(c.topic)} · 概念</div><h3>${esc(ctitle(c))}</h3><p>${esc(c.zh?.question || c.question_en)}</p><a class="go" href="#/c/${c.slug}">閱讀這個概念 →</a>
        <p class="hint" style="margin-top:16px">對應的 Lecture</p><ul>${c.lecs.map(([n2, w, ps]) => `<li><a href="#/l/${n2}${ps.length ? `?p=${ps[0]}` : ""}">Lecture ${lnum(n2)} · ${esc(short(byN(n2)))}</a></li>`).join("")}</ul>
        ${c.links.filter(x => idx["C" + x] != null).length ? `<p class="hint">相連的概念</p><ul>${c.links.filter(x => idx["C" + x] != null).map(x => `<li><a href="#" data-t="${idx["C" + x]}">${esc(ctitle(conBySlug[x]))}</a></li>`).join("")}</ul>` : ""}`;
    } else if (n.lec) {
      const l = n.lec, cs = [...adj[i]].map(li => nodes[links[li].s]).filter(x => x.con).map(x => x.con);
      const ts = [...adj[i]].map(li => nodes[links[li].s].term).filter(Boolean).sort((a, b) => a.en.localeCompare(b.en));
      side.innerHTML = `<div class="hint">${esc(l.unit)}</div><h3>${esc(l.title)}</h3><p>${esc(l.takeaway)}</p><a class="go" href="#/l/${l.n}">開始讀 →</a>
        ${cs.length ? `<p class="hint" style="margin-top:16px">延伸概念（${cs.length}）</p><ul>${cs.map(c => `<li><a href="#" data-t="${idx["C" + c.slug]}">${esc(ctitle(c))}</a></li>`).join("")}</ul>` : ""}
        ${ts.length ? `<p class="hint">相關詞彙（${ts.length}）</p><ul>` : "<ul>"}${ts.map(t => `<li><a href="#" data-t="${idx["T" + t.k]}">${esc(t.en)}</a>${t.zh ? ` <span class="hint">${esc(t.zh)}</span>` : ""}</li>`).join("")}</ul>`;
    } else {
      const t = n.term, ls = termLectures(t);
      side.innerHTML = `<div class="hint">詞彙</div><h3>${esc(t.en)}</h3>${t.zh ? `<div class="hint">${esc(t.zh)}</div>` : ""}<p>${esc(tdef(t))}</p>
        <p class="hint">出現在 ${ls.length} 個 Lecture：</p><ul>${ls.map(e => `<li><a href="#/l/${e.n}?s=${e.first}&q=${encodeURIComponent(t.en)}">Lecture ${lnum(e.n)} · ${esc(short(byN(e.n)))}</a> <span class="hint">${e.secs} 段</span></li>`).join("")}</ul>
        <a href="#/terms?t=${t.k}">在詞彙表查看 →</a>`;
    }
    $$("[data-t]", side).forEach(a => a.onclick = e => { e.preventDefault(); show(+a.dataset.t); });
  };
  side.innerHTML = `<h3>知識圖譜</h3><p class="hint">大圓點是 Lecture（顏色代表單元），空心圓是概念頁，灰色小點是詞彙。實線代表「概念或詞彙用到這個 Lecture」，虛線代表概念之間互相引用。關係越多的點在圖上越靠近。</p>
    <div class="legend">${U.map(u => `<span><i style="background:${UNITCOLOR(u)}"></i>${esc(u)}</span>`).join("")}</div>
    <p class="hint">滑過任一點會亮出它的連線和名稱，點一下看詳細內容。滾輪放大後會顯示所有名稱；拖曳空白處平移，也可以拖動節點。</p>
    <label class="hint" style="display:block"><input type="checkbox" id="gcon" ${showCon ? "checked" : ""}> 顯示概念（${C.length}）</label>
    <label class="hint" style="display:block"><input type="checkbox" id="gterm" ${showTerm ? "checked" : ""}> 顯示詞彙</label>
    <label class="hint" style="display:block;margin-left:20px"><input type="checkbox" id="gall" ${minL === 1 ? "checked" : ""} ${showTerm ? "" : "disabled"}> 包含只出現在單一 Lecture 的詞彙</label>`;
  $("#gall").onchange = e => { store.set("gmin", e.target.checked ? 1 : 2); graph(); };
  $("#gcon").onchange = e => { store.set("gcon", e.target.checked); graph(); };
  $("#gterm").onchange = e => { store.set("gterm", e.target.checked); graph(); };
  place();
  // pan / zoom / drag
  const xs = nodes.map(n => n.x), ys = nodes.map(n => n.y);
  let vb = { x: Math.min(...xs) - 120, y: Math.min(...ys) - 40, w: Math.max(...xs) - Math.min(...xs) + 280, h: Math.max(...ys) - Math.min(...ys) + 80 };
  const vb0 = vb.w;
  const setVB = () => { svg.setAttribute("viewBox", `${vb.x} ${vb.y} ${vb.w} ${vb.h}`); svg.classList.toggle("zoomed", vb.w < vb0 * 0.55); };
  setVB();
  const toSvg = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  svg.addEventListener("wheel", e => { e.preventDefault(); const p = toSvg(e), k = Math.exp(e.deltaY * 0.0015); vb = { x: p.x - (p.x - vb.x) * k, y: p.y - (p.y - vb.y) * k, w: vb.w * k, h: vb.h * k }; setVB(); }, { passive: false });
  let dragNode = -1, pan = null, moved = false;
  svg.addEventListener("mousedown", e => { if (dragNode < 0) pan = { x: e.clientX, y: e.clientY, vb: { ...vb } }; });
  const mm = e => {
    if (dragNode >= 0) { const p = toSvg(e); nodes[dragNode].x = p.x; nodes[dragNode].y = p.y; moved = true; place(); }
    else if (pan) { const s = vb.w / svg.clientWidth; vb = { ...pan.vb, x: pan.vb.x - (e.clientX - pan.x) * s, y: pan.vb.y - (e.clientY - pan.y) * s }; setVB(); }
  };
  const mu = () => { dragNode = -1; pan = null; };
  addEventListener("mousemove", mm); addEventListener("mouseup", mu);
  svg.addEventListener("click", e => { if (e.target === svg) { pinned = -1; focus(-1); } });
  cleanup = () => { removeEventListener("mousemove", mm); removeEventListener("mouseup", mu); };
}

/* ================= concepts ================= */
function conLecChips(c) {
  return c.lecs.map(([n, w, ps]) => `<a href="#/l/${n}${ps.length ? `?p=${ps[0]}` : ""}">Lecture ${lnum(n)} · ${esc(short(byN(n)))}${ps.length ? ` · p.${ps[0]}` : ""}</a>`).join("");
}
function conceptsPage() {
  document.title = "概念 · CS 329Z";
  const ORDER_T = ["模型基礎與推論", "上下文與記憶", "檢索與依據", "工作流程與編排", "工具與執行邊界", "評估與可靠度", "學習與最佳化", "多代理人協作", "安全與資安"];
  const topics = [...new Set(C.map(c => c.topic))].sort((a, b) => (ORDER_T.indexOf(a) + 99) % 99 - (ORDER_T.indexOf(b) + 99) % 99);
  const zhN = C.filter(c => c.zh).length;
  app.innerHTML = sitenav("concepts") + `<div class="page"><h1>概念</h1>
  <p class="sub">${C.length} 篇概念解說，改寫自 CS 329Z 社群 wiki。每篇從一個問題出發，把好幾個 Lecture 的內容串起來，並標出對應的投影片頁碼。${zhN < C.length ? `（${C.length - zhN} 篇尚未翻譯）` : ""}</p>
  ${topics.map(tp => `<section class="unit"><h2>${esc(tp)}</h2>${C.filter(c => c.topic === tp).map(c => `<a class="ccard" href="#/c/${c.slug}">
    <h3>${esc(ctitle(c))}${c.zh ? "" : ' <span class="badge">英文</span>'}</h3>
    <p>${esc(c.zh?.question || c.question_en)}</p>
    <div class="meta">${c.lecs.map(x => `Lecture ${lnum(x[0])}`).join("、")}</div></a>`).join("")}</section>`).join("")}</div>`;
}
// list items that open with a bold lead ("**從模型開始。** …") get the lead on its own line
function leadItems(root) {
  if (!root) return;
  for (const li of $$("li", root)) {
    if (li.classList.contains("case")) continue;
    let st = li.firstChild;
    while (st && st.nodeType === 3 && !st.nodeValue.trim()) st = st.nextSibling;
    if (st && st.nodeName === "P") { li.classList.add("loose"); st = st.firstChild; }
    if (!st || st.nodeName !== "STRONG") continue;
    st.textContent = st.textContent.replace(/[。：:．.]\s*$/, "");
    const t = st.nextSibling;
    if (t && t.nodeType === 3) t.nodeValue = t.nodeValue.replace(/^\s*[：:]?\s*/, "");
    st.classList.add("lead"); li.classList.add("step");
  }
}
function conceptPage(slug) {
  const c = conBySlug[slug]; if (!c) return (location.hash = "#/concepts");
  document.title = ctitle(c) + " · CS 329Z";
  const terms = T.filter(t => (t.concepts || []).includes(slug));
  const linked = c.links.filter(x => conBySlug[x]), backs = C.filter(x => x.links.includes(slug) && !c.links.includes(x.slug));
  app.innerHTML = sitenav("concepts") + `<div class="page concept"><div class="kicker">${esc(c.topic)} · 概念</div>
  <h1>${esc(ctitle(c))}</h1><p class="en">${esc(c.en_title)}</p>
  <div class="takeaway"><b>這頁回答的問題</b>${esc(c.zh?.question || c.question_en)}</div>
  <div class="tcard" style="border:0;padding:0 0 10px"><div class="src">對應的 Lecture 與投影片</div><div class="chips">${conLecChips(c)}</div></div>
  ${c.zh ? `<article class="cbody">${c.zh.html}</article>` : `<div class="untrans"><b>這篇還沒翻成中文。</b><br><a href="${c.src}" target="_blank">閱讀英文原文 ↗</a></div>`}
  ${terms.length ? `<div class="related"><h3>相關詞彙</h3><div class="chips">${terms.map(t => `<a href="#/terms?t=${t.k}">${esc(t.en)}${t.zh ? ` · ${esc(t.zh)}` : ""}</a>`).join("")}</div></div>` : ""}
  ${linked.length || backs.length ? `<div class="related"><h3>相連的概念</h3>${[...linked, ...backs].map(x => { const o = conBySlug[x] || x; return `<a href="#/c/${o.slug}">${esc(ctitle(o))}${o.zh ? "" : ' <span class="badge">英文</span>'}<small>${esc(o.zh?.question || o.question_en)}</small></a>`; }).join("")}</div>` : ""}
  <p class="src" style="margin-top:30px">來源：<a href="${c.src}" target="_blank">英文原文 ↗</a></p>${CREDIT}</div>`;
  leadItems($(".cbody"));
}

/* ================= how to study ================= */
const REPO = "https://github.com/bohr109/cs329z-learning-notes";
const CREDIT = `<dl class="credit">
  <div><dt>內容</dt><dd>源自 <a href="${REPO}" target="_blank" rel="noopener">bohr109/cs329z-learning-notes</a> 社群 wiki，採 CC BY 4.0 授權</dd></div>
  <div><dt>改編</dt><dd>中文導讀、翻譯與排版</dd></div>
  <div><dt>投影片</dt><dd>版權屬 Stanford CS 329Z 課程</dd></div>
</dl>`;
const PROMPTS = [
  ["讀一個 Lecture", `Help me study a CS 329Z lecture from this repo. Ask which lecture if I haven't chosen one. If I have a progress file from an earlier session, read it first to see where I left off. Then read INDEX.md and that lecture note; open related concept or field-note pages only when they help answer a question or develop the current topic. Before teaching, confirm you can open the lecture's slide PDF by reporting its page count and the title of one slide the note cites, without summarizing its content; if you cannot, tell me what you observed: no slide PDF listed on the course page, a download that failed, or a downloaded PDF you could not read or render. Name the missing tool when the error identifies it. Then ask what I already know and give me a short roadmap. If I am continuing from a progress file, briefly review the topics it lists as covered against the note and slides before the first exercise, and point out anything in the file they do not support. Teach one concept at a time and check my understanding with examples. Cite the notes and slides when accessible, distinguish course material from field notes, and say when a source is unavailable. If a slide's text extraction is sparse, first check whether the slide's content is presented as an image; if so, render the page as an image and read it before concluding it has no answer. End with a brief recap and what to read next. If I keep a progress file, update it after each topic and with the recap. Once the lecture's closing reflection questions are answered, then list the session's questions, my answers, and the feedback given.`],
  ["從一個實際問題出發", `Help me explore [my question] using the question paths in STUDY_GUIDE.md. Ask about my goal and situation, explain one relevant concept, then read one field note with me. Distinguish observations from proposals and explain what the evidence supports. Ask me to apply the idea before giving feedback or introducing a contrasting case. Cite the pages you actually read.`],
];
function guidePage(g) {
  document.title = "怎麼讀 · CS 329Z";
  const zhLine = "\n\nPlease talk with me in Traditional Chinese (Taiwan).";
  app.innerHTML = sitenav("guide") + `<div class="page guidepage"><h1>怎麼讀</h1>
  <p class="sub">不用修過這門課，也不用做過代理人，知道什麼是 API 會有幫助。挑一個最符合你的方式開始；一次讀一步，懂的就跳過，卡住再回來。</p>
  <div class="ways">
    <a href="#/l/01"><span class="mono">01</span><b>照 Lecture 順序讀</b><span>第一次接觸代理人。從 Lecture 1 開始，左邊投影片、右邊導讀，一講一講往下。</span></a>
    <a href="#/guide?g=topic"><span class="mono">02</span><b>照主題讀</b><span>想先搞懂一件事：代理人怎麼運作、怎麼讓它更可靠、它知道什麼。三條短路線，各 1–2 小時。</span></a>
    <a href="#/guide?g=question"><span class="mono">03</span><b>從問題出發</b><span>正在做代理人、遇到具體問題：什麼時候該停、工具一直失敗怎麼辦…十個問題，各附真實案例。</span></a>
    <a href="#/guide?g=ai"><span class="mono">04</span><b>讓 AI 助理帶你讀</b><span>用 Claude Code、Cursor 這類能讀檔案的助理打開 repo，它會先問你懂多少，再一步步教、出題考你。</span></a>
  </div>
  <div class="sg">${(window.STUDYGUIDE || "<p class=\"sub\">學習路線翻譯中…</p>").replace('<h2 id="照主題讀">', '<h2 id="topic">').replace('<h2 id="從問題出發">', '<h2 id="question">')}</div>
  <h2 id="ai" class="sgh">讓 AI 助理帶你讀</h2>
  <ol class="steps">
    <li><b>把 repo 抓到電腦上。</b><pre><code>git clone ${REPO}.git
cd cs329z-learning-notes</code></pre></li>
    <li><b>用能讀檔案的 AI 助理打開這個資料夾。</b>例如在資料夾裡執行 <code>claude</code>（Claude Code），或用 Cursor 開啟。只能上傳檔案的聊天助理也可以，但要先確認它真的讀到檔案。</li>
    <li><b>學習時關掉「建議下一句」。</b>這樣你的回答才是自己想的。Claude Code 在 <code>/config</code> 關掉 <b>Prompt suggestions</b>。</li>
    <li><b>貼上下面的提示詞。</b>原文是英文，最後一行請它用中文跟你對話。</li>
  </ol>
  ${PROMPTS.map(([t, pr], i) => `<div class="prompt"><div class="ph"><b>${t}</b><button class="btn" data-copy="${i}">複製</button></div><pre>${esc(pr + zhLine)}</pre></div>`).join("")}
  <h3 class="sgh3">一次讀書會大概長這樣</h3>
  <ol class="steps small">
    <li>助理先問你已經懂什麼，列出這次的路線圖、完成標準和大概要花多久。</li>
    <li>它一次只講一個概念，接著出一個新例子要你套用。先用自己的話回答，再聽它回饋；答錯的地方，它會再換一兩個情境讓你練。</li>
    <li>每個說法都要標出依據：哪篇筆記、哪一頁投影片。實務筆記是個人經驗，不等於課程內容。</li>
    <li>結尾整理：你懂了什麼、還不確定什麼、下一篇讀哪裡。要分好幾次讀，就請它在 <code>local-notes/</code> 裡維護一份進度檔，每讀完一個主題就更新。</li>
  </ol>
  <p class="src">來源：<a href="${REPO}/blob/main/LEARN_WITH_AGENT.md" target="_blank">LEARN_WITH_AGENT.md</a>、<a href="${REPO}/blob/main/STUDY_GUIDE.md" target="_blank">STUDY_GUIDE.md</a>（CC BY 4.0）</p>${CREDIT}
  </div>`;
  // give each route / question its own block, and turn "標籤：" leads into labels
  const sg = $(".sg");
  for (const h of $$("h3", sg)) {
    const box = document.createElement("section"); box.className = "sgitem"; h.before(box);
    let n = h; const nodes = [];
    while (n && !(n !== h && /^H[23]$/.test(n.nodeName))) { nodes.push(n); n = n.nextElementSibling; }
    box.append(...nodes);
  }
  for (const para of $$("p", sg)) {
    const st = para.firstElementChild;
    if (!st || st.tagName !== "STRONG" || para.firstChild !== st || !/[：:]\s*$/.test(st.textContent)) continue;
    const label = st.textContent.replace(/[：:]\s*$/, "");
    st.remove(); para.firstChild && para.firstChild.nodeType === 3 && (para.firstChild.nodeValue = para.firstChild.nodeValue.replace(/^\s+/, ""));
    para.classList.add("lead");
    if (/動手|應該能|試試/.test(label)) para.classList.add("do");
    para.insertAdjacentHTML("afterbegin", `<span class="lbl">${esc(label)}</span>`);
  }
  for (const li of $$("li", sg)) {
    const a = li.firstElementChild;
    if (!a || a.tagName !== "A" || li.firstChild !== a) continue;
    const t = a.nextSibling;
    if (t && t.nodeType === 3) t.nodeValue = t.nodeValue.replace(/^\s*[：:]\s*/, "");
    li.classList.add("case");
  }
  leadItems(sg);
  $$("[data-copy]").forEach(b => b.onclick = async () => {
    await navigator.clipboard.writeText(PROMPTS[+b.dataset.copy][1] + zhLine.replace(/\\n/g, "\n"));
    b.textContent = "已複製"; setTimeout(() => b.textContent = "複製", 1500);
  });
  if (g) requestAnimationFrame(() => { const t = document.getElementById(g); if (t) t.scrollIntoView({ block: "start" }); });
}

/* ================= notes ================= */
function notesPage() {
  document.title = "我的筆記 · CS 329Z";
  const ns = notesAll();
  const byLec = L.map(l => ({ l, ns: ns.filter(x => x.n === l.n).sort((a, b) => a.sec - b.sec || a.ts - b.ts) })).filter(e => e.ns.length);
  app.innerHTML = sitenav("notes") + `<div class="page"><h1>我的筆記</h1>
  <p class="sub">在導讀裡選取任何文字，就會出現「💬 加註解」。筆記只存在這台電腦的瀏覽器裡，換瀏覽器或清除資料前請先匯出。</p>
  <div class="gtools"><button id="exmd">匯出 Markdown</button><button id="exjs">備份（JSON）</button><button id="imjs">從備份匯入</button><input type="file" id="imf" accept=".json" hidden></div>
  ${byLec.length ? byLec.map(({ l, ns }) => `<section class="nlec"><h2><a href="#/l/${l.n}" style="color:inherit;text-decoration:none">${esc(l.title)}</a></h2>${ns.map(nt =>
    `<div class="note"><a class="sec" href="#/l/${l.n}?s=${nt.sec}">〈${esc(l.secs[nt.sec]?.title || "")}〉</a>${nt.quote ? `<q>${esc(nt.quote)}</q>` : ""}${esc(nt.note).replace(/\n/g, "<br>")}<time>${new Date(nt.ts).toLocaleString("zh-TW")}</time></div>`).join("")}</section>`).join("")
    : `<p class="sub">還沒有筆記。打開任一個 Lecture，在導讀裡選取文字試試看。</p>`}</div>`;
  const dl = (name, text, type) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); };
  $("#exmd").onclick = () => dl("cs329z-notes.md", "# CS 329Z 筆記\n\n" + byLec.map(({ l, ns }) => `## ${l.title}\n\n` + ns.map(nt => `- **${l.secs[nt.sec]?.title || ""}**${nt.quote ? `\n  > ${nt.quote}` : ""}\n  ${nt.note.replace(/\n/g, "\n  ")}`).join("\n") + "\n").join("\n"), "text/markdown");
  $("#exjs").onclick = () => dl("cs329z-notes.json", JSON.stringify({ notes: notesAll(), read: store.get("read", []) }, null, 2), "application/json");
  $("#imjs").onclick = () => $("#imf").click();
  $("#imf").onchange = async e => {
    try {
      const d = JSON.parse(await e.target.files[0].text()), have = new Set(notesAll().map(x => x.id));
      store.set("notes", [...notesAll(), ...(d.notes || []).filter(x => !have.has(x.id))]);
      store.set("read", [...new Set([...store.get("read", []), ...(d.read || [])])]);
      notesPage();
    } catch { alert("無法讀取這個檔案"); }
  };
}

/* ================= router ================= */
let cleanup = null;
function routeParams() { const q = location.hash.split("?")[1] || ""; return Object.fromEntries(new URLSearchParams(q)); }
function route() {
  if (cleanup) { cleanup(); cleanup = null; }
  closePops(); $(".overlay")?.remove();
  const path = location.hash.split("?")[0], P = routeParams();
  let m;
  if ((m = path.match(/^#\/l\/(\d+)/))) reader(m[1], P.q);
  else if (path === "#/terms") glossary(P.t);
  else if (path === "#/graph") location.hash = "#/"; // graph hidden for now; graph() kept
  else if (path === "#/concepts") conceptsPage();
  else if (path === "#/guide") guidePage(P.g);
  else if ((m = path.match(/^#\/c\/([a-z0-9-]+)/))) { conceptPage(m[1]); m = null; }
  else if (path === "#/notes") notesPage();
  else home();
  if (!m) scrollTo(0, 0);
}
addEventListener("hashchange", route);
route();
