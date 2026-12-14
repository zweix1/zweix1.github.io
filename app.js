/* ============================================
   СОСТОЯНИЕ
   ============================================ */
const state = {
    currentSubject: null,
    currentSection: null,
    currentTopic: null,
    navigationStack: ['home'],
    favorites: JSON.parse(localStorage.getItem('pwa_favorites') || '[]')
};

/* ============================================
   ИНИЦИАЛИЗАЦИЯ
   ============================================ */
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    renderSubjects();
    setupTabBar();
    setupBackButton();
    setupSearch();
    setupServiceWorker();
});

/* ============================================
   ПЕРЕКЛЮЧЕНИЕ ТЕМЫ
   ============================================ */
function initTheme() {
    const saved = localStorage.getItem('pwa_theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = saved || (prefersDark ? 'dark' : 'light');
    applyTheme(theme);

    document.getElementById('themeToggle').addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme') || 'light';
        const next = current === 'dark' ? 'light' : 'dark';
        applyTheme(next);
        localStorage.setItem('pwa_theme', next);
    });

    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
        if (!localStorage.getItem('pwa_theme')) {
            applyTheme(e.matches ? 'dark' : 'light');
        }
    });
}

function applyTheme(theme) {
    if (theme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        document.querySelector('meta[name="theme-color"]').setAttribute('content', '#000000');
    } else {
        document.documentElement.removeAttribute('data-theme');
        document.querySelector('meta[name="theme-color"]').setAttribute('content', '#F5F5F7');
    }
}

/* ============================================
   ГЛАВНЫЙ ЭКРАН
   ============================================ */
function renderSubjects() {
    const grid = document.getElementById('subjectsGrid');
    grid.innerHTML = DATA.subjects.map((subject, i) => `
        <div class="subject-card ${i === 0 ? 'featured' : ''}" data-subject-id="${subject.id}">
            <div class="subject-icon" style="background: ${subject.color};">
                ${subject.icon}
            </div>
            <div class="subject-info">
                <div class="subject-title">${subject.title}</div>
                <div class="subject-description">${subject.description}</div>
            </div>
            <div class="subject-meta">
                <div class="subject-count">${subject.sections.length} разделов</div>
                <div class="subject-arrow">
                    <svg width="7" height="12" viewBox="0 0 7 12" fill="none">
                        <path d="M1 1L6 6L1 11" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                </div>
            </div>
        </div>
    `).join('');

    grid.querySelectorAll('.subject-card').forEach(card => {
        card.addEventListener('click', () => openSubject(card.dataset.subjectId));
    });
}

/* ============================================
   НАВИГАЦИЯ
   ============================================ */
function openSubject(subjectId) {
    const subject = DATA.subjects.find(s => s.id === subjectId);
    if (!subject) return;

    state.currentSubject = subject;
    state.navigationStack.push('sections');

    document.getElementById('subjectHero').innerHTML = `
        <div class="section-hero-icon" style="background: ${subject.color};">${subject.icon}</div>
        <h2 class="section-hero-title">${subject.title}</h2>
        <p class="section-hero-subtitle">${subject.description}</p>
    `;

    const list = document.getElementById('sectionsList');
    list.innerHTML = subject.sections.map(section => `
        <div class="list-item" data-section-id="${section.id}">
            <div class="list-item-title">${section.title}</div>
            <div class="list-item-meta">${section.topics.length}</div>
            <div class="list-item-arrow">
                <svg width="7" height="12" viewBox="0 0 7 12" fill="none">
                    <path d="M1 1L6 6L1 11" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
            </div>
        </div>
    `).join('');

    list.querySelectorAll('.list-item').forEach(item => {
        item.addEventListener('click', () => openSection(item.dataset.sectionId));
    });

    showScreen('screenSections');
    updateHeader(subject.title, true);
}

function openSection(sectionId) {
    const section = state.currentSubject.sections.find(s => s.id === sectionId);
    if (!section) return;

    state.currentSection = section;
    state.navigationStack.push('topics');

    document.getElementById('sectionHero').innerHTML = `
        <h2 class="section-hero-title">${section.title}</h2>
        <p class="section-hero-subtitle">${state.currentSubject.title}</p>
    `;

    const list = document.getElementById('topicsList');
    list.innerHTML = section.topics.map(topic => `
        <div class="list-item" data-topic-id="${topic.id}">
            <div class="list-item-title">${topic.title}</div>
            <div class="list-item-arrow">
                <svg width="7" height="12" viewBox="0 0 7 12" fill="none">
                    <path d="M1 1L6 6L1 11" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
            </div>
        </div>
    `).join('');

    list.querySelectorAll('.list-item').forEach(item => {
        item.addEventListener('click', () => openTopic(item.dataset.topicId));
    });

    showScreen('screenTopics');
    updateHeader(section.title, true);
}

function openTopic(topicId) {
    const topic = state.currentSection.topics.find(t => t.id === topicId);
    if (!topic) return;

    state.currentTopic = topic;
    state.navigationStack.push('reader');

    const isFav = state.favorites.includes(getTopicKey());

    const content = document.getElementById('readerContent');
    content.innerHTML = `
        <h1 class="reader-title">${topic.title}</h1>
        <div class="reader-body">${topic.content}</div>
    `;

    const favBtn = document.createElement('button');
    favBtn.className = 'favorite-btn' + (isFav ? ' is-favorite' : '');
    favBtn.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="${isFav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"/>
        </svg>
        <span>${isFav ? 'В избранном' : 'В избранное'}</span>
    `;
    favBtn.addEventListener('click', toggleFavorite);
    content.appendChild(favBtn);

    showScreen('screenReader');
    updateHeader(topic.title, true);
    document.getElementById('screenReader').scrollTop = 0;
}

function getTopicKey() {
    if (!state.currentSubject || !state.currentSection || !state.currentTopic) return '';
    return `${state.currentSubject.id}|${state.currentSection.id}|${state.currentTopic.id}`;
}

function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
}

function updateHeader(title, showBack) {
    document.getElementById('headerTitle').textContent = title;
    document.getElementById('backBtn').style.display = showBack ? 'flex' : 'none';
}

function setupBackButton() {
    document.getElementById('backBtn').addEventListener('click', goBack);
}

function goBack() {
    if (state.navigationStack.length <= 1) return;

    state.navigationStack.pop();
    const prev = state.navigationStack[state.navigationStack.length - 1];

    if (prev === 'home') {
        state.currentSubject = null;
        state.currentSection = null;
        state.currentTopic = null;
        showScreen('screenHome');
        updateHeader('Справочник', false);
    } else if (prev === 'sections') {
        state.currentSection = null;
        state.currentTopic = null;
        showScreen('screenSections');
        updateHeader(state.currentSubject.title, true);
    } else if (prev === 'topics') {
        state.currentTopic = null;
        showScreen('screenTopics');
        updateHeader(state.currentSection.title, true);
    }
}

/* ============================================
   TAB BAR
   ============================================ */
function setupTabBar() {
    document.querySelectorAll('.tab-item').forEach(tab => {
        tab.addEventListener('click', () => switchTab(tab.dataset.tab));
    });
}

function switchTab(tabName) {
    document.querySelectorAll('.tab-item').forEach(t => t.classList.remove('active'));
    document.querySelector(`.tab-item[data-tab="${tabName}"]`).classList.add('active');
    state.navigationStack = [tabName === 'home' ? 'home' : tabName];

    if (tabName === 'home') {
        state.currentSubject = null;
        state.currentSection = null;
        state.currentTopic = null;
        showScreen('screenHome');
        updateHeader('Справочник', false);
    } else if (tabName === 'search') {
        showScreen('screenSearch');
        updateHeader('Поиск', false);
        setTimeout(() => document.getElementById('searchInput').focus(), 300);
    } else if (tabName === 'favorites') {
        renderFavorites();
        showScreen('screenFavorites');
        updateHeader('Избранное', false);
    }
}

/* ============================================
   ИЗБРАННОЕ
   ============================================ */
function toggleFavorite() {
    const key = getTopicKey();
    const idx = state.favorites.indexOf(key);
    const btn = document.querySelector('.favorite-btn');

    if (idx > -1) {
        state.favorites.splice(idx, 1);
        btn.classList.remove('is-favorite');
        btn.innerHTML = `
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"/>
            </svg>
            <span>В избранное</span>
        `;
        showToast('Удалено из избранного');
    } else {
        state.favorites.push(key);
        btn.classList.add('is-favorite');
        btn.innerHTML = `
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"/>
            </svg>
            <span>В избранном</span>
        `;
        showToast('Добавлено в избранное');
    }
    localStorage.setItem('pwa_favorites', JSON.stringify(state.favorites));
}

function renderFavorites() {
    const list = document.getElementById('favoritesList');

    if (state.favorites.length === 0) {
        list.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"/>
                    </svg>
                </div>
                <p class="empty-title">Пока пусто</p>
                <p class="empty-subtitle">Нажмите на звёздочку в теме, чтобы добавить её сюда</p>
            </div>
        `;
        return;
    }

    const groups = {};
    state.favorites.forEach(key => {
        const [subjId, secId, topId] = key.split('|');
        const subject = DATA.subjects.find(s => s.id === subjId);
        if (!subject) return;
        const section = subject.sections.find(s => s.id === secId);
        if (!section) return;
        const topic = section.topics.find(t => t.id === topId);
        if (!topic) return;
        if (!groups[subjId]) groups[subjId] = { subject, items: [] };
        groups[subjId].items.push({ section, topic, key });
    });

    list.innerHTML = Object.values(groups).map(group => `
        <div class="fav-group">
            <div class="fav-group-title">${group.subject.icon} ${group.subject.title}</div>
            ${group.items.map(item => `
                <div class="fav-item" data-key="${item.key}">
                    <div class="fav-item-title">${item.topic.title}</div>
                    <button class="fav-remove" data-key="${item.key}">Удалить</button>
                </div>
            `).join('')}
        </div>
    `).join('');

    list.querySelectorAll('.fav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            if (e.target.classList.contains('fav-remove')) return;
            navigateToTopicByKey(item.dataset.key);
        });
    });

    list.querySelectorAll('.fav-remove').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            state.favorites = state.favorites.filter(k => k !== btn.dataset.key);
            localStorage.setItem('pwa_favorites', JSON.stringify(state.favorites));
            renderFavorites();
            showToast('Удалено из избранного');
        });
    });
}

function navigateToTopicByKey(key) {
    const [subjId, secId, topId] = key.split('|');
    const subject = DATA.subjects.find(s => s.id === subjId);
    if (!subject) return;
    const section = subject.sections.find(s => s.id === secId);
    if (!section) return;
    const topic = section.topics.find(t => t.id === topId);
    if (!topic) return;

    state.currentSubject = subject;
    state.currentSection = section;
    state.currentTopic = topic;
    state.navigationStack = ['home', 'sections', 'topics', 'reader'];

    openSubject(subjId);
    openSection(secId);
    openTopic(topId);

    document.querySelectorAll('.tab-item').forEach(t => t.classList.remove('active'));
    document.querySelector('.tab-item[data-tab="home"]').classList.add('active');
}

/* ============================================
   ПОИСК
   ============================================ */
function setupSearch() {
    const input = document.getElementById('searchInput');
    const clearBtn = document.getElementById('searchClear');
    const results = document.getElementById('searchResults');

    input.addEventListener('input', () => {
        const query = input.value.trim();
        clearBtn.style.display = query ? 'flex' : 'none';
        if (!query) {
            results.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">
                        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
                            <circle cx="11" cy="11" r="7"/>
                            <path d="M20 20L16.5 16.5"/>
                        </svg>
                    </div>
                    <p class="empty-title">Поиск по темам</p>
                    <p class="empty-subtitle">Начните вводить запрос</p>
                </div>
            `;
            return;
        }
        performSearch(query);
    });

    clearBtn.addEventListener('click', () => {
        input.value = '';
        clearBtn.style.display = 'none';
        input.focus();
    });
}

function performSearch(query) {
    const results = document.getElementById('searchResults');
    const q = query.toLowerCase();
    const matches = [];

    DATA.subjects.forEach(subject => {
        subject.sections.forEach(section => {
            section.topics.forEach(topic => {
                const titleMatch = topic.title.toLowerCase().includes(q);
                const contentText = topic.content.replace(/<[^>]+>/g, ' ').toLowerCase();
                const contentMatch = contentText.includes(q);
                if (titleMatch || contentMatch) matches.push({ subject, section, topic });
            });
        });
    });

    if (matches.length === 0) {
        results.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
                        <circle cx="12" cy="12" r="10"/>
                        <path d="M8 12h8"/>
                    </svg>
                </div>
                <p class="empty-title">Ничего не найдено</p>
                <p class="empty-subtitle">Попробуйте другой запрос</p>
            </div>
        `;
        return;
    }

    const groups = {};
    matches.forEach(m => {
        if (!groups[m.subject.id]) groups[m.subject.id] = { subject: m.subject, items: [] };
        groups[m.subject.id].items.push(m);
    });

    results.innerHTML = Object.values(groups).map(group => `
        <div class="search-group">
            <div class="search-group-title">${group.subject.icon} ${group.subject.title}</div>
            ${group.items.map(m => `
                <div class="search-item" data-subject="${m.subject.id}" data-section="${m.section.id}" data-topic="${m.topic.id}">
                    <div class="search-item-title">${highlightText(m.topic.title, query)}</div>
                    <div class="search-item-path">${m.section.title}</div>
                </div>
            `).join('')}
        </div>
    `).join('');

    results.querySelectorAll('.search-item').forEach(item => {
        item.addEventListener('click', () => {
            navigateToTopicByKey(`${item.dataset.subject}|${item.dataset.section}|${item.dataset.topic}`);
            document.getElementById('searchInput').value = '';
            document.getElementById('searchClear').style.display = 'none';
        });
    });
}

function highlightText(text, query) {
    if (!query) return text;
    const regex = new RegExp(`(${escapeRegExp(query)})`, 'gi');
    return text.replace(regex, '<mark>$1</mark>');
}

function escapeRegExp(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/* ============================================
   TOAST
   ============================================ */
let toastTimeout;
function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toast.classList.remove('show'), 2000);
}

/* ============================================
   SERVICE WORKER
   ============================================ */
function setupServiceWorker() {
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('sw.js')
                .then(() => console.log('✅ SW registered'))
                .catch(err => console.log('❌ SW error:', err));
        });
    }
}
