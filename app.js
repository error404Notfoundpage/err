/* 2025 전기기사 필기 치트키 · 공용 PC용 404 위장 전자책 (error404notfoundpage /notes/)
   ────────────────────────────────────────────────────────────────────────────
   · 첫 화면: 순수 크롬 스타일 '404 Not Found' 오류 페이지. 404 숫자를 더블클릭하면
     비밀번호 칸이 조용히 나타나고, 맞으면 book2025.enc(AES-256-GCM)를 메모리에서만 복호화한다.
     비밀번호는 코드에 두지 않는다. 틀리면 '코드를 확인해 주세요'만 작게 표시.
   · 잠그기(상단 바 오른쪽) · 자동잠금 ON/OFF 토글 · 2분 무조작 자동 잠금 · 탭 숨김(visibilitychange) 잠금 →
     BOOK.doc·페이지 캐시·DOM을 모두 비우고 제목·파비콘·404 화면으로 즉시 복귀.
     자동잠금은 열 때마다·잠금을 다시 풀 때마다 무조건 ON으로 시작하고 어디에도 저장하지 않는다(OFF면 2분 타이머·탭 숨김 잠금 중지, 수동 잠그기는 항상 동작).
   · 보던 위치 이어보기: 이론 쪽수·기출 문제 등 최소 위치만 숫자·짧은 코드 스냅샷(v·p·sp·sid·pt·q·qm)으로
     메모리 변수와 중립 localStorage 키 '_st'에 둔다(한글·식별 문자열 없음). 잠금을 풀면 그 위치로 바로 복귀.
     회독 기록·복호화 PDF·페이지 캐시는 여전히 이 탭 메모리에만 두고 잠그면 비운다. IndexedDB·쿠키·서버 동기화 없음.
   · 상단 바: 서재 · 목차 · (과목·PART / 쪽수) · [이 PART 기출 N →] · 1/2쪽 · − 100% + 맞춤
               · 유튜브(같이 보기) · ⛶ 전체화면 · 오답노트 · 설정 · 잠그기
   · 서재: 6과목 카드(종이교재 쪽수·회독 진행률) + 소현쌤 기출 99문제
   · 이론(PDF): book2025.enc(207쪽)를 PDF.js로 기본 1쪽 보기(2쪽 버튼으로 펼침 전환) — 양옆 반투명 원형 ‹ / › · 확대·축소·맞춤
               · 유튜브 같이 보기 칸(기본 66vw 최대 확대 · 드래그 25~74vw · 영상 아래 목차는 기본 접힘) · 오른쪽 고정 목차 패널(현재 PART 카드 + 6과목 단일 아코디언)
   · 유튜브 같이 보기: '이론 강의' ↔ '소현쌤 기출풀이' 전환 + 현재 과목·PART 타임스탬프 자동 연동
   · 소현쌤 기출풀이: 회로이론 99문제(198장 WebP 원본 캡처, 오타 0%) 2단 컴팩트 카드
   · 오답노트 · 설정(테마·기본 쪽 보기·잠그기)
   · 단축키: ← → / PageUp PageDown · + - 0 · M(목차) · F(전체화면) · Esc(서랍/닫기)
   저장소: 없음(이 탭 메모리에만). 2027년 PDF·2027 data.js·유료 PDF 원본 없음. */
'use strict';

(function () {
  /* ───────────────────────── 상수 · 도우미 ───────────────────────── */
  const D = window.EBOOK25 || { subjects: {}, problems: {} };
  const TOC = window.BOOK_TOC || { total: 207, subjects: [] };
  const YT = window.YTMAP2025 || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pad2 = n => String(n).padStart(2, '0');
  const pad3 = n => String(n).padStart(3, '0');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function fmt(sec) {
    let s = Math.max(0, Math.floor(Number(sec) || 0));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    return h ? `${h}:${pad2(m)}:${pad2(r)}` : `${m}:${pad2(r)}`;
  }
  const watchUrl = (vid, sec) => `https://www.youtube.com/watch?v=${vid}&t=${Math.floor(Number(sec) || 0)}s`;
  const listUrl = list => `https://www.youtube.com/playlist?list=${list}`;
  function embedUrl(vid, sec, autoplay) {
    const q = new URLSearchParams({ rel: '0', playsinline: '1' });
    if (sec > 0) q.set('start', String(Math.floor(sec)));
    if (autoplay) q.set('autoplay', '1');
    return `https://www.youtube.com/embed/${vid}?${q.toString()}`;
  }

  /* ── 저장소: 회독 기록·PDF는 이 탭 메모리에만 둔다(IndexedDB·쿠키·서버 동기화 없음).
        localStorage에는 보던 위치 스냅샷 '_st'(숫자·짧은 코드 JSON) 하나만 둔다. ── */
  const mem = Object.create(null);
  const sGet = (k, d) => (k in mem ? mem[k] : d);
  const sSet = (k, v) => { mem[k] = String(v); };
  const sGetJ = (k, d) => { try { const v = JSON.parse(k in mem ? mem[k] : 'null'); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } };
  const sSetJ = (k, o) => { mem[k] = JSON.stringify(o); };

  let marks = {};          // { '001': 'o'|'t'|'x' } — 메모리에만
  let views = {};          // { '001': 'solved' }
  let revealed = {};       // { '001': 1 }
  let partMap = {};        // { circuit: 1, ... }

  /* ───────────────────────── 데이터 인덱스 ───────────────────────── */
  const SUBJECTS = (TOC.subjects || []).map((sb, i) => ({
    id: sb.id, no: sb.no || (i + 1), ch: sb.ch || '', name: sb.name,
    cover: sb.cover || sb.start, toc: sb.toc || 0, first: sb.first || sb.start,
    start: sb.start, end: sb.end, badge: sb.badge || '',
    extras: Array.isArray(sb.extras) ? sb.extras : [],
    parts: (sb.parts || []).map(p => ({ no: p.no, start: p.start, end: p.end, items: p.items || [] }))
  }));
  const SUBJ = {};
  const SUBJ_NAME = {};
  SUBJECTS.forEach(s => { SUBJ[s.id] = s; SUBJ_NAME[s.id] = s.name; });
  const SUBJ_ORDER = SUBJECTS.map(s => s.id);
  const TOTAL_PARTS = SUBJECTS.reduce((a, s) => a + s.parts.length, 0);

  const PARTS = {};         // 'circuit#1' -> { sid, no, start, end, items, problems:[no], videoId, ... }
  const PART_OF_PAGE = {};  // page -> { subj, part, ch, ref }
  SUBJECTS.forEach(s => {
    const eSubj = (D.subjects && D.subjects[s.id]) || {};
    const eParts = eSubj.parts || [];
    s.parts.forEach(p => {
      const ep = eParts.find(x => x.no === p.no) || {};
      const problems = Array.isArray(ep.problems) ? ep.problems.slice() : [];
      const ref = {
        sid: s.id, no: p.no, start: p.start, end: p.end, items: p.items.slice(),
        problems, videoId: ep.videoId || '', title: ep.title || '',
        durationLabel: ep.durationLabel || '', durationSec: ep.durationSec || 0, note: ep.note || null
      };
      PARTS[`${s.id}#${p.no}`] = ref;
      for (let pg = p.start; pg <= p.end; pg++) PART_OF_PAGE[pg] = { subj: s.id, part: p.no, ref };
    });
  });
  const QALL = Object.values(D.problems || {}).sort((a, b) => String(a.no).localeCompare(String(b.no)));
  const QID = new Map(QALL.map(q => [q.no, q]));

  function partLabelShort(p) {
    const items = p.items || [];
    if (!items.length) return `PART ${pad2(p.no)}`;
    return items[0] + (items.length > 1 ? ` 외 ${items.length - 1}개` : '');
  }
  function subjectOfPage(n) {
    for (const s of SUBJECTS) if (n >= s.start && n <= s.end) return s.id;
    return null;
  }
  function tocSubjOfPage(n) {
    const direct = subjectOfPage(n);
    if (direct) return direct;
    let best = null, bd = Infinity;
    SUBJECTS.forEach(s => {
      const d = n < s.start ? s.start - n : (n > s.end ? n - s.end : 0);
      if (d < bd) { bd = d; best = s.id; }
    });
    return best;
  }
  function tocActive(n) {
    if (n == null) return null;
    for (const s of SUBJECTS) {
      if (n < s.start || n > s.end) continue;
      for (const p of s.parts) if (n >= p.start && n <= p.end) return { subj: s.id, part: p };
      return { subj: s.id, part: null };
    }
    return null;
  }
  function countMarks(list) {
    const c = { o: 0, t: 0, x: 0 };
    (list || []).forEach(no => { const m = marks[no]; if (m && c[m] != null) c[m]++; });
    return c;
  }
  function overallStat() {
    let total = 0, o = 0, t = 0, x = 0;
    QALL.forEach(q => { total++; const m = marks[q.no]; if (m === 'o') o++; else if (m === 't') t++; else if (m === 'x') x++; });
    return { total, o, t, x, marked: o + t + x, review: t + x };
  }
  function quizCounts(p) {
    const c = { all: p.problems.length, o: 0, t: 0, x: 0 };
    p.problems.forEach(no => { const m = marks[no]; if (m && c[m] != null) c[m]++; });
    return c;
  }
  function wrongPickedNos() {
    const f = S.wrongFilter || 'tx';
    return QALL.filter(q => { const m = marks[q.no]; return f === 'tx' ? (m === 't' || m === 'x') : m === f; }).map(q => q.no);
  }
  function matchFilter(no, f) {
    if (f === 'all') return true;
    const m = marks[no];
    if (!m) return false;
    return f === 'o' ? m === 'o' : f === 't' ? m === 't' : f === 'x' ? m === 'x' : true;
  }
  function getFilter(key) {
    if (S.filters && S.filters[key]) return S.filters[key];
    if (key && key.indexOf('circuit#') === 0) {
      const lf = sGet('filter', 'all');           // 기존 전역 filter 키와 호환
      if (['all', 'o', 't', 'x'].indexOf(lf) >= 0) return lf;
    }
    return 'all';
  }

  /* ───────────────────────── 상태 ───────────────────────── */
  const S = {
    view: 'lib',            // lib | read | quiz | wrong | set
    page: 1,
    part: null,             // 'circuit#1' (기출 화면)
    problem: null,
    subject: 'circuit',
    theme: 'paper',
    prefSpread: 1,
    spread: 1,
    zoom: 1,
    filters: {},
    wrongFilter: 'tx',
    tocPanelOpen: true
  };
  const SP_MIN2 = 760;
  let navTick = 0, lastPaintedNav = -1;
  let unlocked = false;    // 404 잠금이 풀려 앱이 보이는 상태인지
  let tocPick = null;       // 직접 고른 과목(단일 아코디언)
  let tocHereKey = '';
  let tocScroll = 0;
  let ytTocOpen = false;   // 영상 아래 목차는 기본 접힘(영상 최대 확대) · 상단 목차 버튼으로 열기
  let toastTimer = null;

  /* ───────────────────────── PDF (2025 원본 · book2025.enc 암호화 내장) ───────────────────────── */
  const BOOK = { doc: null, pages: TOC.total || 207, w: 612, h: 859, loading: false, err: '', source: '' };
  const pageCache = new Map();   // "n@px" -> canvas (메모리에만)
  const CACHE_MAX = 8;
  let drawToken = 0;

  function openPdfFromBuffer(buf) {
    if (typeof pdfjsLib === 'undefined') return Promise.reject(new Error('PDF.js를 불러오지 못했어요'));
    try { pdfjsLib.GlobalWorkerOptions.workerSrc = 'pdf.worker.min.js'; } catch (e) { }
    const copy = buf.slice(0);   // PDF.js가 워커로 넘기며 원본 버퍼를 detach하지 않게 복사본 전달
    return pdfjsLib.getDocument({ data: new Uint8Array(copy), isEvalSupported: false }).promise
      .then(async doc => {
        let w = 0, h = 0;
        try {
          const first = await doc.getPage(1);
          const vp = first.getViewport({ scale: 1 });
          w = vp.width; h = vp.height;
          first.cleanup();
        } catch (e) { w = 612; h = 859; }
        return { doc, w, h };
      });
  }
  function attachBook(doc, w, h) {
    BOOK.doc = doc;
    BOOK.pages = doc.numPages || TOC.total || 207;
    if (w > 0) BOOK.w = w;
    if (h > 0) BOOK.h = h;
    if (!(BOOK.w > 0)) BOOK.w = 612;
    if (!(BOOK.h > 0)) BOOK.h = 859;
    S.page = clamp(S.page, 1, BOOK.pages);
  }
  function wipePages() {
    drawToken++;
    pageCache.forEach(c => { try { c.width = 0; c.height = 0; } catch (e) { } });
    pageCache.clear();
  }
  /* ── book2025.enc 복호화 · 404 위장 잠금 화면 ──
     포맷: 'EBOOKENC' + iters(4B BE) + salt(16) + iv(12) + AES-256-GCM(ct+tag)
     키: PBKDF2-HMAC-SHA256(사용자 입력값, salt, iters) → Web Crypto AES-GCM decrypt
     비밀번호는 소스·DOM에 두지 않는다. 복호문은 메모리(BOOK.doc)에만 유지. */
  const ENC_URL = './book2025.enc';
  const GATE = { busy: false, phase: '', err: '' };
  function parseEnc(bytes) {
    if (!bytes || bytes.length < 41) throw new Error('문서가 손상되었어요');
    const magic = String.fromCharCode.apply(null, bytes.subarray(0, 8));
    if (magic !== 'EBOOKENC') throw new Error('문서 형식이 맞지 않아요');
    const iters = bytes[8] * 16777216 + bytes[9] * 65536 + bytes[10] * 256 + bytes[11];
    if (!iters || iters > 5000000) throw new Error('문서 형식이 맞지 않아요');
    return { iters, salt: bytes.subarray(12, 28), iv: bytes.subarray(28, 40), ct: bytes.subarray(40) };
  }
  async function deriveEncKey(pw, salt, iters) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: iters, hash: 'SHA-256' },
      base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']
    );
  }
  async function fetchEncBook(onProgress) {
    const res = await fetch(ENC_URL, { cache: 'no-store' });
    if (!res.ok) throw new Error('문서를 불러오지 못했어요');
    const total = Number(res.headers.get('content-length')) || 0;
    if (!res.body || !res.body.getReader) {
      const ab = await res.arrayBuffer();
      if (onProgress) onProgress(1);
      return new Uint8Array(ab);
    }
    const reader = res.body.getReader();
    const parts = []; let loaded = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value); loaded += value.length;
      if (onProgress) onProgress(total ? Math.min(1, loaded / total) : 0);
    }
    const out = new Uint8Array(loaded); let off = 0;
    for (const p of parts) { out.set(p, off); off += p.length; }
    return out;
  }

  /* ── 404 위장 잠금 화면: 첫 화면은 입력칸 없는 평범한 404 페이지. 404 숫자를 더블클릭하면
     비밀번호 칸이 조용히 나타나고, Esc 또는 다시 더블클릭하면 숨겨진다. ── */
  let nfOpen = false;
  function gateMsg(text, isErr) {
    GATE.err = isErr ? (text || '') : '';
    const m = $('#gateMsg');
    if (m) {
      m.textContent = text || '';
      m.classList.toggle('err', !!isErr);
    }
  }
  function gateOpenField() {
    const box = $('#nfUnlock'), pw = $('#pw');
    if (!box) return;
    nfOpen = true;
    box.hidden = false;
    gateMsg('');
    if (pw) { pw.value = ''; pw.disabled = false; try { pw.focus({ preventScroll: true }); } catch (e) { pw.focus(); } }
  }
  function gateCloseField() {
    const box = $('#nfUnlock'), pw = $('#pw');
    nfOpen = false;
    if (box) box.hidden = true;
    if (pw) { pw.value = ''; pw.blur(); }
    gateMsg('');
  }
  function gateToggleField() { if (nfOpen) gateCloseField(); else gateOpenField(); }
  function setProgress(pct, text) {
    const box = $('#gateProg'), fill = $('#gpFill'), tx = $('#gpText');
    if (!box) return;
    if (pct == null && text == null) { box.hidden = true; return; }
    box.hidden = false;
    if (pct != null) fill.style.width = clamp(pct, 0, 100).toFixed(1) + '%';
    if (text != null) tx.textContent = text;
  }
  function gateBusy(on) {
    const btn = $('#openBtn'), pw = $('#pw');
    if (btn) { btn.disabled = on; btn.textContent = on ? '확인 중…' : '확인'; }
    if (pw) pw.disabled = on;
    const box = $('#nfUnlock'); if (box) box.classList.toggle('busy', !!on);
  }

  async function unlockGate(pw) {
    if (GATE.busy) return false;
    if (!pw) { gateMsg('코드를 입력해 주세요', true); const i0 = $('#pw'); if (i0) i0.focus(); return false; }
    if (!window.crypto || !crypto.subtle) { gateMsg('이 브라우저에서는 확인할 수 없어요', true); return false; }
    GATE.busy = true; GATE.phase = '불러오는 중…'; GATE.err = '';
    gateBusy(true);
    gateMsg('');
    setProgress(0, '불러오는 중… 0%');
    const t0 = performance.now();
    try {
      const enc = await fetchEncBook(pct => {
        if (GATE.busy && GATE.phase === '불러오는 중…') {
          setProgress(pct * 100, `불러오는 중… ${Math.round(pct * 100)}%  (${(pct * 3.4).toFixed(1)}MB / 3.4MB)`);
        }
      });
      const pkt = parseEnc(enc);
      GATE.phase = '암호 푸는 중…';
      setProgress(100, '암호 푸는 중…');
      await new Promise(r => setTimeout(r, 30));   // 상태 문구가 먼저 그려지게
      const key = await deriveEncKey(pw, pkt.salt, pkt.iters);
      let plain;
      try {
        plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: pkt.iv }, key, pkt.ct);
      } catch (e) {
        GATE.busy = false; GATE.phase = '';
        gateBusy(false); setProgress(null, null);
        gateMsg('코드를 확인해 주세요', true);
        const i2 = $('#pw'); if (i2) { i2.disabled = false; i2.focus(); i2.select(); }
        return false;
      }
      GATE.phase = '여는 중…';
      setProgress(100, '여는 중…');
      const bytes = new Uint8Array(plain);
      const { doc, w, h } = await openPdfFromBuffer(bytes);
      try { bytes.fill(0); } catch (e) { }               // 우리가 들고 있던 복호문 복사본은 지운다
      if (BOOK.doc) { try { BOOK.doc.destroy(); } catch (e) { } }
      wipePages();
      attachBook(doc, w, h);
      BOOK.source = 'enc'; BOOK.err = '';
      GATE.busy = false; GATE.phase = ''; GATE.err = '';
      gateBusy(false); setProgress(null, null);
      console.log(`[app] unlock ok · ${doc.numPages}쪽 · ${((performance.now() - t0) / 1000).toFixed(1)}s`);
      enterApp();
      return true;
    } catch (e) {
      console.warn('unlock fail', e);
      GATE.busy = false; GATE.phase = '';
      gateBusy(false); setProgress(null, null);
      gateMsg((e && e.message) ? e.message : '열지 못했어요. 다시 시도해 주세요.', true);
      const i2 = $('#pw'); if (i2) i2.disabled = false;
      return false;
    }
  }

  /* ── 보던 위치 스냅샷(이어보기) ──
     숫자·짧은 코드만 담는다: v(뷰) · p(이론 쪽수) · sp(1/2쪽) · sid(과목 인덱스 0..5) · pt(PART 번호) · q(문제 번호) · qm(p 문제 / s 풀이).
     회독 기록·복호화 PDF·페이지 캐시와 별개로 위치만 메모리 변수(lastSnap)와 중립 키 '_st'에 둔다. */
  const ST_KEY = '_st';
  const ST_VIEWS = ['lib', 'read', 'quiz', 'wrong', 'set'];
  let lastSnap = null;      // 메모리 변수 — 잠그기로 지워지지 않는다

  function cleanSnap(o) {
    if (!o || typeof o !== 'object') return null;
    if (ST_VIEWS.indexOf(o.v) < 0) return null;
    const out = { v: o.v };
    const pages = BOOK.pages || TOC.total || 207;
    const p = Number(o.p);
    if (Number.isInteger(p) && p >= 1 && p <= pages) out.p = p;
    out.sp = (Number(o.sp) === 2) ? 2 : 1;          // 1 또는 2만 (없거나 무효면 기본 1쪽)
    const sid = Number(o.sid);
    if (Number.isInteger(sid) && sid >= 0 && sid < SUBJECTS.length) out.sid = sid;
    const pt = Number(o.pt);
    if (Number.isInteger(pt) && pt >= 0 && pt <= 99) out.pt = pt;
    if (typeof o.q === 'string' && QID.has(o.q)) out.q = o.q;
    out.qm = o.qm === 's' ? 's' : 'p';
    return out;
  }
  function readStoredSnap() {
    try { const raw = localStorage.getItem(ST_KEY); return raw ? cleanSnap(JSON.parse(raw)) : null; }
    catch (e) { return null; }
  }
  function buildSnap() {
    const pages = BOOK.pages || TOC.total || 207;
    const snap = { v: S.view, p: clamp(Math.round(Number(S.page) || 1), 1, pages), sp: S.prefSpread === 2 ? 2 : 1 };
    let sidId = S.subject;
    if (S.view === 'read') sidId = subjectOfPage(S.page) || S.subject;
    else if (S.view === 'quiz' && S.part) sidId = S.part.split('#')[0];
    const si = SUBJ_ORDER.indexOf(sidId);
    snap.sid = si >= 0 ? si : 0;
    let pt = 0;
    if (S.view === 'quiz' && S.part) pt = parseInt(S.part.split('#')[1], 10) || 0;
    else if (S.view === 'read' && PART_OF_PAGE[S.page]) pt = PART_OF_PAGE[S.page].part;
    snap.pt = pt;
    if (S.view === 'quiz' || S.view === 'wrong') {
      const q = (S.problem && QID.has(S.problem)) ? S.problem : null;
      if (q) { snap.q = q; snap.qm = views[q] === 'solved' ? 's' : 'p'; }
    }
    return snap;
  }
  function saveSnap() {
    const snap = cleanSnap(buildSnap());
    if (!snap) return;
    lastSnap = snap;
    try { localStorage.setItem(ST_KEY, JSON.stringify(snap)); } catch (e) { }
  }
  function restoreFromSnap() {
    const snap = cleanSnap(lastSnap) || readStoredSnap();
    if (!snap) return null;
    lastSnap = snap;
    const pages = BOOK.pages || TOC.total || 207;
    if (snap.sid != null && SUBJ_ORDER[snap.sid]) S.subject = SUBJ_ORDER[snap.sid];
    if (snap.p != null) S.page = clamp(snap.p, 1, pages);
    S.prefSpread = snap.sp;   // 스냅샷에 명시적 sp: 2가 있을 때만 2쪽, 없으면 1쪽
    S.spread = spreadFor(S.prefSpread, stageWidth());
    if (snap.v === 'read' && BOOK.doc) {
      S.view = 'read';
      S.page = clamp(snap.p || 1, 1, pages);
      syncPageContext();
      return { view: 'read' };
    }
    if (snap.v === 'quiz') {
      const sid = snap.sid != null ? SUBJ_ORDER[snap.sid] : '';
      const key = sid + '#' + snap.pt;
      const part = PARTS[key];
      if (part && part.problems.length) {
        const q = (snap.q && part.problems.indexOf(snap.q) >= 0) ? snap.q : part.problems[0];
        S.part = key; S.view = 'quiz'; S.subject = part.sid;
        S.problem = q;
        views = {}; if (snap.qm === 's') views[q] = 'solved';
        partMap[part.sid] = part.no;
        return { view: 'quiz', focusQ: q };
      }
    }
    if (snap.v === 'wrong' || snap.v === 'set' || snap.v === 'lib') {
      S.view = snap.v;
      return { view: snap.v };
    }
    return null;
  }

  function enterApp() {
    unlocked = true;
    autoLock = true;           // 잠금을 풀 때마다 자동 잠금은 무조건 ON으로 시작(저장하지 않음)
    paintAutoLock();
    gateCloseField();
    setProgress(null, null);
    $('#gate').hidden = true;
    $('#bar').hidden = false;
    document.title = '검색';
    ytOverride = null;
    /* 보던 위치(이론 쪽수 · 기출 문제) 이어보기 — 유효한 스냅샷이 있으면 그 화면으로 바로 복귀 */
    const back = restoreFromSnap();
    if (!back) { S.view = 'read'; S.page = clamp(S.page, 1, BOOK.pages); S.prefSpread = 1; S.spread = 1; }   // 처음이면 p.1 1쪽 이론 화면
    startIdleWatch();          // ON이므로 무조작 타이머 시작(2분)
    render();
    if (back && back.focusQ) {
      requestAnimationFrame(() => { const el = document.getElementById('q-' + back.focusQ); if (el) el.scrollIntoView({ block: 'center' }); });
    }
  }

  /* ─────────────────────── 메모리 지우기(잠그기) ─────────────────────── */
  function wipeMemory() {
    drawToken++;
    wipePages();
    if (BOOK.doc) { try { BOOK.doc.destroy(); } catch (e) { } }
    BOOK.doc = null; BOOK.pages = TOC.total || 207; BOOK.w = 612; BOOK.h = 859; BOOK.err = ''; BOOK.source = '';
    GATE.busy = false; GATE.phase = ''; GATE.err = '';
  }

  function lockNow(reason) {
    if (!unlocked) return;
    saveSnap();                // 위치만 기억 — 복호화 PDF·페이지 캐시·회독 기록은 아래에서 모두 비운다
    unlocked = false;
    stopIdleWatch();           // 잠금 화면으로 돌아가면 무조작 타이머 정지
    if (fsElement()) { try { const api = fsApi(); if (api.exit) api.exit.call(document); } catch (e) { } }
    closeDrawer();
    closeZoom();
    wipeMemory();
    /* 화면에 남은 캔버스·미리보기·기록까지 지운다 */
    const st = $('#stage'); if (st) { st.innerHTML = ''; st.removeAttribute('class'); }
    const bar = $('#bar'); if (bar) bar.hidden = true;
    const rt = $('#readTools'); if (rt) rt.hidden = true;
    const ytp = $('#ytPane'); if (ytp) ytp.hidden = true;
    const ygr = $('#ytGrip'); if (ygr) ygr.hidden = true;
    const ytb = $('#ytBox'); if (ytb) ytb.innerHTML = '';
    document.body.classList.remove('yt-on', 'yt-drag');
    const dr = $('#drBody'); if (dr) dr.innerHTML = '';
    const tt = $('#toast'); if (tt) tt.hidden = true;
    ytOn = false; shownYtSrc = ''; ytOverride = null;
    marks = {}; views = {}; revealed = {}; partMap = {};
    S.view = 'lib'; S.page = 1; S.part = null; S.problem = null; S.filters = {}; S.zoom = 1;
    S.prefSpread = 1; S.spread = 1; S.wrongFilter = 'tx'; S.subject = 'circuit'; S.theme = 'paper';
    S.tocPanelOpen = true; ytTocOpen = false;
    for (const k of Object.keys(mem)) delete mem[k];
    document.documentElement.classList.remove('dark');   // 잠금 화면은 항상 평범한 흰 404 페이지
    $('#gate').hidden = false;
    document.title = '404 Not Found';
    $('#nfUnlock').hidden = true; nfOpen = false;
    gateMsg(''); setProgress(null, null); gateBusy(false);
    const i0 = $('#pw'); if (i0) i0.value = '';
    console.log('[app] locked · memory cleared' + (reason === 'auto' ? ' (idle 2min)' : reason === 'hidden' ? ' (tab hidden)' : ''));
  }

  /* ─────────────────── 자동 잠금 ON/OFF · 2분 무조작 자동 잠금 ─────────────────── */
  /* 잠금을 푼 뒤 autoLock이 ON이면 2분 동안 마우스·터치·키보드·스크롤 움직임이 없을 때 lockNow('auto')를 스스로 실행하고,
     탭이 숨으면(visibilitychange) 바로 잠근다. OFF면 둘 다 멈춘다(집에서 영상 볼 때 잠기지 않게).
     - autoLock 초기값은 항상 true — 열 때·새로고침 때·다시 풀 때마다 ON으로 시작하고 localStorage에 저장하지 않는다.
     - OFF → ON으로 다시 켜면 그 시점부터 2분을 새로 센다.
     - 이벤트는 초당 1회만 타이머를 다시 걸도록 스로틀링한다(움직임 자체는 매번 기록).
     - 브라우저가 백그라운드 탭의 setTimeout을 늦추므로 실제 시각(lastActiveAt)으로 다시 판정한다. */
  const IDLE_LOCK_MS = 120000;
  const ACTIVITY_EVENTS = ['mousemove', 'mousedown', 'pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'];
  let autoLock = true;       // 자동 잠금 ON/OFF(저장하지 않음 · 열 때마다 항상 ON)
  let lastActiveAt = 0;
  let idleTimer = null;
  let idleArmedAt = 0;
  function armIdleTimer(ms) {
    if (idleTimer) { clearTimeout(idleTimer); idleTimer = null; }
    idleArmedAt = Date.now();
    idleTimer = setTimeout(idleCheck, Math.max(500, ms == null ? IDLE_LOCK_MS : ms));
  }
  function idleCheck() {
    idleTimer = null;
    if (!unlocked || !autoLock) return;
    const idle = Date.now() - lastActiveAt;
    if (idle >= IDLE_LOCK_MS) { lockNow('auto'); return; }
    armIdleTimer(IDLE_LOCK_MS - idle);
  }
  function startIdleWatch() { lastActiveAt = Date.now(); if (autoLock) armIdleTimer(); }
  function stopIdleWatch() { if (idleTimer) { clearTimeout(idleTimer); idleTimer = null; } }
  function noteActivity() {
    if (!unlocked || !autoLock) return;
    const now = Date.now();
    lastActiveAt = now;
    if (idleTimer && now - idleArmedAt < 1000) return;   // 잦은 움직임으로 타이머를 계속 새로 걸지 않는다
    armIdleTimer();
  }
  function idleRecheck() { if (!unlocked || !autoLock) return; stopIdleWatch(); idleCheck(); }
  function paintAutoLock() {
    const b = $('#autoLockBtn'); if (!b) return;
    b.classList.toggle('on', !!autoLock);
    b.setAttribute('aria-checked', autoLock ? 'true' : 'false');
    b.setAttribute('aria-label', autoLock ? '자동잠금 ON' : '자동잠금 OFF');
    b.title = autoLock ? '자동 잠금 켜짐 · 2분 무조작·탭 숨김 시 잠그기 (누르면 끄기)' : '자동 잠금 꺼짐 · 잠기지 않음 (누르면 켜기 · 그 시점부터 2분)';
    const st = $('#autoLockSt'); if (st) st.textContent = autoLock ? 'ON' : 'OFF';
  }
  function setAutoLock(on, quiet) {
    autoLock = !!on;
    paintAutoLock();
    if (!unlocked) return;
    if (autoLock) { stopIdleWatch(); lastActiveAt = Date.now(); armIdleTimer(); }   // 켜는 시점부터 2분 새로 카운트
    else stopIdleWatch();
    console.log('[app] autoLock ' + (autoLock ? 'on' : 'off'));
    if (!quiet) toast(autoLock ? '자동잠금 켜짐 · 2분 무조작·탭 숨김 시 잠가요' : '자동잠금 꺼짐 · 잠그기 버튼은 그대로 동작해요');
  }

  /* ── 페이지 그리기 (1·2쪽 펼침) ── */
  function visiblePages() {
    const out = [];
    for (let i = 0; i < S.spread; i++) out.push(S.page + i);
    return out;
  }
  function cacheKey(n, pxw) { return n + '@' + Math.round(pxw); }
  async function pageCanvas(n, pxw) {
    const key = cacheKey(n, pxw);
    if (pageCache.has(key)) {
      const c = pageCache.get(key);
      pageCache.delete(key); pageCache.set(key, c);
      return c;
    }
    if (!BOOK.doc) throw new Error('no doc');
    const page = await BOOK.doc.getPage(n);
    const v1 = page.getViewport({ scale: 1 });
    const vp = page.getViewport({ scale: pxw / v1.width });
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(vp.width));
    c.height = Math.max(1, Math.round(vp.height));
    const ctx = c.getContext('2d', { alpha: false });
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    await page.render({ canvasContext: ctx, viewport: vp, intent: 'display' }).promise;
    try { page.cleanup(); } catch (e) { }
    pageCache.set(key, c);
    while (pageCache.size > CACHE_MAX) {
      const k = pageCache.keys().next().value;
      const d = pageCache.get(k);
      try { d.width = 0; d.height = 0; } catch (e) { }
      pageCache.delete(k);
    }
    return c;
  }
  function sheetAvail() {
    const sheet = $('#sheet');
    if (!sheet) return null;
    const cs = getComputedStyle(sheet);
    const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    const padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    return {
      w: Math.max(120, sheet.clientWidth - padX),
      h: Math.max(160, sheet.clientHeight - padY)
    };
  }
  async function paintSpread() {
    const tok = ++drawToken;
    const box = sheetAvail();
    const leaves = $$('#spread .leaf');
    if (!box || !leaves.length || !BOOK.doc) return;
    const pages = visiblePages();
    const gap = 14;
    const cols = clamp(S.spread, 1, 2);
    const wMax = Math.max(80, (box.w - gap * (cols - 1)) / cols);
    const fit = Math.min(wMax / BOOK.w, box.h / BOOK.h);
    const scale = fit * S.zoom;
    const cssW = Math.max(60, Math.round(BOOK.w * scale));
    const cssH = Math.max(80, Math.round(BOOK.h * scale));
    const dpr = Math.min(2.5, Math.max(1.5, window.devicePixelRatio || 1));
    const shownPages = [];

    leaves.forEach((leaf, i) => {
      const n = (i < S.spread) ? pages[i] : null;
      const show = n != null && n <= BOOK.pages;
      leaf.hidden = !show;
      const cv = leaf.querySelector('canvas');
      if (!show) { if (cv) cv.dataset.page = ''; return; }
      shownPages.push(n);
      leaf.style.width = cssW + 'px';
      leaf.style.height = cssH + 'px';
      if (cv) {
        cv.style.width = cssW + 'px';
        cv.style.height = cssH + 'px';
        cv.dataset.page = String(n);
        let bw = Math.round(cssW * dpr);
        if (bw > 2200) bw = 2200;                       // 아주 넓은 화면에서 캔버스 메모리 폭주 방지
        const bh = Math.max(1, Math.round(bw * BOOK.h / BOOK.w));
        if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
        leaf.classList.add('loading');
      }
    });

    const sheet = $('#sheet');
    if (sheet && navTick !== lastPaintedNav) { lastPaintedNav = navTick; sheet.scrollTop = 0; sheet.scrollLeft = 0; }

    for (let i = 0; i < S.spread; i++) {
      const n = (i < S.spread) ? pages[i] : null;
      if (n == null || n > BOOK.pages) continue;
      const leaf = leaves[i];
      const cv = leaf && leaf.querySelector('canvas');
      if (!cv) continue;
      try {
        const src = await pageCanvas(n, cssW * dpr);
        if (tok !== drawToken) return;
        const ctx = cv.getContext('2d', { alpha: false });
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.drawImage(src, 0, 0, cv.width, cv.height);
        leaf.classList.remove('loading');
      } catch (e) {
        if (tok === drawToken) console.warn('render fail', n, e);
      }
    }
    if (tok !== drawToken) return;
    const sp = $('#spread');
    if (sp) sp.dataset.rendered = shownPages.join(',');
    /* 다음·이전 펼침을 미리 그려 두면 넘김이 빠르다 */
    const ahead = pages.map(p => p + cols).concat(pages.map(p => p - cols));
    setTimeout(() => {
      if (tok !== drawToken || !BOOK.doc) return;
      ahead.forEach(n => { if (n >= 1 && n <= BOOK.pages) pageCanvas(n, cssW * dpr).catch(() => { }); });
    }, 450);
  }

  /* ── 폭에 맞춰 자동 1쪽 / 2쪽 ── */
  function stageWidth() {
    const st = document.getElementById('stage');
    if (st && st.clientWidth) return Math.round(st.clientWidth);
    return Math.round(document.documentElement.clientWidth || window.innerWidth || 0);
  }
  function spreadFor(pref, w) {
    if (pref <= 1) return 1;
    return w >= SP_MIN2 ? 2 : 1;
  }
  function paintSpreadSeg() {
    const seg = document.getElementById('spreadSeg');
    if (seg) {
      $$('#spreadSeg button').forEach(b => b.classList.toggle('on', parseInt(b.dataset.sp, 10) === S.spread));
      const auto = S.prefSpread !== S.spread;
      seg.classList.toggle('auto', auto);
      seg.title = auto ? `폭이 좁아 지금은 ${S.spread}쪽으로 보는 중 · 넓히면 ${S.prefSpread}쪽으로 돌아갑니다` : '';
    }
    $$('#spSeg button').forEach(b => b.classList.toggle('on', parseInt(b.dataset.sp, 10) === S.prefSpread));
  }
  function syncSpread(notify) {
    const eff = spreadFor(S.prefSpread, stageWidth());
    if (eff === S.spread) { paintSpreadSeg(); return false; }
    const from = S.spread;
    S.spread = eff;
    paintSpreadSeg();
    if (notify) {
      if (eff < from) toast(`교재 폭이 좁아 ${eff}쪽으로 자동 전환했어요`);
      else toast(`폭이 넓어져 ${eff}쪽으로 돌아왔어요`);
    }
    return true;
  }
  function setZoom(z) {
    S.zoom = clamp(Math.round(z * 100) / 100, 0.5, 4);
    sSet('zoom', S.zoom);
    updateZoomUI();
    if (S.view === 'read' && BOOK.doc) paintSpread();
  }
  function updateZoomUI() {
    const v = $('#pzVal'); if (v) v.textContent = Math.round(S.zoom * 100) + '%';
    const f = $('#pzFit'); if (f) f.disabled = Math.abs(S.zoom - 1) < 0.001;
    const zo = $('#pzOut'), zi = $('#pzIn');
    if (zo) zo.disabled = S.zoom <= 0.5;
    if (zi) zi.disabled = S.zoom >= 4;
  }
  function setSpread(n) {
    S.prefSpread = n === 1 ? 1 : 2;
    sSet('spread', String(S.prefSpread));
    navTick++;
    const eff = spreadFor(S.prefSpread, stageWidth());
    S.spread = eff;
    paintSpreadSeg();
    if (eff !== S.prefSpread) toast(`교재 폭이 좁아 지금은 ${eff}쪽으로 보여요 · 창을 넓히거나 영상 칸을 줄이면 ${S.prefSpread}쪽으로 돌아갑니다`);
    if (S.view === 'read' && BOOK.doc) {
      const bp = $('#barPg');
      if (bp && !bp.hidden) {
        const vp = visiblePages().filter(n => n <= BOOK.pages);
        bp.textContent = vp.length > 1 ? `p.${vp[0]}–${vp[vp.length - 1]} / ${BOOK.pages}` : `p.${vp[0] || S.page} / ${BOOK.pages}`;
      }
      updateSideNav(); paintSpread();
    }
    if (S.view === 'set') render();
    if (unlocked) saveSnap();   // 1쪽/2쪽 선택을 바로 '_st'에 저장
  }
  function updateSideNav() {
    const sp = $('#sidePrev'), sn = $('#sideNext');
    if (!sp || !sn) return;
    sp.disabled = S.page <= 1;
    sn.disabled = S.page + clamp(S.spread, 1, 2) - 1 >= BOOK.pages;
  }

  /* ───────────────────────── 목차 도우미 ───────────────────────── */
  function tocPanelFits() { return window.innerWidth > 1100; }
  function currentTocPage() {
    if (S.view === 'read') return S.page;
    if (S.view === 'quiz' && S.part && PARTS[S.part]) return PARTS[S.part].end;
    return null;
  }
  function curPartCard() {
    const info = PART_OF_PAGE[S.page] || PART_OF_PAGE[S.page + 1] || null;
    if (!info) {
      const pages = visiblePages().filter(n => n <= BOOK.pages);
      const lbl = pages.length > 1 ? `${pages[0]}–${pages[pages.length - 1]}쪽` : `${pages[0] || S.page}쪽`;
      return `<div class="rtoc-cur plain">
        <div class="rc-k">치트키 2025</div>
        <div class="rc-t">${lbl}</div>
        <div class="rc-m">표지·목차·부록</div>
      </div>`;
    }
    const p = info.ref;
    const n = p.problems.length;
    return `<div class="rtoc-cur">
      <div class="rc-k">${esc(SUBJ_NAME[info.subj])} · PART ${pad2(p.no)}</div>
      <div class="rc-t">${esc(partLabelShort(p))}</div>
      <div class="rc-m">p.${p.start}${p.end > p.start ? `–${p.end}` : ''} · ${p.end - p.start + 1}쪽${n ? ` · 기출 ${n}문제` : ''}</div>
      ${n ? `<button type="button" class="rc-go" data-quiz="${info.subj}#${p.no}">이 PART 기출 ${n}문제 →</button>` : ''}
    </div>`;
  }
  function viewRtoc(forYt) {
    const curInfo = tocActive(currentTocPage());
    const curSubj = curInfo ? curInfo.subj : (S.view === 'read' ? tocSubjOfPage(S.page) : (S.view === 'quiz' && S.part ? S.part.split('#')[0] : null));
    const hereSubj = curInfo && curInfo.part ? curInfo.subj : null;
    const hereNo = curInfo && curInfo.part ? curInfo.part.no : null;
    if (tocPick && tocPick.book !== curSubj) tocPick = null;
    const body = SUBJECTS.map(s => {
      const open = tocPick ? tocPick.subj === s.id : s.id === curSubj;
      const parts = s.parts.map(p => {
        const here = hereSubj === s.id && hereNo === p.no;
        const rec = PARTS[`${s.id}#${p.no}`];
        const cnt = rec && rec.problems.length ? ` · 기출 ${rec.problems.length}문제` : '';
        return `<button type="button" class="rtoc-key${here ? ' here' : ''}" data-toc-page="${p.start}" data-toc-part="${s.id}#${p.no}" title="${esc(p.items.join(' · '))} · p.${p.start}${p.end > p.start ? `–${p.end}` : ''}${cnt}">
          <span class="no">${pad2(p.no)}</span><span class="tt">${esc(partLabelShort(p))}</span><span class="pg">p.${p.start}</span>
        </button>`;
      }).join('');
      const extras = s.extras.map(ex => `<button type="button" class="rtoc-key extra" data-toc-page="${ex.start}" title="${esc(ex.label)} · p.${ex.start}–${ex.end}">
          <span class="no">부록</span><span class="tt">${esc(ex.label)}</span><span class="pg">p.${ex.start}</span>
        </button>`).join('');
      return `<div class="rtoc-subj${open ? ' open' : ''}">
        <button type="button" class="rtoc-subjbtn${s.id === curSubj ? ' on' : ''}" data-toc-subj="${s.id}" aria-expanded="${open ? 'true' : 'false'}">
          <span class="nm">${esc(s.name)}</span><span class="cnt" title="PART ${s.parts.length}개">${s.parts.length}</span><span class="chev" aria-hidden="true">›</span>
        </button>
        <div class="rtoc-keys">${parts}${extras}</div>
      </div>`;
    }).join('');
    return `<aside class="rtoc-panel" aria-label="전체 목차">
      <div class="rtoc-head"><b>목차</b><button type="button" class="rtoc-x" data-rtoc-close="1" title="목차 접기" aria-label="목차 접기">✕</button></div>
      ${forYt ? '' : curPartCard()}
      <div class="rtoc-body" id="${forYt ? 'ytRtocBody' : 'rtocBody'}">${body}</div>
    </aside>`;
  }
  function scrollTocHere() {
    const body = $('#rtocBody');
    if (!body) return;
    body.scrollTop = tocScroll;
    const here = body.querySelector('.rtoc-key.here');
    if (!here) return;
    const id = here.dataset.tocPart || '';
    if (id && id === tocHereKey) return;
    tocHereKey = id;
    const hb = here.offsetTop, he = hb + here.offsetHeight, ch = body.clientHeight;
    if (hb < tocScroll + 8) tocScroll = Math.max(0, hb - 8);
    else if (he > tocScroll + ch - 8) tocScroll = Math.max(0, he - ch + 8);
    body.scrollTop = tocScroll;
  }
  function syncYtToc() {
    const host = $('#ytToc'), sep = $('#ytSep');
    if (!host || !sep) return;
    const show = !!ytOn && ytTocOpen && (S.view === 'read' || S.view === 'quiz');
    if (!show) {
      if (host.firstChild) host.replaceChildren();
      host.dataset.sig = '';
      host.hidden = true; sep.hidden = true;
      return;
    }
    const html = viewRtoc(true);
    if (host.dataset.sig !== html) {
      host.innerHTML = html;
      host.dataset.sig = html;
      const yb = host.querySelector('.rtoc-body');
      if (yb) yb.onscroll = () => { tocScroll = yb.scrollTop; };
    }
    host.hidden = false; sep.hidden = false;
  }
  function toggleTocSubj(b) {
    const sk = b.dataset.tocSubj;
    const open = b.getAttribute('aria-expanded') !== 'true';
    const curInfo = tocActive(currentTocPage());
    const curSubj = curInfo ? curInfo.subj : (S.view === 'read' ? tocSubjOfPage(S.page) : null);
    tocPick = { book: curSubj, subj: open ? sk : null };
    const scope = b.closest('.rtoc-panel') || document;
    $$('.rtoc-subj', scope).forEach(box => {
      const btn = box.querySelector('[data-toc-subj]');
      const on = !!tocPick.subj && btn && btn.dataset.tocSubj === tocPick.subj;
      box.classList.toggle('open', on);
      if (btn) btn.setAttribute('aria-expanded', on ? 'true' : 'false');
    });
    const body = b.closest('.rtoc-body');
    if (body && tocPick.subj) {
      const box = b.parentNode;
      requestAnimationFrame(() => {
        if (tocPick && tocPick.subj === sk) {
          const top = Math.max(0, box.offsetTop - 2);
          body.scrollTop = top;
          if (body.id === 'rtocBody') tocScroll = top;
        }
      });
    }
  }

  /* ───────────────────────── 유튜브 같이 보기 ───────────────────────── */
  let ytOn = false;
  let ytKind = sGet('yt_kind', ''); if (ytKind !== 'theory' && ytKind !== 'cbt') ytKind = '';
  let ytMode = sGet('yt_mode', 'auto') === 'manual' ? 'manual' : 'auto';
  const YT_DEF = 66, YT_MIN = 25, YT_MAX = 74;   // 유튜브 최대 확대 기본 66vw · 드래그 25~74vw · 더블클릭 리셋 66vw
  let ytPct = parseFloat(sGet('yt_w', '')); if (!(ytPct >= YT_MIN && ytPct <= YT_MAX)) ytPct = YT_DEF;
  let ytOverride = null;       // 문제 시작/풀이 시작으로 지정한 영상·시각
  let shownYtSrc = '';
  let mountedAt = 0;

  function theoryTarget(sid, pno) {
    const y = YT[sid]; if (!y || !y.theory) return null;
    const th = y.theory;
    let v = th.parts ? th.parts[String(pno)] : 0;
    if (v == null) v = 0;
    const note = (th.notes && th.notes[String(pno)]) || '';
    if (typeof v === 'object') {
      return { vid: v.vid || th.vid, sec: Number(v.sec || 0), title: v.title || th.title, note: v.note || note, list: th.list || '', kind: 'theory' };
    }
    return { vid: th.vid, sec: Number(v) || 0, title: th.title, note, list: th.list || '', kind: 'theory' };
  }
  function cbtTarget(sid, pno) {
    const y = YT[sid]; if (!y || !y.cbt) return null;
    const cb = y.cbt;
    let v = cb.parts ? cb.parts[String(pno)] : null;
    if (v && typeof v === 'object') v = v.vid;
    if (!v) return null;
    return { vid: v, sec: 0, title: `${cb.title} PART ${pad2(pno)}`, note: (cb.notes && cb.notes[String(pno)]) || '', list: cb.list || '', kind: 'cbt' };
  }
  function ytContext() {
    if (S.view === 'read') {
      const subj = subjectOfPage(S.page) || tocSubjOfPage(S.page);
      if (!subj) return null;
      const rec = PART_OF_PAGE[S.page];
      let pno = rec ? rec.part : (SUBJ[subj].parts[0] ? SUBJ[subj].parts[0].no : null);
      if (pno == null) return null;
      return { subj, partNo: pno, cover: !rec };
    }
    if (S.view === 'quiz' && S.part) {
      const a = S.part.split('#');
      return { subj: a[0], partNo: parseInt(a[1], 10), cover: false };
    }
    return null;
  }
  function effectiveYtKind(ctx) {
    const k = ytKind || (S.subject === 'circuit' ? 'cbt' : 'theory');
    if (k === 'cbt' && (!ctx || !cbtTarget(ctx.subj, ctx.partNo))) return 'theory';
    return k;
  }
  function ytTarget() {
    if (ytOverride) return ytOverride;
    const ctx = ytContext(); if (!ctx) return null;
    const kind = effectiveYtKind(ctx);
    const name = (YT[ctx.subj] && YT[ctx.subj].name) || SUBJ_NAME[ctx.subj] || '';
    if (kind === 'cbt') {
      const t = cbtTarget(ctx.subj, ctx.partNo);
      if (t) return {
        vid: t.vid, sec: 0, kind: 'cbt', title: t.title, list: t.list, note: t.note,
        label: `${name} · 소현쌤 기출풀이 PART ${pad2(ctx.partNo)} · 0:00부터`
      };
    }
    const t = theoryTarget(ctx.subj, ctx.partNo);
    if (!t) return null;
    return {
      vid: t.vid, sec: t.sec, kind: 'theory', title: t.title, list: t.list, note: t.note,
      label: `${name} · 이론 PART ${pad2(ctx.partNo)} · ${fmt(t.sec)}부터`
    };
  }
  function setYtLabel(txt, idle, hint) {
    const el = $('#ytAuto'); if (!el) return;
    el.textContent = txt;
    el.title = hint || txt;
    el.classList.toggle('idle', !!idle);
  }
  function ytMount(src, url, meta, force) {
    if (src === shownYtSrc && !force) return false;
    if (src === shownYtSrc && force && Date.now() - mountedAt < 500) return false;   // 연달아 두 번 여는 것 방지
    mountedAt = Date.now();
    shownYtSrc = src;
    const f = document.createElement('iframe');
    f.src = src; f.title = '유튜브 영상';
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    $('#ytBox').replaceChildren(f);
    const op = $('#ytOpen');
    op.href = url; op.hidden = false; op.textContent = `▶ 유튜브에서 열기 (${fmt(meta.sec)}부터) ↗`;
    const ls = $('#ytList');
    if (meta.list) { ls.href = listUrl(meta.list); ls.hidden = false; } else { ls.hidden = true; ls.removeAttribute('href'); }
    const note = $('#ytNote');
    if (meta.note) { note.textContent = 'ℹ ' + meta.note; note.hidden = false; } else { note.textContent = ''; note.hidden = true; }
    return true;
  }
  function ytSync(force) {
    if (!ytOn) return;
    if (ytMode === 'manual') return;
    const t = ytTarget();
    if (!t) { setYtLabel('⚡ 자동 연동 · 과목·PART를 고르면 그 강의로 이동합니다', true); return; }
    const hint = [t.title, t.note].filter(Boolean).join(' · ');
    setYtLabel('⚡ 자동 연동 · ' + t.label, false, hint);
    ytMount(embedUrl(t.vid, t.sec, true), watchUrl(t.vid, t.sec), t, force);
  }
  function paintYt() {
    const seg = $('#ytKindSeg');
    if (seg) {
      const ctx = ytContext();
      const eff = ctx ? effectiveYtKind(ctx) : (ytKind || (S.subject === 'circuit' ? 'cbt' : 'theory'));
      $$('button', seg).forEach(b => {
        const k = b.dataset.ytk;
        const y = YT[ctx ? ctx.subj : S.subject];
        const hasCbt = !ctx ? !!(y && y.cbt) : !!cbtTarget(ctx.subj, ctx.partNo);
        b.classList.toggle('on', k === eff);
        b.disabled = (k === 'cbt') && !hasCbt;
        if (k === 'cbt') b.title = hasCbt ? '배러데이 소현쌤 기출풀이 영상' : '이 과목은 기출풀이 영상이 없어요';
        else b.title = '전기치트키 이론 강의';
      });
    }
    const mb = $('#ytModeBtn');
    if (mb) {
      mb.textContent = ytMode === 'manual' ? '자동 연동' : '직접 입력';
      mb.classList.toggle('on', ytMode === 'manual');
      mb.setAttribute('aria-pressed', String(ytMode === 'manual'));
    }
    const form = $('#ytForm'); if (form) form.hidden = ytMode !== 'manual';
    if (ytMode === 'manual') setYtLabel('✎ 직접 입력 · 주소를 붙여넣고 재생을 누르세요', true);
  }
  function setYtOn(on) {
    ytOn = !!on;
    document.body.classList.toggle('yt-on', ytOn);
    $('#ytPane').hidden = !ytOn;
    $('#ytGrip').hidden = !ytOn;
    $('#ytBtn').classList.toggle('on', ytOn);
    $('#ytBtn').setAttribute('aria-pressed', String(ytOn));
    if (ytOn) {
      $('#ytWarn').hidden = location.protocol !== 'file:';
      const inp = $('#ytUrl'); if (inp) inp.value = sGet('yt_url', '');
      shownYtSrc = '';
      if (ytMode === 'manual') $('#ytBox').textContent = '주소를 붙여넣고 재생을 눌러 주세요';
      syncSpread(false);
      render();
    } else {
      shownYtSrc = '';
      $('#ytBox').textContent = ytMode === 'manual' ? '주소를 붙여넣고 재생을 눌러 주세요' : '과목·PART를 고르면 그 강의가 열립니다';
      $('#ytOpen').hidden = true; $('#ytList').hidden = true; $('#ytNote').hidden = true;
      syncSpread(false);
      render();
    }
  }
  function setYtKind(k) {
    const ctx = ytContext();
    const subj = ctx ? ctx.subj : S.subject;
    const y = YT[subj];
    if (k === 'cbt') {
      const ok = ctx ? !!cbtTarget(ctx.subj, ctx.partNo) : !!(y && y.cbt);
      if (!ok) { toast('이 과목은 기출풀이 영상이 없어요'); paintYt(); return; }
    }
    ytKind = k === 'cbt' ? 'cbt' : 'theory';
    sSet('yt_kind', ytKind);
    ytOverride = null;
    shownYtSrc = '';
    paintYt();
    if (ytOn) ytSync(true);
  }
  function toggleYtMode() {
    ytMode = ytMode === 'auto' ? 'manual' : 'auto';
    sSet('yt_mode', ytMode);
    if (ytMode === 'auto') {
      shownYtSrc = ''; ytOverride = null;
      paintYt();
      if (ytOn) ytSync(true);
    } else {
      paintYt();
      const inp = $('#ytUrl'); if (inp) { inp.value = sGet('yt_url', ''); inp.focus(); try { inp.select(); } catch (e) { } }
    }
  }
  function ytEmbedParse(text) {
    let u;
    try { u = new URL(/^https?:/i.test(text) ? text : 'https://' + text); } catch (e) { return null; }
    const host = u.hostname.replace(/^(www|m|music)\./, '');
    let id = '';
    if (host === 'youtu.be') id = u.pathname.slice(1);
    else if (host === 'youtube.com') id = u.searchParams.get('v') || (u.pathname.match(/^\/(?:shorts|live|embed)\/([^/]+)/) || [])[1] || '';
    else return null;
    if (id === 'videoseries') id = '';
    const list = u.searchParams.get('list');
    if (!/^[\w-]{11}$/.test(id)) id = '';
    if (!id && !list) return null;
    const q = new URLSearchParams();
    if (list) q.set('list', list);
    let sec = 0;
    const t = String(u.searchParams.get('t') || u.searchParams.get('start') || '').match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
    if (t) { sec = (+t[1] || 0) * 3600 + (+t[2] || 0) * 60 + (+t[3] || 0); if (sec) q.set('start', sec); }
    q.set('autoplay', '1');
    return { src: 'https://www.youtube.com/embed/' + (id || 'videoseries') + '?' + q.toString(), url: u.href, sec };
  }
  function ytPlayManual(text) {
    const v = ytEmbedParse(String(text || '').trim());
    if (!v) { toast('유튜브 영상 주소가 아니에요'); return; }
    if (ytMode !== 'manual') { ytMode = 'manual'; sSet('yt_mode', 'manual'); }
    paintYt();
    ytMount(v.src, v.url, { sec: v.sec, list: '', note: '' }, true);
    $('#ytOpen').textContent = '▶ 유튜브에서 열기 ↗';
    sSet('yt_url', v.url);
    const inp = $('#ytUrl'); if (inp) inp.value = v.url;
  }
  function jumpProblem(no, kind) {
    const p = D.problems[no]; if (!p) return;
    S.problem = no; sSet('problem', no);
    if (kind === 'solved') views[no] = 'solved'; else delete views[no];
    sSetJ('views', views);
    ytKind = 'cbt'; sSet('yt_kind', 'cbt');
    ytMode = 'auto'; sSet('yt_mode', 'auto');
    const sec = kind === 'solved' ? p.solvedSec : p.startSec;
    const part = PARTS[`circuit#${p.part}`] || {};
    const cb = (YT.circuit && YT.circuit.cbt) || {};
    const vid = (cb.parts && cb.parts[String(p.part)]) || part.videoId || '';
    const name = (YT.circuit && YT.circuit.name) || '회로이론';
    ytOverride = {
      vid, sec: Math.floor(Number(sec) || 0), kind: 'cbt',
      title: part.title || `PART ${pad2(p.part)} 기출풀이`, list: cb.list || '', note: p.note || '',
      label: `${name} · PART ${pad2(p.part)} ${p.no} ${kind === 'solved' ? '손글씨 풀이' : '문제'} · ${fmt(sec)}부터`
    };
    refreshCard(no);
    toast(kind === 'solved' ? `풀이 ${p.solvedLabel}부터 유튜브에서 재생` : `문제 ${p.startLabel}부터 유튜브에서 재생`);
    saveSnap();
    if (!ytOn) { setYtOn(true); }
    else { shownYtSrc = ''; paintYt(); ytSync(true); }
  }

  /* ───────────────────────── 렌더: 화면들 ───────────────────────── */

  function viewLib() {
    const st = overallStat();
    const subs = SUBJECTS.map((s, si) => {
      if (s.id === 'circuit') {
        const pct = st.total ? Math.round(st.marked / st.total * 100) : 0;
        return `<button type="button" class="subj-card" data-subj="${s.id}">
          <div class="subj-top">
            <span class="subj-no">${pad2(si + 1)}</span>
            <span class="subj-name">${esc(s.name)}</span>
            <span class="subj-pct">${st.marked}/${st.total}${st.x ? ` · ✕${st.x}` : ''}${st.t ? ` · △${st.t}` : ''}</span>
          </div>
          <div class="mini-bar"><i style="width:${pct}%"></i></div>
          <div class="subj-pct" style="margin-top:8px">p.${s.start}–${s.end} · PART ${s.parts.length}개 · 소현쌤 기출 ${st.total}문제</div>
        </button>`;
      }
      const badge = s.badge ? ` · ⓘ ${esc(s.badge)}` : '';
      return `<button type="button" class="subj-card" data-subj="${s.id}">
        <div class="subj-top">
          <span class="subj-no">${pad2(si + 1)}</span>
          <span class="subj-name">${esc(s.name)}</span>
          <span class="subj-pct">p.${s.start}–${s.end}</span>
        </div>
        <div class="mini-bar"><i style="width:0%"></i></div>
        <div class="subj-pct" style="margin-top:8px">PART ${s.parts.length}개 · 이론 강의·기출풀이 영상 연동${badge}</div>
      </button>`;
    }).join('');
    const circuit = SUBJ.circuit;
    const partChips = (circuit ? circuit.parts : []).map(p => {
      const rec = PARTS[`circuit#${p.no}`]; const c = countMarks(rec.problems); const n = rec.problems.length;
      return `<button type="button" class="pchip" data-quiz="circuit#${p.no}" title="${esc(p.items.join(' · '))}">
        <span class="pn">PART ${pad2(p.no)}</span><span class="pt">${esc(partLabelShort(p))}</span>
        <span class="pm">${n}문제${c.o ? ` · ○${c.o}` : ''}${c.t ? ` · △${c.t}` : ''}${c.x ? ` · ✕${c.x}` : ''}</span>
      </button>`;
    }).join('');
    const resumeLabel = BOOK.doc ? '📖 PDF 교재 이어보기' : '🔒 2025 PDF 바로 열기';
    const resumeDis = BOOK.loading ? ' disabled' : '';
    return `<div class="lib">
      <div class="lib-hero">
        <div class="lib-kick">2025 개정판 · 전기기사 필기 · PDF 1·2쪽 + 유튜브 같이 보기</div>
        <h2 class="lib-title">치트키 전자책 + 소현쌤 기출 99</h2>
        <p class="lib-sub">이론 ${BOOK.pages}쪽 · 6과목 ${TOTAL_PARTS} PART · 소현쌤 기출 ${st.total}문제(원본 캡처)</p>
        <div class="lib-stats">
          <div><b>${st.total}</b><span>소현쌤 기출</span></div>
          <div><b>${st.marked}</b><span>회독 표시한 문제</span></div>
          <div><b>${st.review}</b><span>다시 볼 문제 (△·✕)</span></div>
          <div><b>${BOOK.pages}</b><span>이론 쪽수</span></div>
        </div>
        <div class="btnrow">
          <button type="button" class="btn primary" id="resumeBtn"${resumeDis}>${resumeLabel}</button>
          <button type="button" class="btn" id="quiz99Btn">🎬 소현쌤 기출 99문제</button>
          <button type="button" class="btn ghost" id="tocBtn2">목차</button>
        </div>
      </div>
      ${BOOK.err ? `<div class="pmerr">${esc(BOOK.err)}</div>` : ''}
      <div class="sec-h"><b>과목 · 종이교재 쪽수</b><span class="rule"></span><span class="subj-pct">회로이론 회독 ${st.marked} / ${st.total}</span></div>
      <div class="lib-grid">${subs}</div>
      <div class="sec-h"><b>회로이론 · PART별 소현쌤 기출</b><span class="rule"></span><span class="subj-pct">${st.total}문제 · 오타 0% 원본 캡처</span></div>
      <div class="partchips">${partChips}</div>
    </div>`;
  }

  function viewRead() {
    if (!BOOK.doc) return `<div class="pdfstage"></div>`;
    const pages = visiblePages();
    const showToc = S.tocPanelOpen && !ytOn && tocPanelFits();
    return `<div class="reader${showToc ? '' : ' no-toc'}">
      <div class="pagecol">
        <div class="sheet" id="sheet">
          <div class="spread" id="spread">
            <div class="leaf" data-slot="0"><canvas aria-label="${pages[0]}쪽"></canvas></div>
            <div class="leaf" data-slot="1" ${S.spread < 2 ? 'hidden' : ''}><canvas aria-label="${pages[1] || ''}쪽"></canvas></div>
          </div>
        </div>
        <button type="button" class="sidenav prev" id="sidePrev" aria-label="이전 쪽" title="이전 쪽">‹</button>
        <button type="button" class="sidenav next" id="sideNext" aria-label="다음 쪽" title="다음 쪽">›</button>
      </div>
      ${showToc ? viewRtoc(false) : ''}
    </div>`;
  }

  const CYC_LEGEND = '<div class="cyc-legend"><span class="lg">회독</span> <b class="m-ok">○</b> 맞춤 · <b class="m-mb">△</b> 애매 · <b class="m-no">✕</b> 틀림</div>';

  function qCard(prob) {
    const no = prob.no;
    const solved = views[no] === 'solved';
    const m = marks[no] || '';
    const rev = !!revealed[no];
    const num = pad3(no);
    const cyc = [['o', '○', '맞춤'], ['t', '△', '애매'], ['x', '✕', '틀림']].map(([k, ch, word]) => {
      const on = m === k;
      const cls = on ? (k === 't' ? 'maybe on' : k === 'x' ? 'no on' : 'on') : '';
      return `<button type="button" data-mark="${k}" class="${cls}" aria-pressed="${on}" aria-label="${word}" title="${word}">${ch}</button>`;
    }).join('');
    const srcParts = [`PART ${pad2(prob.part)}`];
    if (prob.slidePage) srcParts.push(prob.slidePage);
    if (prob.startLabel) srcParts.push(prob.startLabel);
    const tag = prob.topic ? `<div class="qtagline" title="${esc(prob.topic)}">${esc(prob.topic)}</div>` : '';
    const img = solved ? prob.solvedImg : prob.problemImg;
    return `<article class="qcard${solved ? ' solved' : ''}${m ? ' marked-' + m : ''}" id="q-${no}" data-qid="${no}" data-part="${prob.subject}#${prob.part}">
      <div class="qhead">
        <div class="qno">${num.slice(0, -1)}<em>${num.slice(-1)}</em></div>
        <div class="mid">
          <div class="src">${esc(srcParts.join(' · '))}</div>
          ${tag}
        </div>
        <div class="hd-check">
          <div class="lab">회독</div>
          <div class="cyc">${cyc}</div>
        </div>
      </div>
      <figure class="qshot" title="누르면 크게 보기">
        <span class="shot-tag">${solved ? '손글씨 풀이' : '문제'}</span>
        <img loading="lazy" decoding="async" src="${esc(img)}" alt="${no}번 ${solved ? '손글씨 풀이' : '문제'} 화면">
      </figure>
      <div class="actrow">
        <button type="button" class="solbtn" data-toggle="view" aria-expanded="${solved}">${solved ? '⇄ 문제 화면 보기' : '⇄ 풀이 화면 보기'}</button>
        <button type="button" class="vbtn" data-jump="start" title="${esc(prob.startLabel)}부터 문제 화면 재생">▶ ${esc(prob.startLabel)} 문제 시작</button>
        <button type="button" class="vbtn" data-jump="solved" title="${esc(prob.solvedLabel)}부터 손글씨 풀이 재생">▶ ${esc(prob.solvedLabel)} 풀이 시작</button>
        <button type="button" class="hbtn" data-toggle="ans" aria-pressed="${rev}">${rev ? '정답 가리기' : '정답 보기'}</button>
      </div>
      <div class="ansbox" ${rev ? '' : 'hidden'}>
        <div class="ansbar"><span class="al">정답</span><span class="an">${esc(prob.answerLabel || '')}</span></div>
        ${prob.mark ? `<div class="av">${esc(prob.mark)}</div>` : ''}
        ${prob.note ? `<div class="an-note">※ ${esc(prob.note)}</div>` : ''}
      </div>
    </article>`;
  }
  function emptyListHtml() {
    return `<div class="quiz-empty">이 필터에 해당하는 문제가 없어요.<br><button type="button" data-clear-filter="1">전체 문제 보기</button></div>`;
  }
  function chipHtml(id, label, n, f, attr) {
    return `<button type="button" class="fchip${f === id ? ' on' : ''}" ${attr || 'data-f'}="${id}">${label}<span class="badge">${n}</span></button>`;
  }
  function viewQuizSec() {
    const key = S.part;
    const p = key ? PARTS[key] : null;
    if (!p) return `<div class="quiz-sec"><div class="quiz-empty">PART를 찾지 못했어요. 목차에서 다시 골라 주세요.</div></div>`;
    const s = SUBJ[p.sid];
    const f = getFilter(key);
    const c = quizCounts(p);
    const chips = chipHtml('all', '전체', c.all, f) + chipHtml('o', '○ 맞춤', c.o, f) + chipHtml('t', '△ 애매', c.t, f) + chipHtml('x', '✕ 틀림', c.x, f);
    const anyHidden = p.problems.some(no => !revealed[no]);
    return `<div class="quiz-sec">
      <div class="qtop">
        <div class="quiz-hd">
          <span class="kh">기출</span>
          <h2>PART ${pad2(p.no)} · ${esc(partLabelShort(p))}</h2>
          <span class="cnt">${p.problems.length}문제</span>
        </div>
        <div class="quiz-sub">
          ${esc(s.name)}<span class="sep">·</span>p.${p.start}${p.end > p.start ? `–${p.end}` : ''}<span class="sep">·</span>배러데이 소현쌤 핵심 기출 원본 캡처(오타 0%)
          <button type="button" class="hbtn" data-page="${p.start}">‹ 이론 p.${p.start}</button>
        </div>
      </div>
      <div class="qbar">
        <div class="filters" id="qFilters">${chips}</div>
        <button type="button" class="hbtn" id="ansToggleAll" ${p.problems.length ? '' : 'disabled'}>${anyHidden ? '정답 모두 보기' : '정답 모두 가리기'}</button>
      </div>
      ${CYC_LEGEND}
      <div id="qlist" class="qgrid"></div>
    </div>`;
  }
  function viewWrong() {
    const f = ['tx', 't', 'x'].indexOf(S.wrongFilter) >= 0 ? S.wrongFilter : 'tx';
    const picked = wrongPickedNos();
    const cTx = QALL.filter(q => { const m = marks[q.no]; return m === 't' || m === 'x'; }).length;
    const cT = QALL.filter(q => marks[q.no] === 't').length;
    const cX = QALL.filter(q => marks[q.no] === 'x').length;
    const chips = chipHtml('tx', '△·✕ 모두', cTx, f, 'data-wf') + chipHtml('t', '△ 애매', cT, f, 'data-wf') + chipHtml('x', '✕ 틀림', cX, f, 'data-wf');
    let body = '';
    if (!picked.length) {
      body = `<div class="quiz-empty">아직 △·✕로 표시한 문제가 없어요.<br>기출 화면에서 회독 버튼을 눌러 표시해 보세요.</div>`;
    } else {
      const circuit = SUBJ.circuit;
      (circuit ? circuit.parts : []).forEach(p => {
        const rec = PARTS[`circuit#${p.no}`];
        const qs = picked.map(no => D.problems[no]).filter(q => q && q.part === p.no);
        if (!qs.length) return;
        body += `<div class="pbar"><span>PART ${pad2(p.no)}</span> ${esc(partLabelShort(rec))}<em>${qs.length}</em></div>`;
        body += `<div class="qgrid">${qs.map(q => qCard(q)).join('')}</div>`;
      });
    }
    const anyHidden = picked.some(no => !revealed[no]);
    return `<div class="quiz-sec">
      <div class="quiz-hd"><span class="kh">오답</span><h2>오답노트</h2><span class="cnt">${picked.length}문제</span></div>
      <div class="quiz-sub">△(애매)와 ✕(틀림)로 표시한 회로이론 문제만 모아 다시 볼 수 있어요.</div>
      <div class="qbar">
        <div class="filters" id="wrongFilters">${chips}</div>
        ${picked.length ? `<button type="button" class="hbtn" id="ansToggleAll">${anyHidden ? '정답 모두 보기' : '정답 모두 가리기'}</button>` : ''}
      </div>
      ${CYC_LEGEND}
      ${body}
    </div>`;
  }
  function viewSet() {
    const t = S.theme === 'dark' ? 'dark' : 'paper';
    const pdfStatus = BOOK.doc ? `${BOOK.pages}쪽 · 이 탭에서 열림 (메모리)` : '🔒 잠김';
    return `<div class="sheet-card">
      <div class="quiz-hd"><span class="kh">설정</span><h2>읽기 설정</h2></div>
      <div class="set-row"><b>화면</b>
        <span class="seg" id="themeSeg">
          <button type="button" data-t="${'paper'}" class="${t === 'paper' ? 'on' : ''}">밝게</button>
          <button type="button" data-t="${'dark'}" class="${t === 'dark' ? 'on' : ''}">어둡게</button>
        </span></div>
      <div class="set-row"><b>기본 쪽 보기</b>
        <span class="seg" id="spSeg">
          <button type="button" data-sp="1" class="${S.prefSpread === 1 ? 'on' : ''}">1쪽</button>
          <button type="button" data-sp="2" class="${S.prefSpread === 2 ? 'on' : ''}">2쪽 펼침</button>
        </span></div>
      <div class="set-row"><b>이론 PDF</b><span class="subj-pct" id="setPdf">${pdfStatus}</span></div>
      <div class="btnrow">
        <button type="button" class="btn" id="backBtn">← 돌아가기</button>
        <button type="button" class="btn" id="lockBtn2">🔒 잠그기</button>
      </div>
      <p class="lib-sub" style="font-size:12.5px;margin-top:16px;line-height:1.7">
        회독 기록은 <b>이 탭 메모리에만</b> 저장됩니다. 보던 위치(쪽수·문제 번호)만 <b>숫자·짧은 코드</b>로 기기에 기억해 이어보기에 씁니다.
        교재는 <b>암호화된 파일(book2025.enc)</b>로 앱에 들어 있고, 비밀번호를 넣어 연 PDF는 <b>이 탭 메모리</b>에만 유지됩니다.
        잠그거나 탭을 닫으면 교재·회독 기록은 모두 지워지고 보던 위치만 남습니다.</p>
    </div>`;
  }

  /* ───────────────────────── 렌더 ───────────────────────── */
  function render() {
    document.documentElement.classList.toggle('dark', S.theme === 'dark');
    document.body.classList.toggle('yt-on', ytOn);
    const stage = $('#stage');
    stage.className = 'view-' + S.view;
    syncSpread(false);
    if (S.view === 'lib') stage.innerHTML = viewLib();
    else if (S.view === 'read') stage.innerHTML = viewRead();
    else if (S.view === 'quiz') stage.innerHTML = viewQuizSec();
    else if (S.view === 'wrong') stage.innerHTML = viewWrong();
    else if (S.view === 'set') stage.innerHTML = viewSet();
    if (S.view !== 'read') window.scrollTo(0, 0);
    afterRender();
    if (unlocked) saveSnap();     // 보던 위치 저장(이어보기)
  }

  function afterRender() {
    const bar = $('#barTitle'), bp = $('#barPg');
    const hb = $('#homeBtn'); if (hb) hb.classList.toggle('on', S.view === 'lib');
    const tb = $('#tocBtn'); if (tb) tb.classList.toggle('on', S.view === 'read' && (ytOn ? ytTocOpen : (tocPanelFits() && S.tocPanelOpen)));
    const sb = $('#setBtnTop'); if (sb) sb.classList.toggle('on', S.view === 'set');
    const wb = $('#wrongBtn'); if (wb) wb.classList.toggle('on', S.view === 'wrong');
    const rt = $('#readTools'); if (rt) rt.hidden = !(S.view === 'read' && !!BOOK.doc);

    if (S.view === 'read') {
      const bq = $('#barQuiz');
      if (!BOOK.doc) {
        /* 이론 잠금 화면: 제목만 두고 쪽수·기출 칩은 숨김 */
        bar.textContent = '전기기사 필기 치트키 2025';
        if (bp) bp.hidden = true;
        if (bq) { bq.hidden = true; bq.dataset.quiz = ''; }
        paintSpreadSeg();
        updateZoomUI();
        updateSideNav();
      } else {
        const info = PART_OF_PAGE[S.page] || visiblePages().map(n => PART_OF_PAGE[n]).find(Boolean) || null;
        const s = info ? SUBJ[info.subj] : (SUBJ[subjectOfPage(S.page)] || null);
        bar.textContent = s ? (info ? `${s.name} · PART ${pad2(info.part)}` : s.name) : '전기기사 필기 치트키 2025';
        if (bp) {
          bp.hidden = false;
          const pages = visiblePages().filter(n => n <= BOOK.pages);
          bp.textContent = pages.length > 1 ? `p.${pages[0]}–${pages[pages.length - 1]} / ${BOOK.pages}` : `p.${pages[0] || S.page} / ${BOOK.pages}`;
        }
        if (bq) {
          if (info && info.ref.problems.length) {
            bq.hidden = false;
            bq.dataset.quiz = `${info.subj}#${info.ref.no}`;
            bq.innerHTML = `이 PART 기출 <b>${info.ref.problems.length}</b> →`;
          } else { bq.hidden = true; bq.dataset.quiz = ''; }
        }
        paintSpreadSeg();
        updateZoomUI();
        updateSideNav();
        paintSpread();
      }
    } else if (S.view === 'quiz') {
      const p = S.part ? PARTS[S.part] : null;
      const sk = p ? p.sid : '';
      bar.textContent = p ? `${SUBJ_NAME[sk] || ''} · PART ${pad2(p.no)} 기출` : '기출';
      if (bp) bp.hidden = true;
      if (p) renderQuizList();
    } else if (S.view === 'wrong') {
      bar.textContent = '오답노트'; if (bp) bp.hidden = true;
    } else if (S.view === 'set') {
      bar.textContent = '설정'; if (bp) bp.hidden = true;
    } else {
      bar.textContent = '전기기사 필기 치트키 2025'; if (bp) bp.hidden = true;
    }

    document.body.classList.toggle('yt-on', ytOn);
    $('#ytPane').hidden = !ytOn;
    $('#ytGrip').hidden = !ytOn;
    $('#ytBtn').classList.toggle('on', ytOn);
    $('#ytBtn').setAttribute('aria-pressed', String(ytOn));
    document.documentElement.style.setProperty('--ytw', ytPct + 'vw');
    syncYtToc();
    paintYt();
    ytSync(false);

    const rb = $('#rtocBody');
    if (rb) {
      rb.onscroll = () => { tocScroll = rb.scrollTop; };
      requestAnimationFrame(scrollTocHere);
    }
  }

  function renderQuizList() {
    const list = $('#qlist'); if (!list) return;
    const p = S.part ? PARTS[S.part] : null; if (!p) return;
    const f = getFilter(S.part);
    const qs = p.problems.filter(no => matchFilter(no, f));
    list.innerHTML = qs.length ? qs.map(no => qCard(D.problems[no])).join('') : emptyListHtml();
    updateFilterCounts();
    updateAnsAllLabel();
  }
  function updateFilterCounts() {
    if (S.view === 'quiz' && S.part && PARTS[S.part]) {
      const c = quizCounts(PARTS[S.part]);
      $$('#qFilters .fchip').forEach(b => { const bd = $('.badge', b); if (bd) bd.textContent = c[b.dataset.f] != null ? c[b.dataset.f] : 0; });
    }
  }
  function updateAnsAllLabel() {
    const btn = $('#ansToggleAll'); if (!btn) return;
    let scope = [];
    if (S.view === 'quiz' && S.part && PARTS[S.part]) scope = PARTS[S.part].problems;
    else if (S.view === 'wrong') scope = wrongPickedNos();
    const anyHidden = scope.some(no => !revealed[no]);
    btn.textContent = anyHidden ? '정답 모두 보기' : '정답 모두 가리기';
    btn.disabled = scope.length === 0;
  }
  function toggleAnsAll() {
    let scope = [];
    if (S.view === 'quiz' && S.part && PARTS[S.part]) scope = PARTS[S.part].problems;
    else if (S.view === 'wrong') scope = wrongPickedNos();
    if (!scope.length) return;
    const anyHidden = scope.some(no => !revealed[no]);
    if (anyHidden) scope.forEach(no => { revealed[no] = 1; });
    else scope.forEach(no => { delete revealed[no]; });
    sSetJ('revealed', revealed);
    const y = window.scrollY; render(); window.scrollTo(0, y);
  }

  function refreshCard(no) {
    const card = document.getElementById('q-' + no); if (!card) return;
    const p = D.problems[no]; if (!p) return;
    const m = marks[no] || '';
    const solved = views[no] === 'solved';
    const rev = !!revealed[no];
    card.classList.toggle('solved', solved);
    card.classList.toggle('marked-o', m === 'o');
    card.classList.toggle('marked-t', m === 't');
    card.classList.toggle('marked-x', m === 'x');
    $$('.cyc button', card).forEach(b => {
      const k = b.dataset.mark; const on = m === k;
      b.className = on ? (k === 't' ? 'maybe on' : k === 'x' ? 'no on' : 'on') : '';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    const img = $('.qshot img', card);
    const want = solved ? p.solvedImg : p.problemImg;
    if (img && img.getAttribute('src') !== want) img.setAttribute('src', want);
    if (img) img.alt = `${no}번 ${solved ? '손글씨 풀이' : '문제'} 화면`;
    const st = $('.shot-tag', card); if (st) st.textContent = solved ? '손글씨 풀이' : '문제';
    const vb = $('[data-toggle="view"]', card);
    if (vb) { vb.setAttribute('aria-expanded', solved ? 'true' : 'false'); vb.textContent = solved ? '⇄ 문제 화면 보기' : '⇄ 풀이 화면 보기'; }
    const ab = $('[data-toggle="ans"]', card);
    if (ab) { ab.setAttribute('aria-pressed', rev ? 'true' : 'false'); ab.textContent = rev ? '정답 가리기' : '정답 보기'; }
    const box = $('.ansbox', card); if (box) box.hidden = !rev;
  }
  function toggleMark(no, k) {
    if (!D.problems[no] || ['o', 't', 'x'].indexOf(k) < 0) return;
    if (marks[no] === k) delete marks[no]; else marks[no] = k;
    sSetJ('marks', marks);
    S.problem = no; sSet('problem', no);
    if (S.view === 'wrong') { const y = window.scrollY; render(); window.scrollTo(0, y); return; }
    refreshCard(no);
    updateFilterCounts();
    updateAnsAllLabel();
    saveSnap();
  }
  function toggleView(no) {
    if (!D.problems[no]) return;
    if (views[no] === 'solved') delete views[no]; else views[no] = 'solved';
    sSetJ('views', views);
    S.problem = no; sSet('problem', no);
    refreshCard(no);
    saveSnap();
  }
  function toggleAns(no) {
    if (!D.problems[no]) return;
    if (revealed[no]) delete revealed[no]; else revealed[no] = 1;
    sSetJ('revealed', revealed);
    S.problem = no; sSet('problem', no);
    refreshCard(no);
    updateAnsAllLabel();
  }
  function setFilter(f) {
    if (!S.part || !PARTS[S.part]) return;
    if (['all', 'o', 't', 'x'].indexOf(f) < 0) return;
    S.filters[S.part] = f;
    sSetJ('filters', S.filters);
    if (S.part.indexOf('circuit#') === 0) sSet('filter', f);   // 기존 전역 filter 키와 호환
    $$('#qFilters .fchip').forEach(b => b.classList.toggle('on', b.dataset.f === f));
    renderQuizList();
  }

  /* ───────────────────────── 이동 ───────────────────────── */
  function syncPageContext() {
    const sid = subjectOfPage(S.page);
    if (sid) {
      S.subject = sid; sSet('subject', sid);
      const rec = PART_OF_PAGE[S.page];
      if (rec) { partMap[sid] = rec.part; sSetJ('part', partMap); }
    }
    sSet('page', S.page);
  }
  function openPage(n) {
    navTick++;
    closeDrawer();
    ytOverride = null;
    S.view = 'read';
    S.page = clamp(Math.round(Number(n)) || 1, 1, BOOK.pages);
    syncPageContext();
    render();
  }
  function goPages(delta) {
    if (S.view !== 'read' || !BOOK.doc) return;
    const step = clamp(S.spread, 1, 2);
    const next = clamp(S.page + delta * step, 1, BOOK.pages);
    if (next === S.page) return;
    navTick++;
    S.page = next;
    ytOverride = null;
    syncPageContext();
    render();
  }
  function openQuiz(sk, pn) {
    const key = `${sk}#${pn}`;
    const p = PARTS[key];
    if (!p || !p.problems.length) { toast('이 PART에는 기출 문제가 없어요'); return; }
    navTick++;
    closeDrawer();
    ytOverride = null;
    S.part = key; S.view = 'quiz'; S.subject = sk;
    if (!S.problem || p.problems.indexOf(S.problem) < 0) S.problem = p.problems[0];
    partMap[sk] = pn; sSetJ('part', partMap);
    sSet('subject', sk);
    if (S.problem) sSet('problem', S.problem);
    render();
  }
  function openWrong() { navTick++; closeDrawer(); ytOverride = null; S.view = 'wrong'; render(); }
  function openSet() { navTick++; closeDrawer(); S.view = 'set'; render(); }
  function goHome() { navTick++; closeDrawer(); ytOverride = null; S.view = 'lib'; render(); sSet('page', S.page); }

  /* ───────────────────────── 목차 서랍 ───────────────────────── */
  function openDrawer() {
    const dr = $('#drawer'); if (!dr) return;
    dr.hidden = false;
    const herePage = S.view === 'read' ? S.page : null;
    const hereQuiz = S.view === 'quiz' ? S.part : null;
    const st = overallStat();
    $('#drBody').innerHTML = SUBJECTS.map(s => {
      const pct = s.id === 'circuit' ? `${st.marked}/${st.total}` : `PART ${s.parts.length}개`;
      const rows = s.parts.map(p => {
        const rec = PARTS[`${s.id}#${p.no}`];
        const c = countMarks(rec.problems); const seen = c.o + c.t + c.x;
        const here = (herePage != null && herePage >= p.start && herePage <= p.end) || (hereQuiz === `${s.id}#${p.no}`);
        return `<div class="row${here ? ' here' : ''}">
          <span class="cno">${pad2(p.no)}</span>
          <span class="ct" title="${esc(p.items.join(' · '))}">${esc(partLabelShort(p))}</span>
          <span class="cp">p.${p.start}</span>
          <button type="button" data-go-page="${p.start}">이론</button>
          ${rec.problems.length ? `<button type="button" class="q" data-go-quiz="${s.id}#${p.no}">기출 ${seen}/${rec.problems.length}</button>` : ''}
        </div>`;
      }).join('');
      const ex = s.extras.map(x => `<div class="row"><span class="cno">부록</span><span class="ct">${esc(x.label)}</span><span class="cp">p.${x.start}</span><button type="button" data-go-page="${x.start}">이론</button></div>`).join('');
      return `<div class="dr-subj"><button type="button" data-go-page="${s.first || s.start}">${esc(s.name)}<span class="pct">${pct}</span></button><div class="dr-ch">${rows}${ex}</div></div>`;
    }).join('');
  }
  function closeDrawer() { const d = $('#drawer'); if (d) d.hidden = true; }

  /* ───────────────────────── 전체화면 ───────────────────────── */
  function fsElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement || null;
  }
  function fsApi() {
    const d = document.documentElement;
    return {
      request: d.requestFullscreen || d.webkitRequestFullscreen || d.msRequestFullscreen || null,
      exit: document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen || null
    };
  }
  function fsSync() {
    const on = !!fsElement();
    const b = $('#fsBtn'); if (!b) return;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    const label = on ? '전체화면 종료' : '전체화면';
    b.title = label; b.setAttribute('aria-label', label);
    document.documentElement.classList.toggle('is-fs', on);
  }
  function fsRepaint() {
    setTimeout(() => {
      if (S.view !== 'read' || !BOOK.doc) return;
      if (syncSpread(false)) render(); else paintSpread();
    }, 160);
  }
  async function fsToggle() {
    const api = fsApi();
    try {
      if (fsElement()) { if (api.exit) await api.exit.call(document); return; }
      if (!api.request) { toast('이 브라우저는 전체화면을 지원하지 않아요'); return; }
      const r = api.request.call(document.documentElement, { navigationUI: 'hide' });
      if (r && typeof r.then === 'function') await r;
    } catch (e) {
      console.warn('fullscreen fail', e);
      toast('전체화면으로 바꾸지 못했어요 · 창 전체화면(F11)을 써 주세요');
    }
    fsSync();
    fsRepaint();
  }

  /* ───────────────────────── 토스트 · 그림 확대 ───────────────────────── */
  function toast(msg) {
    let t = $('#toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; t.id = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2200);
  }
  function openZoom(html) {
    closeZoom();
    const d = document.createElement('div');
    d.className = 'zoom'; d.id = 'zoom';
    d.style.cssText = 'position:fixed;inset:0;z-index:110;background:rgba(20,14,12,.78);display:grid;place-items:center;padding:16px;cursor:zoom-out';
    d.innerHTML = `<div style="background:#fff;border-radius:14px;padding:12px;max-width:min(1200px,96vw);max-height:94vh;overflow:auto">${html}</div>`;
    document.body.appendChild(d);
    d.onclick = closeZoom;
  }
  function closeZoom() { const z = $('#zoom'); if (z) z.remove(); }

  /* ───────────────────────── 이벤트 (위임) ───────────────────────── */
  function onRtocClose() {
    if (ytOn && (S.view === 'read' || S.view === 'quiz')) {
      ytTocOpen = false; sSet('yt_toc', '0'); render();
      toast('영상 아래 목차를 접었어요 · 위 목차 버튼으로 다시 열 수 있어요');
    } else {
      S.tocPanelOpen = false; sSet('toc_open', '0'); render();
      toast('오른쪽 목차를 접었어요 · 위 목차 버튼으로 다시 열 수 있어요');
    }
  }
  function handleTocBtn() {
    if (S.view === 'read' && (ytOn || tocPanelFits())) {
      if (ytOn) { ytTocOpen = !ytTocOpen; sSet('yt_toc', ytTocOpen ? '1' : '0'); render(); }
      else { S.tocPanelOpen = !S.tocPanelOpen; sSet('toc_open', S.tocPanelOpen ? '1' : '0'); render(); }
      return;
    }
    if ($('#drawer').hidden) openDrawer(); else closeDrawer();
  }
  function onDocClick(e) {
    const t = e.target; if (!t || !t.closest) return;
    if (t.closest('[data-close]')) { closeDrawer(); return; }
    const dp = t.closest('[data-go-page]'); if (dp) { openPage(parseInt(dp.dataset.goPage, 10)); return; }
    const dq = t.closest('[data-go-quiz]'); if (dq) { const a = dq.dataset.goQuiz.split('#'); openQuiz(a[0], parseInt(a[1], 10)); return; }
    const ts = t.closest('[data-toc-subj]'); if (ts) { toggleTocSubj(ts); return; }
    const tp = t.closest('[data-toc-page]'); if (tp) { openPage(parseInt(tp.dataset.tocPage, 10)); if (ytOn) ytSync(true); return; }
    if (t.closest('[data-rtoc-close]')) { onRtocClose(); return; }
    if (t.closest('#resumeBtn')) { openPage(S.page || 1); return; }
    if (t.closest('#lockBtn2')) { lockNow('btn'); return; }
    if (t.closest('#quiz99Btn')) { openQuiz('circuit', 1); return; }
    if (t.closest('#tocBtn2')) { openDrawer(); return; }
    if (t.closest('#backBtn')) { goHome(); return; }
    if (t.closest('#ansToggleAll')) { toggleAnsAll(); return; }
    if (t.closest('#sidePrev')) { goPages(-1); return; }
    if (t.closest('#sideNext')) { goPages(1); return; }
    if (t.closest('#pzOut')) { setZoom(S.zoom / 1.15); return; }
    if (t.closest('#pzIn')) { setZoom(S.zoom * 1.15); return; }
    if (t.closest('#pzFit')) { setZoom(1); return; }
    const spb = t.closest('#spreadSeg button'); if (spb) { setSpread(parseInt(spb.dataset.sp, 10)); return; }
    const spb2 = t.closest('#spSeg button'); if (spb2) { setSpread(parseInt(spb2.dataset.sp, 10)); return; }
    const thb = t.closest('#themeSeg button'); if (thb) { S.theme = thb.dataset.t === 'dark' ? 'dark' : 'paper'; sSet('theme', S.theme); render(); return; }
    const ykb = t.closest('[data-ytk]'); if (ykb && !ykb.disabled) { setYtKind(ykb.dataset.ytk); return; }
    if (t.closest('#barQuiz')) { const bq = $('#barQuiz'); if (bq && bq.dataset.quiz) { const a = bq.dataset.quiz.split('#'); openQuiz(a[0], parseInt(a[1], 10)); } return; }
    const sc = t.closest('[data-subj]'); if (sc) { const s = SUBJ[sc.dataset.subj]; if (s) openPage(s.first || s.start); return; }
    const qq = t.closest('[data-quiz]'); if (qq) { const a = qq.dataset.quiz.split('#'); openQuiz(a[0], parseInt(a[1], 10)); return; }
    const pgb = t.closest('[data-page]'); if (pgb) { openPage(parseInt(pgb.dataset.page, 10)); return; }
    if (t.closest('[data-clear-filter]')) { setFilter('all'); return; }
    const fc = t.closest('#qFilters .fchip'); if (fc) { setFilter(fc.dataset.f); return; }
    const wf = t.closest('[data-wf]'); if (wf) { S.wrongFilter = wf.dataset.wf; sSet('wrong_filter', S.wrongFilter); const y = window.scrollY; render(); window.scrollTo(0, y); return; }
    const card = t.closest('.qcard');
    if (card) {
      const no = card.dataset.qid; if (!D.problems[no]) return;
      const mk = t.closest('[data-mark]'); if (mk) { toggleMark(no, mk.dataset.mark); return; }
      const tg = t.closest('[data-toggle]');
      if (tg) { if (tg.dataset.toggle === 'view') toggleView(no); else if (tg.dataset.toggle === 'ans') toggleAns(no); return; }
      const jp = t.closest('[data-jump]'); if (jp) { jumpProblem(no, jp.dataset.jump); return; }
      const shot = t.closest('.qshot');
      if (shot) {
        const im = shot.querySelector('img'); if (!im) return;
        openZoom(`<img src="${esc(im.getAttribute('src') || '')}" alt="${esc(im.alt || '')}" style="display:block;max-width:100%;height:auto">`);
        return;
      }
      return;
    }
  }

  let rzTimer = 0;
  function onKeyDown(e) {
    /* 잠금 화면(404)에서는 Esc 로 숨은 비밀번호 칸을 닫는 것만 */
    if (!unlocked) {
      if (e.key === 'Escape' && nfOpen) { e.preventDefault(); gateCloseField(); }
      return;
    }
    const t = e.target; const tag = (t && t.tagName) || '';
    if (e.key === 'Escape') { if (!$('#drawer').hidden) closeDrawer(); else closeZoom(); return; }
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || (t && t.isContentEditable)) return;
    if (e.key === 'f' || e.key === 'F') { e.preventDefault(); fsToggle(); return; }
    if (e.key === 'm' || e.key === 'M') { e.preventDefault(); if ($('#drawer').hidden) openDrawer(); else closeDrawer(); return; }
    if (S.view === 'read' && BOOK.doc) {
      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); goPages(1); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); goPages(-1); }
      else if (e.key === 'Home') { e.preventDefault(); openPage(1); }
      else if (e.key === 'End') { e.preventDefault(); openPage(BOOK.pages); }
      else if (e.key === '+' || e.key === '=') { e.preventDefault(); setZoom(S.zoom * 1.15); }
      else if (e.key === '-' || e.key === '_') { e.preventDefault(); setZoom(S.zoom / 1.15); }
      else if (e.key === '0') { e.preventDefault(); setZoom(1); }
    }
  }

  function bindStatic() {
    $('#homeBtn').addEventListener('click', goHome);
    $('#tocBtn').addEventListener('click', handleTocBtn);
    $('#ytBtn').addEventListener('click', () => setYtOn(!ytOn));
    $('#fsBtn').addEventListener('click', fsToggle);
    $('#wrongBtn').addEventListener('click', openWrong);
    $('#setBtnTop').addEventListener('click', openSet);
    $('#autoLockBtn').addEventListener('click', () => setAutoLock(!autoLock));
    $('#ytClose').addEventListener('click', () => setYtOn(false));
    $('#ytModeBtn').addEventListener('click', toggleYtMode);
    $('#ytForm').addEventListener('submit', e => { e.preventDefault(); ytPlayManual($('#ytUrl').value); });
    $('#drClose').addEventListener('click', closeDrawer);
    /* ── 404 위장 잠금 화면: 404 더블클릭 → 비밀번호 칸, 새로고침 버튼, 잠그기 ── */
    const gf = $('#gateForm');
    if (gf) gf.addEventListener('submit', e => { e.preventDefault(); unlockGate($('#pw').value); });
    const num = $('#nfNum');
    if (num) num.addEventListener('dblclick', gateToggleField);
    const rel = $('#nfReload');
    if (rel) rel.addEventListener('click', () => location.reload());
    const lk = $('#lockBtn');
    if (lk) lk.addEventListener('click', () => lockNow('btn'));
    document.addEventListener('input', e => {
      if (e.target && e.target.id === 'pw' && GATE.err) {
        GATE.err = '';
        const m = $('#gateMsg'); if (m) { m.textContent = ''; m.classList.remove('err'); }
      }
    });
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKeyDown);

    /* 무조작 감지: 어디서든(캡처 단계) 움직임을 세고, 탭이 숨으면 즉시 잠근다 */
    ACTIVITY_EVENTS.forEach(ev => document.addEventListener(ev, noteActivity, { passive: true, capture: true }));
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') { if (unlocked && autoLock) lockNow('hidden'); return; }
      if (unlocked && autoLock) idleRecheck();
    });

    /* 영상 칸 경계선 끌기: 25~74% (기본·더블클릭 리셋 66%) */
    const grip = $('#ytGrip');
    function setW(v) { ytPct = clamp(v, YT_MIN, YT_MAX); document.documentElement.style.setProperty('--ytw', ytPct + 'vw'); }
    function endDrag() {
      if (!grip.classList.contains('drag')) return;
      grip.classList.remove('drag'); document.body.classList.remove('yt-drag');
      sSet('yt_w', String(ytPct));
      if (S.view === 'read' && BOOK.doc) { if (syncSpread(true)) render(); else paintSpread(); }
    }
    grip.addEventListener('pointerdown', e => {
      e.preventDefault();
      try { grip.setPointerCapture(e.pointerId); } catch (_) { }
      grip.classList.add('drag'); document.body.classList.add('yt-drag');
    });
    grip.addEventListener('pointermove', e => { if (grip.classList.contains('drag')) setW((window.innerWidth - e.clientX) / window.innerWidth * 100); });
    grip.addEventListener('pointerup', endDrag);
    grip.addEventListener('pointercancel', endDrag);
    grip.addEventListener('dblclick', () => { setW(YT_DEF); sSet('yt_w', String(YT_DEF)); if (S.view === 'read' && BOOK.doc) { if (syncSpread(true)) render(); else paintSpread(); } });

    window.addEventListener('resize', () => {
      clearTimeout(rzTimer);
      rzTimer = setTimeout(() => {
        if (S.view !== 'read' || !BOOK.doc) return;
        if (syncSpread(true)) render(); else paintSpread();
      }, 140);
    });
    ['fullscreenchange', 'webkitfullscreenchange', 'msfullscreenchange'].forEach(ev =>
      document.addEventListener(ev, () => { fsSync(); fsRepaint(); }));
    fsSync();
  }

  /* ───────────────────────── 시작 ───────────────────────── */
  async function boot() {
    /* 이 탭 메모리에서만 시작한다(저장소 없음) — 항상 종이 테마·1쪽 보기 기본값 */
    S.theme = 'paper';
    document.documentElement.classList.remove('dark');
    S.prefSpread = 1;
    S.spread = 1;
    S.zoom = 1;
    S.page = 1;
    S.subject = 'circuit';
    S.tocPanelOpen = true;
    ytTocOpen = false;
    S.filters = {};
    S.wrongFilter = 'tx';
    autoLock = true;            // 처음 열었을 때는 무조건 ON
    paintAutoLock();
    if (!ytKind) ytKind = 'cbt';

    bindStatic();

    /* 모드 버튼 초기 상태 */
    const mb = $('#ytModeBtn'); if (mb) { mb.textContent = ytMode === 'manual' ? '자동 연동' : '직접 입력'; mb.classList.toggle('on', ytMode === 'manual'); }
    const yf = $('#ytForm'); if (yf) yf.hidden = ytMode !== 'manual';
    document.documentElement.style.setProperty('--ytw', ytPct + 'vw');

    syncSpread(false);
    /* 처음에는 항상 404 잠금 화면으로 시작 — 404 숫자 더블클릭 → 코드 → book2025.enc 복호화 → enterApp() */
    document.title = '404 Not Found';
    $('#gate').hidden = false;
    $('#bar').hidden = true;
    $('#nfUnlock').hidden = true;
    nfOpen = false;
    BOOK.loading = false;
    unlocked = false;
  }

  /* 검증용 상태 노출 */
  window.ebook25ipad = {
    state() {
      const sp = $('#spread');
      const gm = $('#gateMsg');
      return {
        view: S.view, page: S.page, part: S.part, problem: S.problem, subject: S.subject,
        prefSpread: S.prefSpread, spread: S.spread, zoom: S.zoom, theme: S.theme,
        tocPanelOpen: S.tocPanelOpen, ytTocOpen: ytTocOpen, ytOn: ytOn, ytKind: ytKind, ytMode: ytMode,
        ytLabel: ($('#ytAuto') || {}).textContent || '', ytSrc: shownYtSrc,
        ytOverride: ytOverride ? { vid: ytOverride.vid, sec: ytOverride.sec, label: ytOverride.label } : null,
        marks: Object.assign({}, marks), views: Object.assign({}, views), revealed: Object.assign({}, revealed),
        filter: S.part ? getFilter(S.part) : 'all', wrongFilter: S.wrongFilter,
        barTitle: ($('#barTitle') || {}).textContent || '', barPg: ($('#barPg') || {}).textContent || '',
        rendered: sp ? (sp.dataset.rendered || '') : '',
        unlocked: unlocked, title: document.title, idleMs: IDLE_LOCK_MS, lastActiveAt: lastActiveAt,
        autoLock: autoLock, snap: lastSnap ? Object.assign({}, lastSnap) : null,
        stored: (() => { try { return localStorage.getItem(ST_KEY); } catch (e) { return null; } })(),
        gate: {
          hidden: $('#gate').hidden, nfOpen: nfOpen, inputHidden: $('#nfUnlock').hidden,
          busy: GATE.busy, phase: GATE.phase, err: GATE.err,
          msg: gm ? gm.textContent : '', msgErr: !!(gm && gm.classList.contains('err')),
          progHidden: $('#gateProg').hidden, progText: ($('#gpText') || {}).textContent || ''
        },
        enc: { unlocked: !!BOOK.doc, source: BOOK.source, busy: GATE.busy, phase: GATE.phase, err: GATE.err }
      };
    },
    pdfState() {
      const leaves = $$('#spread .leaf').filter(l => !l.hidden);
      return {
        loading: BOOK.loading, hasDoc: !!BOOK.doc, locked: !BOOK.doc, source: BOOK.source,
        pages: BOOK.pages, err: BOOK.err,
        w: BOOK.w, h: BOOK.h,
        canvasA: ($('#spread .leaf[data-slot="0"] canvas') || {}).dataset ? ($('#spread .leaf[data-slot="0"] canvas').dataset.page || '') : '',
        shown: leaves.map(l => { const c = l.querySelector('canvas'); return c ? c.dataset.page || '' : ''; }),
        rendered: ($('#spread') || {}).dataset ? ($('#spread').dataset.rendered || '') : ''
      };
    },
    ytTarget() { return ytTarget(); }
  };

  document.addEventListener('DOMContentLoaded', boot);
})();
