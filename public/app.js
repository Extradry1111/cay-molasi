"use strict";
const $ = (s, r = document) => r.querySelector(s);
const app = $("#app");
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const plural = (n, a, b, c) => { const d = n % 10, h = n % 100; return d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c; };
const ymd = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (n, from = new Date()) => { const d = new Date(from); d.setHours(12); d.setDate(d.getDate() + n); return d; };
const plain = (s) => s.replace(/[[\]]/g, "");
const inner = (s) => s.match(/\[(.+?)\]/)[1];
const mark = (s) => esc(s).replace("[", "<b>").replace("]", "</b>");
const hole = '<span class="gap" role="img" aria-label="пропуск"></span>';

/* ---------- память телефона ---------- */
const DEF = { n: 0, days: {}, cards: {}, own: [], times: ["08:00", "12:30", "19:30"], push: false };
let S = { ...DEF };
try { S = { ...DEF, ...JSON.parse(localStorage.getItem("cay") || "{}") }; } catch {}
const save = () => { try { localStorage.setItem("cay", JSON.stringify(S)); } catch {} };

const WORDS = new Map();
DAYS.forEach((d, i) => d.w.forEach((w) => WORDS.set(w[0], { tr: w[0], ru: w[1], ex: w[2], exr: w[3], lit: w[4], day: i })));
const word = (k) => WORDS.get(k) || S.own.find((o) => o.tr === k);
const GAPS = [1, 1, 3, 7, 16, 35];
function grade(k, good) {
  const c = S.cards[k] || { b: 0 };
  c.b = good ? Math.min(5, c.b + 1) : Math.max(1, c.b - 1);
  c.due = ymd(addDays(GAPS[c.b]));
  S.cards[k] = c; save();
}
const due = () => Object.keys(S.cards).filter((k) => word(k) && S.cards[k].due <= ymd()).sort((a, b) => S.cards[a].b - S.cards[b].b);
function streak() {
  let n = 0, i = S.days[ymd()] ? 0 : -1;
  while (S.days[ymd(addDays(i))]) { n++; i--; }
  return n;
}

/* ---------- звук ---------- */
const player = new Audio();
let playId = 0;
const hash = (t) => { let x = 2166136261; for (const b of new TextEncoder().encode(t)) x = Math.imul(x ^ b, 16777619) >>> 0; return x.toString(16).padStart(8, "0"); };
const src = (t) => `/a/${hash(t)}.mp3`;
function synth(t, slow) {
  return new Promise((r) => {
    if (!window.speechSynthesis) return r();
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t);
    u.lang = "tr-TR"; u.rate = slow ? .6 : .9; u.onend = u.onerror = () => r();
    const v = speechSynthesis.getVoices().find((x) => x.lang.replace("_", "-").startsWith("tr")); if (v) u.voice = v;
    speechSynthesis.speak(u);
  });
}
function hush() { playId++; player.pause(); window.speechSynthesis?.cancel(); document.querySelectorAll(".play.on").forEach((b) => b.classList.remove("on")); }
function one(t, slow, own) {
  if (own) return synth(t, slow);
  return new Promise((r) => {
    player.onended = () => r();
    player.onpause = () => { if (!player.ended) r(); };
    player.onerror = () => synth(t, slow).then(r);
    player.src = src(t);
    player.playbackRate = player.defaultPlaybackRate = slow ? .72 : 1;
    player.play().catch((e) => { if (e.name === "NotSupportedError") return; r(); });
  });
}
async function speak(list, { slow = false, btn = null, own = false } = {}) {
  hush();
  const id = playId;
  btn?.classList.add("on");
  for (const t of [].concat(list)) { await one(t, slow, own); if (id !== playId) return; if (Array.isArray(list)) await new Promise((r) => setTimeout(r, 280)); if (id !== playId) return; }
  btn?.classList.remove("on");
}
const ahead = (list) => list.forEach((t) => fetch(src(t)).catch(() => {}));

/* ---------- рисунки ---------- */
const svg = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const IC = {
  play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.6v14.8c0 .9 1 1.4 1.7.9l11-7.4c.7-.4.7-1.4 0-1.8l-11-7.4C8 3.200 7 3.700 7 4.600z"/></svg>',
  x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  tea: svg('<path d="M7 3h10c0 4-2.300 5-2.300 8S17 15 17 19H7c0-4 2.300-5 2.300-8S7 7 7 3zM4 21.500h16"/>'),
  list: svg('<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>'),
  word: svg('<path d="M4 5.500C6.500 4 9.500 4 12 6c2.500-2 5.500-2 8-.5V19c-2.500-1.500-5.500-1.500-8 .5-2.500-2-5.500-2-8-.5zM12 6v13"/>'),
  bell: svg('<path d="M6 10a6 6 0 0112 0c0 5 2 6 2 7H4c0-1 2-2 2-7zM10 20.500h4"/>'),
};
let gid = 0;
/** Стакан чая: fill от 0 до 1 */
function glass(fill, { steam = false, plate = true, cls = "glass" } = {}) {
  const id = "g" + gid++, y = 150 - 118 * fill;
  const shape = "M34 20C34 60 50 66 50 88S32 112 32 140q0 14 14 14h48q14 0 14-14C108 112 90 110 90 88S106 60 106 20z";
  return `<svg class="${cls}" viewBox="0 0 140 ${plate ? 186 : 162}" aria-hidden="true"><defs><clipPath id="${id}"><path d="${shape}"/></clipPath>
<linearGradient id="${id}t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9622b"/><stop offset="1" stop-color="#8e2411"/></linearGradient></defs>
${plate ? '<ellipse cx="70" cy="164" rx="66" ry="17" fill="#fff"/><ellipse cx="70" cy="164" rx="58" ry="13" fill="none" stroke="#b2381b" stroke-width="5" stroke-dasharray="9 7"/><ellipse cx="70" cy="161" rx="40" ry="8" fill="#dbe7ea"/>' : ""}
<path d="${shape}" fill="#fff" fill-opacity=".75"/><g clip-path="url(#${id})"><rect x="20" y="${y}" width="100" height="150" fill="url(#${id}t)"/>${fill ? `<ellipse cx="70" cy="${y}" rx="48" ry="5" fill="#ee8a4e"/>` : ""}</g>
<path d="${shape}" fill="none" stroke="#10233f" stroke-width="5" stroke-linejoin="round"/><path d="M44 32c1 18 8 28 11 38M44 138c0-9 4-16 8-22" stroke="#fff" stroke-opacity=".7" stroke-width="5" stroke-linecap="round" fill="none"/>
${steam ? '<g class="steam" stroke="#10233f" stroke-opacity=".4" stroke-width="4" stroke-linecap="round" fill="none"><path d="M58 12c-5-5 4-7 0-12M80 12c-5-5 4-7 0-12"/></g>' : ""}</svg>`;
}
const playBtn = (label = "Послушать") => `<button class="play" data-play>${`<span>${IC.play}</span>`}${label}</button>`;
const slowBtn = '<button class="play" data-slow style="padding-left:20px">Медленно</button>';

/* ---------- экраны ---------- */
let tab = "home";
const TABS = [["home", "Сегодня", IC.tea], ["list", "Уроки", IC.list], ["words", "Слова", IC.word], ["set", "Настройки", IC.bell]];
function go(t) {
  tab = t; hush();
  document.body.classList.remove("lesson");
  $("#tabs").innerHTML = TABS.map(([k, n, i]) => `<button data-t="${k}" ${k === t ? 'aria-current="page"' : ""}>${i}${n}</button>`).join("");
  ({ home, list, words, set: settings })[t]();
  scrollTo(0, 0);
}
$("#tabs").onclick = (e) => { const b = e.target.closest("[data-t]"); if (b) go(b.dataset.t); };

const lessonOf = (n) => DAYS[n % DAYS.length];
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const installed = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
let askInstall = null;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); askInstall = e; if (!document.body.classList.contains("lesson") && tab !== "words") go(tab); });

function installCard() {
  if (installed()) return "";
  if (isIOS) return `<section class="card"><h2>Сначала поставь на экран телефона</h2><p class="soft" style="margin-top:6px">Тогда будут приходить напоминания, а занятия сохранятся.</p>
    <ol><li>Открой эту страницу в Safari.</li><li>Нажми «Поделиться», квадрат со стрелкой вверх.</li><li>Выбери «На экран Домой», потом «Добавить».</li><li>Дальше открывай с иконки со стаканом чая.</li></ol></section>`;
  if (askInstall) return `<section class="card stack"><h2>Поставь на экран телефона</h2><button class="btn alt" data-install>Установить</button></section>`;
  return "";
}
function bindInstall() { const b = $("[data-install]"); if (b) b.onclick = async () => { const a = askInstall; askInstall = null; await a.prompt(); go(tab); }; }

function home() {
  const did = !!S.days[ymd()], d = lessonOf(S.n), st = streak(), rep = Object.keys(S.cards).filter(word).length;
  const mon = addDays(-((new Date().getDay() + 6) % 7));
  const week = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map((n, i) => { const k = ymd(addDays(i, mon)), on = !!S.days[k];
    return `<div class="${k === ymd() ? "now" : ""}">${glass(on ? 1 : 0, { plate: false, cls: "" })}${n}<span hidden>${on ? "занималась" : ""}</span></div>`; }).join("");
  app.innerHTML = `
  <section class="hero"><div><p class="when">${did ? "Завтра" : S.n ? "Чай на сегодня" : "Первый урок"}</p><h1 lang="tr">${esc(d.t)}</h1><p class="th">${esc(d.r)}</p></div>${glass(did ? 1 : .06, { steam: did })}</section>
  <div class="stack">
  ${did ? `<p style="font-size:20px"><b>На сегодня всё, чай выпит.</b> Хочется ещё, наливай второй стакан.</p>
    ${rep > 3 ? '<button class="btn" data-go="rep">Повторить слова, 5 минут</button>' : ""}<button class="btn alt" data-go="next">Открыть следующий урок</button>`
    : `<button class="btn" data-go="next">Начать, 7-10 минут</button>${rep > 3 ? '<button class="btn alt" data-go="rep">Только повторить слова</button>' : ""}`}
  ${installCard()}
  <section class="card"><div class="weekhead"><h2>Эта неделя</h2><span class="soft">${st ? `${st} ${plural(st, "день", "дня", "дней")} подряд` : ""}</span></div><div class="week">${week}</div></section>
  </div>`;
  app.onclick = (e) => { const b = e.target.closest("[data-go]"); if (b) b.dataset.go === "next" ? lesson(S.n) : practice(); };
  bindInstall();
}
function list() {
  app.innerHTML = `<h1>Уроки</h1><p class="soft" style="margin:8px 0 16px">Любой можно открыть заново или заранее.</p><section class="card" style="padding:8px 18px">${DAYS.map((d, i) =>
    `<button class="row ${i < S.n ? "done" : i === S.n % DAYS.length ? "cur" : ""}" data-i="${i}"><span class="n">${i + 1}</span><span><b lang="tr">${esc(d.t)}</b><br><span class="soft small">${esc(d.r)}</span></span><span class="soft small">${i < S.n ? "пройден" : ""}</span></button>`).join("")}</section>`;
  app.onclick = (e) => { const b = e.target.closest("[data-i]"); if (b) lesson(+b.dataset.i); };
}
let wordQ = "";
function words() {
  const all = Object.keys(S.cards).filter(word);
  app.innerHTML = `<h1>Мои слова</h1><p class="soft" style="margin:8px 0 16px">${all.length ? `Уже ${all.length}. Точки показывают, насколько крепко слово запомнилось.` : "Слова появятся здесь после первого урока."}</p>
  <div class="stack"><form class="card stack" id="own"><h2>Услышала новое слово?</h2><p class="soft">Запиши, и оно попадёт в повторение.</p>
  <label>По-турецки<input class="field" name="tr" lang="tr" maxlength="60" autocapitalize="off" autocomplete="off" required></label>
  <label>По-русски<input class="field" name="ru" maxlength="80" autocapitalize="off" autocomplete="off" required></label><p role="status" class="small" id="ownmsg"></p><button class="btn">Добавить слово</button></form>
  ${all.length ? `<label>Найти<input class="field" id="q" type="search" value="${esc(wordQ)}" autocomplete="off"></label><section class="card" style="padding:8px 18px" id="wl"></section>` : ""}</div>`;
  const draw = () => {
    const q = fold(wordQ.trim());
    const r = [...all].reverse().filter((k) => !q || fold(k).includes(q) || fold(word(k).ru).includes(q));
    $("#wl").innerHTML = r.map((k) => { const w = word(k), b = S.cards[k].b; return `<div class="w"><div><b lang="tr">${esc(k)}</b><span class="dots" role="img" aria-label="крепость ${b} из 5">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= b ? "f" : ""}"></i>`).join("")}</span><br>${esc(w.ru)}${w.ex ? `<br><span class="soft small" lang="tr">${esc(plain(w.ex))}</span>` : `<br><button class="link small" data-del="${esc(k)}">Убрать</button>`}</div><button class="ib" data-s="${esc(k)}" aria-label="Послушать ${esc(k)}">${IC.play}</button></div>`; }).join("") || '<p style="padding:14px 0">Такого слова пока нет.</p>';
  };
  if (all.length) { draw(); $("#q").oninput = (e) => { wordQ = e.target.value; draw(); }; }
  $("#own").onsubmit = (e) => {
    e.preventDefault();
    const f = new FormData(e.target), tr = f.get("tr").trim(), ru = f.get("ru").trim();
    if (!tr || !ru) return;
    if (WORDS.has(tr) && !S.cards[tr]) { S.cards[tr] = { b: 1, due: ymd() }; save(); words(); $("#ownmsg").textContent = "Добавила. Оно ещё встретится в одном из уроков."; return; }
    if (word(tr)) { $("#ownmsg").textContent = "Это слово уже есть в приложении."; return; }
    S.own.push({ tr, ru }); S.cards[tr] = { b: 1, due: ymd() }; save(); words(); $("#ownmsg").textContent = "Добавила. Спрошу его в ближайшем уроке.";
  };
  app.onclick = (e) => {
    const s = e.target.closest("[data-s]"), d = e.target.closest("[data-del]");
    if (s) { const w = word(s.dataset.s); speak(w.ex ? [w.tr, plain(w.ex)] : w.tr, { own: !w.ex }); }
    if (d) { S.own = S.own.filter((o) => o.tr !== d.dataset.del); delete S.cards[d.dataset.del]; save(); words(); }
  };
}

/* ---------- напоминания ---------- */
const canPush = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
async function api(body) {
  const r = await fetch("/api/push", body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : undefined);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "fail");
  return j;
}
const subNow = async () => (await navigator.serviceWorker.ready).pushManager.getSubscription();
async function sync(sub) {
  if (!S.push || !canPush()) return;
  sub = sub || await subNow();
  if (!sub) { S.push = false; save(); return; }
  const d = lessonOf(S.n);
  await api({ sub: sub.toJSON(), times: S.times, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, done: Object.keys(S.days).sort().pop() || "", theme: d.r, idiom: d.w[6][0], streak: streak(), next: S.n });
}
async function pushOn() {
  if (await Notification.requestPermission() !== "granted") throw new Error("denied");
  const { key } = await api();
  const raw = Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  const pm = (await navigator.serviceWorker.ready).pushManager;
  const sub = await pm.getSubscription() || await pm.subscribe({ userVisibleOnly: true, applicationServerKey: raw });
  S.push = true; save();
  try { await sync(sub); } catch (e) { S.push = false; save(); throw e; }
  await api({ action: "test", sub: sub.toJSON() });
}
const pushErr = (e) => ({ denied: "Телефон запретил уведомления. Разреши их в настройках телефона для Çay molası.", "no-db": "Напоминания ещё не подключены на сайте. Это делает сын, шаг с базой в инструкции." })[e.message] || "Не получилось. Проверь интернет и попробуй ещё раз.";

function settings() {
  const need = isIOS && !installed();
  app.innerHTML = `<h1>Настройки</h1><div class="stack" style="margin-top:16px">${installCard()}
  <section class="card stack"><h2>Напоминания</h2>
  ${need ? '<p class="soft">Заработает, когда откроешь приложение с иконки на экране.</p>' : !canPush() ? '<p class="soft">Этот браузер не умеет присылать уведомления. На Android открой страницу в Chrome.</p>' : `
  <p class="soft">Три раза в день. Как только сделаешь урок, остальные за сегодня не придут.</p>
  ${["Утром", "Днём", "Вечером"].map((n, i) => `<label class="tm"><span>${n}</span><input class="field" type="time" data-tm="${i}" value="${S.times[i]}" required></label>`).join("")}
  <button class="btn ${S.push ? "alt" : ""}" id="pb">${S.push ? "Выключить напоминания" : "Включить напоминания"}</button>`}
  <p role="status" id="pm">${S.push ? "Включены. Могут прийти на 5-15 минут позже." : ""}</p></section>
  <section class="card stack"><h2>Сохранить занятия</h2><p class="soft">Всё хранится в этом телефоне. Перед сменой телефона сделай копию.</p>
  <button class="btn alt" id="ex">Сохранить копию</button><label class="link" style="text-align:center;cursor:pointer">Вернуть из копии<input type="file" id="im" accept="application/json,.json" style="position:absolute;opacity:0;width:1px;height:1px"></label><p role="status" id="cm"></p></section></div>`;
  app.onclick = null; bindInstall();
  const msg = (t) => { $("#pm").textContent = t; };
  if ($("#pb")) {
    const upd = () => sync().then(() => S.push && msg("Сохранила.")).catch((e) => msg(pushErr(e)));
    document.querySelectorAll("[data-tm]").forEach((x) => { x.onchange = () => { if (x.value) { S.times[x.dataset.tm] = x.value; save(); upd(); } }; });
    $("#pb").onclick = async (e) => {
      e.target.disabled = true; msg("Минутку");
      try {
        if (S.push) { const s = await subNow(); if (s) { await api({ action: "off", sub: s.toJSON() }); await s.unsubscribe(); } S.push = false; save(); settings(); }
        else { await pushOn(); settings(); $("#pm").textContent = "Включила. Сейчас придёт пробное уведомление."; }
      } catch (x) { msg(pushErr(x)); e.target.disabled = false; }
    };
  }
  $("#ex").onclick = async () => {
    const f = new File([JSON.stringify({ cay: 1, ...S, push: false })], "cay-molasi.json", { type: "application/json" });
    try { if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }); return; } } catch (e) { if (e.name === "AbortError") return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; a.click();
  };
  $("#im").onchange = async (e) => {
    try {
      const j = JSON.parse(await e.target.files[0].text());
      if (j.cay !== 1 || !Number.isInteger(j.n) || typeof j.cards !== "object" || !Array.isArray(j.own)) throw 0;
      S = { ...DEF, n: j.n, days: j.days || {}, cards: j.cards, own: j.own, times: Array.isArray(j.times) && j.times.length === 3 ? j.times : S.times, push: S.push }; save();
      sync().catch(() => {}); $("#cm").textContent = "Готово, занятия вернулись.";
    } catch { $("#cm").textContent = "Это не та копия. Нужен файл cay-molasi.json."; }
  };
}

/* ---------- проверка написанного ---------- */
const low = (s) => s.replace(/I/g, "ı").replace(/İ/g, "i").toLowerCase();
const norm = (s) => low(s.normalize("NFC")).replace(/[’'`ʼ]/g, "").replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
const fold = (s) => norm(s).replace(/[çğıöşüâîû]/g, (c) => "cgiosuaiu"["çğıöşüâîû".indexOf(c)]);
/** 2 точно, 1 верно, но без турецких букв, 0 неверно */
const check = (a, b) => norm(a) === norm(b) ? 2 : fold(a) === fold(b) ? 1 : 0;

/* ---------- занятие ---------- */
let L = null;
const others = (n, not, pool) => shuffle([...new Set(pool)].filter((x) => x !== not)).slice(0, n);
const nearRu = (w) => others(3, w.ru, [...WORDS.values()].filter((x) => !!x.lit === !!w.lit && Math.abs((x.day ?? 0) - (w.day ?? 0)) < 9).map((x) => x.ru));

const T = {
  hear: (w) => ({ k: w.tr, type: "pick", task: "Послушай. Что это значит?", audio: w.tr, auto: 1, own: !w.ex, ok: w.ru, opts: [w.ru, ...nearRu(w)], full: w.ex ? plain(w.ex) : "", why: () => `<b lang="tr">${esc(w.tr)}</b>: ${esc(w.ru)}` }),
  gap: (w, pool) => ({ k: w.tr, type: "pick", tr: 1, task: "Какое слово сюда подходит? Форма может измениться", say: esc(w.ex).replace(/\[.+?\]/, hole), ok: w.tr, opts: [w.tr, ...others(3, w.tr, pool)], full: plain(w.ex), why: () => `<b lang="tr">${esc(plain(w.ex))}</b><br>${esc(w.exr)}` }),
  type: (w) => ({ k: w.tr, type: "type", task: "Впиши слово в нужной форме", say: esc(w.ex).replace(/\[.+?\]/, hole), clue: `${esc(w.exr)}<br><span class="soft">Начинается на «${esc(inner(w.ex)[0])}»</span>`, ok: inner(w.ex), full: plain(w.ex), why: () => `<b lang="tr">${esc(plain(w.ex))}</b>` }),
  recall: (w) => ({ k: w.tr, type: "type", task: "Как это по-турецки?", say: esc(w.ru), ru: 1, ok: w.tr, full: w.tr, own: !w.ex, why: () => `<b lang="tr">${esc(w.tr)}</b>: ${esc(w.ru)}` }),
  build: (w) => ({ k: w.tr, type: "build", task: "Послушай и собери фразу", audio: plain(w.ex), auto: 1, ok: plain(w.ex), why: () => `<b lang="tr">${esc(plain(w.ex))}</b><br>${esc(w.exr)}` }),
  write: (t, ru, k) => ({ k, type: "type", task: "Послушай и запиши", audio: t, auto: 1, ok: t, why: () => `<b lang="tr">${esc(t)}</b><br>${esc(ru)}` }),
  idiom: (w) => ({ k: w.tr, type: "pick", task: "Как думаешь, что это значит?", say: `<b lang="tr">${esc(w.tr)}</b>`, audio: w.tr, auto: 1, ok: w.ru, opts: [w.ru, ...nearRu(w)], full: plain(w.ex), why: () => `<b lang="tr">${esc(plain(w.ex))}</b><br>${esc(w.exr)}<br>Дословно: ${esc(w.lit)}` }),
  sense: (p) => ({ type: "pick", tr: 1, task: "Что человек на самом деле имеет в виду?", say: esc(p[0]), audio: p[0], auto: 1, ok: p[1], opts: p.slice(1, 4), why: () => esc(p[4]) }),
  gram: (g) => ({ type: "pick", tr: 1, task: "Выбери правильную форму", say: esc(g[0]).replace("___", hole), ok: g[1], opts: g.slice(1, 4), full: g[0].replace("___", g[1]), why: () => esc(g[4]) }),
};

function start(queue, end) {
  document.body.classList.add("lesson");
  app.innerHTML = `<div class="top"><button class="x" aria-label="Закрыть">${IC.x}</button><div class="bar" role="progressbar" aria-label="Пройдено"><i style="transform:scaleX(0)"></i></div><span id="mini"></span></div><section class="step"></section><div class="foot" aria-live="polite"></div>`;
  L = { q: queue, done: 0, ok: 0, all: 0, best: 0, missed: [], end, fresh: [], known: [] };
  app.onclick = null;
  $(".x").onclick = () => {
    hush(); $(".foot").className = "foot"; L.stop = true;
    $(".step").innerHTML = '<h2>Прервать занятие?</h2><p style="margin-top:8px">Слова, которые уже ответила, сохранятся. Урок начнётся сначала.</p>';
    $(".foot").innerHTML = '<div class="two"><button class="btn alt" id="q1">Выйти</button><button class="btn" id="q2">Продолжить</button></div>';
    $("#q1").onclick = () => go("home"); $("#q2").onclick = () => show(L.cur);
  };
  next();
}
function next() {
  hush();
  while (typeof L.q[0] === "function") L.q.splice(0, 1, ...L.q[0]());
  if (!L.q.length && L.missed.length) { L.q = L.missed.map((s) => ({ ...s, second: 1 })); L.missed = []; }
  const p = L.q.length ? L.done / (L.done + L.q.length) : 1;
  L.best = Math.max(L.best, p);
  $(".bar i").style.transform = `scaleX(${L.best})`; $(".bar").setAttribute("aria-valuenow", Math.round(L.best * 100));
  $("#mini").innerHTML = glass(L.best, { plate: false });
  if (!L.q.length) return L.end();
  L.done++;
  const s = L.q.shift();
  const t = L.q.find((x) => x.audio || x.full); if (t && !t.own) ahead([t.audio, t.full].filter(Boolean));
  show(s);
}
function show(s) {
  L.cur = s; scrollTo(0, 0);
  const el = $(".step"), ft = $(".foot");
  ft.className = "foot"; ft.innerHTML = "";
  el.style.animation = "none"; el.offsetWidth; el.style.animation = "";
  V[s.type](s, el, ft);
  const say = (slow, b) => speak(s.audio, { slow, btn: b, own: s.own });
  const pb = $("[data-play]", el), sb = $("[data-slow]", el);
  if (pb && s.audio) pb.onclick = () => say(false, pb);
  if (sb && s.audio) sb.onclick = () => say(true, sb);
  if (s.auto) say(false, pb);
}
const headHTML = (s) => `<p class="task">${s.task}</p>${s.audio ? `<div class="sound">${playBtn()}${slowBtn}</div>` : ""}${s.say ? `<p class="say" ${s.ru ? "" : 'lang="tr"'} ${s.audio ? 'style="margin-top:18px"' : ""}>${s.say}</p>` : ""}${s.clue ? `<p class="clue">${s.clue}</p>` : ""}`;

const PRAISE = ["Верно", "Aferin", "Точно", "Çok güzel", "Так и есть", "Harika"];
function result(s, good, { note = "", typo = false } = {}) {
  const ft = $(".foot");
  const count = (g) => { if (s.second) return; L.all++; if (g) L.ok++; else L.missed.push(s); if (s.k) grade(s.k, g); };
  ft.className = "foot " + (good ? "ok" : "no");
  ft.innerHTML = `<p class="res">${good ? PRAISE[Math.random() * PRAISE.length | 0] : "Чуть иначе"}</p><div class="why">${good || s.type === "pick" ? "" : `Нужно: <b lang="tr">${esc(s.ok)}</b><br>`}${note ? note + "<br>" : ""}${s.why()}</div>
    ${typo ? '<div class="two"><button class="btn alt" id="ty">Просто опечатка</button><button class="btn" id="nx">Дальше</button></div>' : '<button class="btn" id="nx">Дальше</button>'}`;
  const f = s.full || s.audio; if (f) speak(f, { own: s.own });
  $("#nx").onclick = () => { count(good); next(); };
  if (typo) $("#ty").onclick = () => { count(true); next(); };
  $("#nx").focus({ preventScroll: true });
}

const V = {
  intro(s, el, ft) {
    const w = s.w;
    el.innerHTML = `<p class="task">Знаешь это слово?</p><p class="word" lang="tr">${esc(w.tr)}</p><div class="sound" style="margin:16px 0 22px">${playBtn()}</div><p class="say" lang="tr" style="font-size:22px">${mark(w.ex)}</p><div id="rv" hidden style="margin-top:18px" class="card"><p class="mean" style="margin:0"><b>${esc(w.ru)}</b></p><p class="soft" style="margin-top:6px">${esc(w.exr)}</p></div>`;
    ft.innerHTML = '<button class="btn" id="op">Показать перевод</button>';
    $("#op").onclick = () => {
      $("#rv").hidden = false; speak(plain(w.ex));
      ft.innerHTML = '<div class="two"><button class="btn alt" id="nw">Новое</button><button class="btn alt" id="kn">Знала</button></div>';
      const set = (known) => { if (!S.cards[w.tr]) { S.cards[w.tr] = { b: known ? 3 : 0, due: ymd(addDays(known ? 6 : 1)) }; save(); } (known ? L.known : L.fresh).push(w); next(); };
      $("#nw").onclick = () => set(false); $("#kn").onclick = () => set(true);
    };
  },
  pick(s, el) {
    const o = shuffle(s.opts);
    el.innerHTML = `${headHTML(s)}<div class="opts">${o.map((x, i) => `<button class="opt" ${s.tr ? 'lang="tr"' : ""} data-i="${i}">${esc(x)}</button>`).join("")}</div>`;
    $(".opts", el).onclick = (e) => {
      const b = e.target.closest(".opt"); if (!b || b.disabled) return;
      const good = o[b.dataset.i] === s.ok;
      el.querySelectorAll(".opt").forEach((x, i) => { x.disabled = true; if (o[i] === s.ok) x.classList.add("good"); });
      if (!good) b.classList.add("wrong");
      result(s, good);
    };
  },
  type(s, el, ft) {
    el.innerHTML = `${headHTML(s)}<form id="tf" style="margin-top:20px"><input class="field" lang="tr" aria-label="Твой ответ" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done"><div class="letters">${[..."çğıöşü"].map((c) => `<button type="button" aria-label="Буква ${c}">${c}</button>`).join("")}</div></form>`;
    ft.innerHTML = '<div class="two"><button class="btn alt" id="dk">Не знаю</button><button class="btn" id="ck" disabled>Проверить</button></div>';
    const inp = $(".field", el);
    inp.oninput = () => { $("#ck").disabled = !inp.value.trim(); };
    $(".letters", el).onpointerdown = (e) => { if (e.target.closest("button")) e.preventDefault(); };
    $(".letters", el).onclick = (e) => { const b = e.target.closest("button"); if (!b || inp.disabled) return; inp.setRangeText(b.textContent, inp.selectionStart, inp.selectionEnd, "end"); inp.focus(); inp.oninput(); };
    const fin = (skip) => {
      if (inp.disabled || (!skip && !inp.value.trim())) return;
      const c = skip ? 0 : check(inp.value, s.ok);
      inp.disabled = true; inp.blur();
      result(s, c > 0, { note: c === 1 ? `Верно, только пишется так: <b lang="tr">${esc(s.ok)}</b>` : "", typo: !c && !skip });
    };
    $("#tf").onsubmit = (e) => { e.preventDefault(); fin(false); };
    $("#ck").onclick = () => fin(false); $("#dk").onclick = () => fin(true);
  },
  build(s, el, ft) {
    const clean = low(s.ok).replace(/[.,!?:;]/g, ""), t = shuffle(clean.split(" ").map((w) => ({ w }))), out = [];
    el.innerHTML = `${headHTML(s)}<div class="tiles out" aria-label="Твоя фраза"></div><div class="tiles in"></div>`;
    ft.innerHTML = '<button class="btn" id="ck" disabled>Проверить</button>';
    let lock = false;
    const draw = () => {
      $(".out", el).innerHTML = out.map((i) => `<button class="tile" lang="tr" data-o="${i}">${esc(t[i].w)}</button>`).join("");
      $(".in", el).innerHTML = t.map((x, i) => `<button class="tile ${out.includes(i) ? "used" : ""}" lang="tr" data-n="${i}">${esc(x.w)}</button>`).join("");
      if ($("#ck")) $("#ck").disabled = out.length !== t.length;
    };
    draw();
    el.onclick = (e) => { if (lock || L.cur !== s) return; const n = e.target.closest("[data-n]"), o = e.target.closest("[data-o]"); if (n) { out.push(+n.dataset.n); draw(); } else if (o) { out.splice(out.indexOf(+o.dataset.o), 1); draw(); } };
    $("#ck").onclick = () => { lock = true; result(s, out.map((i) => t[i].w).join(" ") === clean); };
  },
  pairs(s, el, ft) {
    const A = shuffle(s.w), B = shuffle(s.w); let a = null, b = null, left = s.w.length;
    el.innerHTML = `<p class="task">Найди пары</p><div class="pairs">${A.map((w, i) => `<button class="opt" lang="tr" data-a="${i}">${esc(w.tr)}</button><button class="opt" data-b="${i}">${esc(B[i].ru)}</button>`).join("")}</div>`;
    $(".pairs", el).onclick = (e) => {
      const x = e.target.closest(".opt"); if (!x || x.disabled) return;
      const side = "a" in x.dataset ? "a" : "b";
      (side === "a" ? a : b)?.classList.remove("sel"); x.classList.add("sel");
      if (side === "a") { a = x; speak(A[x.dataset.a].tr); } else b = x;
      if (!a || !b) return;
      const p = a, q = b; a = b = null; p.classList.remove("sel"); q.classList.remove("sel");
      if (A[p.dataset.a] === B[q.dataset.b]) { for (const z of [p, q]) { z.disabled = true; z.classList.add("good"); setTimeout(() => z.classList.add("gone"), 450); } if (!--left) { ft.innerHTML = '<button class="btn" id="nx">Дальше</button>'; $("#nx").onclick = next; } }
      else { for (const z of [p, q]) { z.classList.add("wrong"); setTimeout(() => z.classList.remove("wrong"), 600); } }
    };
  },
  story(s, el, ft) {
    const lines = s.d.s.map((x) => x[1]); ahead(lines);
    el.innerHTML = `<p class="task">Послушай разговор. Текст покажу потом</p><p class="word" lang="tr">${esc(s.d.st[0])}</p><p class="mean soft">${esc(s.d.st[1])}</p><div class="sound" style="margin-top:22px">${playBtn("Слушать")}${slowBtn}</div>`;
    ft.innerHTML = '<button class="btn" id="nx">К вопросам</button>';
    const p = $("[data-play]", el), q = $("[data-slow]", el);
    p.onclick = () => speak(lines, { btn: p }); q.onclick = () => speak(lines, { btn: q, slow: true });
    p.onclick(); $("#nx").onclick = next;
  },
  text(s, el, ft) {
    el.innerHTML = `<p class="task">Теперь весь разговор. Нажми на фразу, покажу перевод</p><div class="card">${s.d.s.map((x, i) => `<div class="line ${x[0]}"><button data-l="${i}"><span class="tr" lang="tr">${esc(x[1])}</span><br><span class="soft" hidden>${esc(x[2])}</span></button><button class="ib" data-p="${i}" aria-label="Послушать фразу">${IC.play}</button></div>`).join("")}</div>`;
    $(".card", el).onclick = (e) => { const p = e.target.closest("[data-p]"), l = e.target.closest("[data-l]"); if (p) speak(s.d.s[p.dataset.p][1]); if (l) { const t = $(".soft", l); t.hidden = !t.hidden; } };
    ft.innerHTML = '<button class="btn" id="nx">Дальше</button>'; $("#nx").onclick = next;
  },
};

function reviewStep(k) {
  const w = word(k), b = S.cards[k]?.b || 0;
  if (!w.ex) return b < 2 ? T.hear(w) : T.recall(w);
  if (w.lit) return T.idiom(w);
  return b < 2 ? T.hear(w) : b % 2 ? T.type(w) : T.gap(w, DAYS[w.day].w.slice(0, 6).map((x) => x[0]));
}
function lesson(n) {
  const d = lessonOf(n), again = n >= DAYS.length || n < S.n;
  const W = d.w.map((w) => word(w[0])), six = W.slice(0, 6), idi = W[6], pool = six.map((w) => w.tr);
  const names = new Set(W.map((w) => w.tr));
  const old = due().filter((k) => !names.has(k)).slice(0, 4);
  const short = d.s.filter((x) => { const c = x[1].split(" ").length; return c >= 4 && c <= 9 && !/[0-9]/.test(x[1]); });
  const dict = short[(n + (n / 30 | 0)) % (short.length || 1)];
  const intro = (a) => again ? [] : a.map((w) => ({ type: "intro", w, audio: w.tr, auto: 1 }));
  const extra = (a) => () => a.filter((w) => L.fresh.includes(w)).map(T.hear);
  const q = [
    ...intro(six.slice(0, 3)), extra(six.slice(0, 3)),
    T.gap(six[0], pool), T.build(six[2]), T.type(six[1]),
    ...intro(six.slice(3)), extra(six.slice(3)),
    T.type(six[3]), T.gap(six[5], pool), again ? T.type(six[4]) : T.build(six[4]),
    { type: "pairs", w: six.slice(0, 5) },
    T.idiom(idi), ...d.g.map(T.gram), T.sense(d.p),
    { type: "story", d }, ...d.q.map((x) => ({ type: "pick", tr: 1, task: "О чём шла речь?", audio: x[0], say: esc(x[0]), ok: x[1], opts: x.slice(1), why: () => `<b lang="tr">${esc(x[1])}</b>` })), { type: "text", d },
    ...(dict ? [T.write(dict[1], dict[2])] : []),
    ...old.map(reviewStep),
  ];
  start(q, () => finish(n, d));
}
function practice() {
  const all = Object.keys(S.cards).filter(word);
  const ks = [...new Set([...due(), ...shuffle(all)])].slice(0, 12);
  start(ks.map(reviewStep), () => finish(-1));
}
function finish(n, d) {
  const first = !S.days[ymd()];
  if (n >= 0 || L.all >= 8) S.days[ymd()] = 1;
  if (n === S.n) S.n++;
  save(); sync().catch(() => {});
  const st = streak(), nx = lessonOf(S.n), f = L.fresh.length;
  app.innerHTML = `<div class="done step">${glass(1, { steam: true })}<h1>${d ? "Afiyet olsun!" : "Повторила!"}</h1>
  <p style="font-size:21px;margin-top:10px">С первого раза верно ${L.ok} из ${L.all}.${f ? ` Новых слов: ${f}.` : ""}</p>
  <p class="soft" style="margin-top:8px">${st > 1 ? `${st} ${plural(st, "день", "дня", "дней")} подряд. ` : ""}${first ? "Завтра: " : "Дальше: "}<span lang="tr">${esc(nx.t)}</span>, ${esc(nx.r.toLowerCase())}.</p></div>
  <div class="foot stack">${!S.push && canPush() && !(isIOS && !installed()) ? '<button class="btn alt" id="rm">Напоминать каждый день</button>' : ""}<button class="btn" id="hm">Готово</button></div>`;
  $("#hm").onclick = () => go("home");
  if ($("#rm")) $("#rm").onclick = () => go("set");
  hush(); player.pause();
}

/* ---------- запуск ---------- */
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
navigator.storage?.persist?.().catch(() => {});
let shown = ymd();
document.addEventListener("visibilitychange", () => { if (document.hidden) return hush(); if (shown !== ymd()) { shown = ymd(); if (!document.body.classList.contains("lesson")) go(tab); } });
go("home");
sync().catch(() => {});
