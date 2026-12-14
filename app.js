/* ============ СОСТОЯНИЕ ============ */
const store = {
    theme: localStorage.getItem('pg_theme') || null,
    read: JSON.parse(localStorage.getItem('pg_read') || '{}'),
    stats: JSON.parse(localStorage.getItem('pg_stats') || '{}')
};

const nav = {
    view: 'home',
    subjectId: null,
    sectionId: null,
    topicId: null,
    tab: 'theory',
    deck: [],
    pos: 0,
    filterTopicId: null
};

/* ============ ТЕМА ============ */
function initTheme() {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const t = store.theme || (prefersDark ? 'dark' : 'light');
    applyTheme(t);
    document.getElementById('themeToggle').addEventListener('click', () => {
        const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        const next = cur === 'dark' ? 'light' : 'dark';
        applyTheme(next); store.theme = next;
        localStorage.setItem('pg_theme', next);
    });
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
        if (!store.theme) applyTheme(e.matches ? 'dark' : 'light');
    });
}
function applyTheme(t) {
    if (t === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
}

/* ============ ХЕДЕР ============ */
function setHeader(title, backLabel, onBack) {
    const h = document.getElementById('headerTitle');
    const b = document.getElementById('backBtn');
    if (title) { h.textContent = title; h.style.visibility = 'visible'; }
    else h.style.visibility = 'hidden';
    if (backLabel) {
        b.style.display = 'flex';
        document.getElementById('backLabel').textContent = backLabel;
        b.onclick = onBack;
    } else b.style.display = 'none';
}

/* ============ РЕНДЕР ============ */
const view = () => document.getElementById('view');

function render() {
    const v = view();
    v.innerHTML = '';
    v.scrollTop = 0;

    if (nav.view === 'home') { setHeader(null, null, null); renderHome(v); }
    else if (nav.view === 'subject') { setHeader(getSubject().title, 'Предметы', goHome); renderSubject(v); }
    else if (nav.view === 'section') { setHeader(getSection().title, getSubject().title, () => { nav.view = 'subject'; render(); }); renderSection(v); }
    else if (nav.view === 'reader') { setHeader(getTopic().title, getSection().title, () => { nav.view = 'section'; render(); }); renderReader(v); }

    const inner = v.querySelector('.view-inner');
    if (inner) inner.classList.add('view-fade');
}

function renderHome(v) {
    const wrap = el('div', 'view-inner');
    wrap.appendChild(el('h1', 'page-title', 'Подготовка'));
    const list = el('div', 'hub-list');
    DATA.subjects.forEach(s => {
        const c = el('div', 'hub-card');
        c.innerHTML = `
            <div class="hub-icon" style="background:${s.color}">${s.icon}</div>
            <div class="hub-body">
                <div class="hub-name">${s.title}</div>
                <div class="hub-tag">${s.description}</div>
            </div>
            <div class="hub-arrow">${chev()}</div>`;
        c.addEventListener('click', () => {
            nav.view = 'subject'; nav.subjectId = s.id; nav.tab = 'theory'; nav.filterTopicId = null;
            render();
        });
        list.appendChild(c);
    });
    wrap.appendChild(list);
    v.appendChild(wrap);
}

function renderSubject(v) {
    const s = getSubject();
    const wrap = el('div', 'view-inner');
    wrap.style.setProperty('--accent', s.color);
    wrap.style.setProperty('--accent-soft', hexToRgba(s.color, 0.08));

    const seg = el('div', 'segmented');
    const t1 = el('button', nav.tab === 'theory' ? 'active' : '', 'Теория');
    const t2 = el('button', nav.tab === 'cards' ? 'active' : '', 'Карточки');
    t1.onclick = () => { nav.tab = 'theory'; render(); };
    t2.onclick = () => { nav.tab = 'cards'; nav.filterTopicId = null; buildDeck(); render(); };
    seg.append(t1, t2);
    wrap.appendChild(seg);

    if (nav.tab === 'theory') renderTheory(wrap, s);
    else renderCards(wrap, s);

    v.appendChild(wrap);
}

function renderTheory(wrap, s) {
    const done = store.read[s.id] || [];
    s.sections.forEach(sec => {
        const grp = el('div', 'group');
        grp.innerHTML = `<div class="group-label">${sec.title}</div>`;
        sec.topics.forEach(t => {
            const row = el('div', 'row');
            const isDone = done.includes(t.id);
            row.innerHTML = `
                <div class="row-dot ${isDone ? 'done' : ''}" style="width:9px;height:9px;border-radius:50%;border:1.5px solid var(--text-3);flex-shrink:0;${isDone ? 'background:var(--success);border-color:var(--success)' : ''}"></div>
                <div class="row-title">${t.title}</div>
                <div class="row-chev">${chev()}</div>`;
            row.onclick = () => {
                nav.view = 'reader'; nav.sectionId = sec.id; nav.topicId = t.id;
                markRead(s.id, t.id);
                render();
            };
            grp.appendChild(row);
        });
        wrap.appendChild(grp);
    });
}

function renderSection(v) {
    const s = getSubject(), sec = getSection();
    const wrap = el('div', 'view-inner');
    wrap.style.setProperty('--accent', s.color);
    wrap.style.setProperty('--accent-soft', hexToRgba(s.color, 0.08));

    const head = el('div', 'mod-head');
    head.innerHTML = `<div class="mod-title">${sec.title}</div><div class="mod-sub">${s.title}</div>`;
    wrap.appendChild(head);

    const grp = el('div', 'group');
    sec.topics.forEach(t => {
        const row = el('div', 'row');
        row.innerHTML = `
            <div class="row-title">${t.title}</div>
            <div class="row-chev">${chev()}</div>`;
        row.onclick = () => {
            nav.view = 'reader'; nav.topicId = t.id;
            markRead(s.id, t.id);
            render();
        };
        grp.appendChild(row);
    });
    wrap.appendChild(grp);
    v.appendChild(wrap);
}

function renderReader(v) {
    const s = getSubject(), sec = getSection(), t = getTopic();
    const wrap = el('div', 'view-inner');
    wrap.style.setProperty('--accent', s.color);
    wrap.style.setProperty('--accent-soft', hexToRgba(s.color, 0.08));

    const rc = el('div', 'reader-content');
    rc.innerHTML = `<h1 class="reader-title">${t.title}</h1><div class="reader-body">${t.content}</div>`;
    wrap.appendChild(rc);

    const pin = el('button', 'pin-btn', 'Закрепить на карточках');
    pin.onclick = () => {
        nav.view = 'subject'; nav.tab = 'cards'; nav.filterTopicId = t.id;
        buildDeck();
        render();
        toast('Колода по теме «' + t.title + '»');
    };
    wrap.appendChild(pin);

    const all = el('button', 'pin-btn secondary', 'Все карточки предмета');
    all.onclick = () => {
        nav.view = 'subject'; nav.tab = 'cards'; nav.filterTopicId = null;
        buildDeck();
        render();
    };
    wrap.appendChild(all);

    v.appendChild(wrap);
}

/* ============ КОЛОДА ============ */
function buildDeck() {
    const s = getSubject();
    let cards = [];
    if (s.cards) {
        s.cards.forEach(c => {
            if (nav.filterTopicId && c.topicId !== nav.filterTopicId) return;
            cards.push({ ...c });
        });
    }
    nav.deck = shuffle(cards);
    nav.pos = 0;
}

function renderCards(wrap, s) {
    if (!nav.deck.length) {
        wrap.innerHTML = '<div class="empty-state" style="text-align:center;padding:60px 20px;color:var(--text-3)"><p>Карточки для этого предмета пока не добавлены</p></div>';
        return;
    }
    const total = nav.deck.length;

    const bar = el('div', 'deck-progress');
    const fill = el('span');
    fill.style.width = Math.round((nav.pos / total) * 100) + '%';
    bar.appendChild(fill);
    wrap.appendChild(bar);

    if (nav.pos >= total) { renderDone(wrap, s); return; }

    const card = nav.deck[nav.pos];
    const stage = el('div', 'deck-stage');
    const dc = el('div', 'deck-card');
    dc.innerHTML = `
        <div class="deck-inner">
            <div class="deck-face deck-front">
                <div class="deck-tag">${s.title}</div>
                <div class="deck-q">${card.q}</div>
                <div class="deck-hint">Нажмите, чтобы перевернуть</div>
            </div>
            <div class="deck-face deck-back">
                <div class="deck-a">${card.a}${card.note ? '<span class="sub">' + card.note + '</span>' : ''}</div>
            </div>
        </div>`;
    dc.onclick = () => dc.classList.toggle('flipped');
    stage.appendChild(dc);
    wrap.appendChild(stage);

    const act = el('div', 'deck-actions');
    const again = el('button', 'btn-again', 'Снова');
    const hard = el('button', 'btn-hard', 'Сложно');
    const known = el('button', 'btn-known', 'Знаю');
    again.onclick = (e) => { e.stopPropagation(); mark(card.id, 'again'); nav.deck.push(nav.deck.splice(nav.pos, 1)[0]); render(); };
    hard.onclick = (e) => { e.stopPropagation(); mark(card.id, 'hard'); nav.deck.push(nav.deck.splice(nav.pos, 1)[0]); render(); };
    known.onclick = (e) => { e.stopPropagation(); mark(card.id, 'known'); nav.pos++; render(); };
    act.append(again, hard, known);
    wrap.appendChild(act);
}

function renderDone(wrap, s) {
    const d = el('div', 'deck-done');
    d.innerHTML = `
        <div class="check"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17L4 12"/></svg></div>
        <h3>Готово</h3>
        <p>Колода по предмету «${s.title}» пройдена.</p>`;
    const again = el('button', 'pin-btn', 'Пройти заново');
    again.onclick = () => { buildDeck(); render(); };
    d.appendChild(again);
    wrap.appendChild(d);
}

function mark(id, status) { store.stats[id] = status; localStorage.setItem('pg_stats', JSON.stringify(store.stats)); }
function markRead(subjectId, topicId) {
    if (!store.read[subjectId]) store.read[subjectId] = [];
    if (!store.read[subjectId].includes(topicId)) {
        store.read[subjectId].push(topicId);
        localStorage.setItem('pg_read', JSON.stringify(store.read));
    }
}

/* ============ НАВИГАЦИЯ ============ */
function goHome() { nav.view = 'home'; nav.subjectId = null; nav.sectionId = null; nav.topicId = null; render(); }

/* ============ УТИЛИТЫ ============ */
function getSubject() { return DATA.subjects.find(s => s.id === nav.subjectId); }
function getSection() { return getSubject().sections.find(s => s.id === nav.sectionId); }
function getTopic() { return getSection().topics.find(t => t.id === nav.topicId); }
function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }
function chev() { return '<svg width="8" height="14" viewBox="0 0 8 14" fill="none"><path d="M1 1L6 7L1 13" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function hexToRgba(hex, a) { const n = parseInt(hex.slice(1), 16); return 'rgba(' + ((n>>16)&255) + ',' + ((n>>8)&255) + ',' + (n&255) + ',' + a + ')'; }

/* ============ TOAST ============ */
let tt;
function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 1800); }

/* ============ СТАРТ ============ */
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    render();
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
    }
});
