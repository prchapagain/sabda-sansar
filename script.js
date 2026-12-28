document.addEventListener('DOMContentLoaded', () => {
    const STORAGE_KEYS = {
        theme: 'sabda_theme_v2',
        favorites: 'sabda_favorites_v2',
    };

    const BS_MONTHS = [
        'बैशाख', 'जेष्ठ', 'आषाढ', 'श्रावण', 'भाद्र', 'आश्विन',
        'कार्तिक', 'मंसिर', 'पुष', 'माघ', 'फाल्गुन', 'चैत्र',
    ];

    const BS_DAYS = [
        'आइतबार', 'सोमबार', 'मंगलबार', 'बुधबार', 'बिहिबार', 'शुक्रबार', 'शनिबार',
    ];

    const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];

    const toNepaliDigits = (value) =>
        String(value).replace(/\d/g, (d) => NEPALI_DIGITS[Number(d)]);

    // Accurate AD <-> BS conversion using nepali_years_and_days_in_months from nepali.js
    // Reference anchor: 2000-01-01 BS = 1943-04-14 AD
    const REF_BS_YEAR = 2000;
    const REF_AD_UTC = Date.UTC(1943, 3, 14);
    const BS_TABLE = typeof nepali_years_and_days_in_months !== 'undefined'
        ? nepali_years_and_days_in_months
        : [];

    function adToBs(year, month, day) {
        if (!BS_TABLE.length) return null;
        const targetUtc = Date.UTC(year, month - 1, day);
        let diffDays = Math.floor((targetUtc - REF_AD_UTC) / 86400000);
        if (diffDays < 0) return null;

        let bsYear = REF_BS_YEAR;
        let bsMonth = 1;
        let bsDay = 1;

        for (const row of BS_TABLE) {
            if (row[0] !== bsYear) continue;
            for (let m = 1; m <= 12; m++) {
                const daysInMonth = row[m];
                if (diffDays < daysInMonth) {
                    bsMonth = m;
                    bsDay = diffDays + 1;
                    return {
                        year: bsYear,
                        month: bsMonth,
                        day: bsDay,
                        dayOfWeek: new Date(targetUtc).getUTCDay(),
                    };
                }
                diffDays -= daysInMonth;
            }
            bsYear++;
        }
        return null;
    }

    function bsToAd(bsYear, bsMonth, bsDay) {
        const row = BS_TABLE.find((r) => r[0] === bsYear);
        if (!row || bsMonth < 1 || bsMonth > 12 || bsDay < 1 || bsDay > row[bsMonth]) {
            return null;
        }
        let totalDays = 0;
        for (const r of BS_TABLE) {
            if (r[0] < bsYear) {
                for (let m = 1; m <= 12; m++) totalDays += r[m];
            } else if (r[0] === bsYear) {
                for (let m = 1; m < bsMonth; m++) totalDays += r[m];
                totalDays += bsDay - 1;
                break;
            }
        }
        return new Date(REF_AD_UTC + totalDays * 86400000);
    }

    function formatBsDate(bs) {
        if (!bs) return '';
        return `${BS_DAYS[bs.dayOfWeek]}, ${BS_MONTHS[bs.month - 1]} ${toNepaliDigits(bs.day)}, ${toNepaliDigits(bs.year)}`;
    }

    // State
    let quotes = [];
    let currentIndex = 0;
    let isAutoPlaying = true;
    let autoTimer = null;
    let toastTimer = null;
    let favorites = [];
    try {
        favorites = JSON.parse(localStorage.getItem(STORAGE_KEYS.favorites) || '[]');
    } catch {
        favorites = [];
    }

    // DOM
    const html = document.documentElement;
    const themeToggle = document.getElementById('theme-toggle');
    const themeIcon = document.getElementById('theme-icon');
    const greetingEl = document.getElementById('greeting');
    const clockEl = document.getElementById('clock');
    const nepaliDateEl = document.getElementById('nepali-date');
    const englishDateEl = document.getElementById('english-date');
    const quoteTextEl = document.getElementById('quote-text');
    const quoteAuthorEl = document.getElementById('quote-author');
    const quoteIndexEl = document.getElementById('quote-index');
    const autoIcon = document.getElementById('auto-icon');
    const autoLabel = document.getElementById('auto-label');
    const favIcon = document.getElementById('fav-icon');
    const favBtn = document.getElementById('fav-quote');
    const favCountEl = document.getElementById('fav-count');
    const favListEl = document.getElementById('fav-list');
    const toastEl = document.getElementById('toast');

    function showToast(msg) {
        toastEl.textContent = msg;
        toastEl.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
    }

    // Theme
    function applyTheme(theme) {
        html.setAttribute('data-theme', theme);
        themeIcon.className = theme === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
        localStorage.setItem(STORAGE_KEYS.theme, theme);
    }
    applyTheme(localStorage.getItem(STORAGE_KEYS.theme) || 'dark');
    themeToggle.addEventListener('click', () => {
        applyTheme(html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    });

    // Kathmandu Clock & Dates
    function updateClockAndDate() {
        const now = new Date();
        const timeStr = new Intl.DateTimeFormat('en-US', {
            timeZone: 'Asia/Kathmandu',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true,
        }).format(now);
        clockEl.textContent = timeStr;

        const parts = new Intl.DateTimeFormat('en-US', {
            timeZone: 'Asia/Kathmandu',
            year: 'numeric',
            month: 'numeric',
            day: 'numeric',
            hour: 'numeric',
            hour12: false,
        }).formatToParts(now);

        const getPart = (type) => Number(parts.find((p) => p.type === type)?.value || 0);
        const adYear = getPart('year');
        const adMonth = getPart('month');
        const adDay = getPart('day');
        const hour = getPart('hour');

        let period = 'रात्री';
        if (hour >= 4 && hour < 12) period = 'प्रभात';
        else if (hour >= 12 && hour < 17) period = 'मध्यान्ह';
        else if (hour >= 17 && hour < 20) period = 'सन्ध्या';
        greetingEl.textContent = `शुभ ${period}`;

        const bs = adToBs(adYear, adMonth, adDay);
        nepaliDateEl.textContent = bs ? formatBsDate(bs) : `${adYear}-${adMonth}-${adDay}`;
        englishDateEl.textContent = new Intl.DateTimeFormat('en-US', {
            timeZone: 'Asia/Kathmandu',
            weekday: 'short',
            year: 'numeric',
            month: 'short',
            day: 'numeric',
        }).format(now);
    }

    updateClockAndDate();
    setInterval(updateClockAndDate, 1000);

    // Quotes
    function saveFavorites() {
        try {
            localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favorites));
        } catch {
            // ignore quota errors
        }
        favCountEl.textContent = favorites.length;
    }

    function isFavorite(quote) {
        return quote && favorites.some((f) => f.quote === quote.quote);
    }

    function renderQuote() {
        if (!quotes.length) return;
        const q = quotes[currentIndex];
        quoteTextEl.textContent = q.quote;
        quoteAuthorEl.textContent = q.author || '- प्रेमिल शब्द संसार';
        quoteIndexEl.textContent = `${toNepaliDigits(currentIndex + 1)} / ${toNepaliDigits(quotes.length)}`;

        const fav = isFavorite(q);
        favIcon.className = fav ? 'fa-solid fa-heart' : 'fa-regular fa-heart';
        favBtn.classList.toggle('is-active', fav);
    }

    function nextQuote() {
        if (!quotes.length) return;
        currentIndex = (currentIndex + 1) % quotes.length;
        renderQuote();
    }

    function prevQuote() {
        if (!quotes.length) return;
        currentIndex = (currentIndex - 1 + quotes.length) % quotes.length;
        renderQuote();
    }

    function randomQuote() {
        if (!quotes.length) return;
        currentIndex = Math.floor(Math.random() * quotes.length);
        renderQuote();
    }

    function setAutoPlay(active) {
        isAutoPlaying = active;
        clearInterval(autoTimer);
        if (active) {
            autoTimer = setInterval(nextQuote, 9000);
            autoIcon.className = 'fa-solid fa-pause';
            autoLabel.textContent = 'Pause';
        } else {
            autoIcon.className = 'fa-solid fa-play';
            autoLabel.textContent = 'Auto';
        }
    }

    function toggleFavorite() {
        if (!quotes.length) return;
        const q = quotes[currentIndex];
        if (isFavorite(q)) {
            favorites = favorites.filter((f) => f.quote !== q.quote);
            showToast('Removed from favorites');
        } else {
            favorites.unshift(q);
            showToast('Saved to favorites');
        }
        saveFavorites();
        renderQuote();
    }

    function renderFavoritesList() {
        favListEl.innerHTML = '';
        if (!favorites.length) {
            favListEl.innerHTML = '<p class="fav-empty">No favorite quotes saved yet.</p>';
            return;
        }
        favorites.forEach((f, idx) => {
            const row = document.createElement('div');
            row.className = 'fav-item';
            const p = document.createElement('p');
            p.textContent = f.quote;
            p.addEventListener('click', () => {
                const foundIdx = quotes.findIndex((q) => q.quote === f.quote);
                if (foundIdx >= 0) {
                    currentIndex = foundIdx;
                    renderQuote();
                } else {
                    quoteTextEl.textContent = f.quote;
                    quoteAuthorEl.textContent = f.author || '';
                }
                document.getElementById('favorites-modal').hidden = true;
            });

            const rm = document.createElement('button');
            rm.type = 'button';
            rm.className = 'icon-btn icon-only';
            rm.innerHTML = '<i class="fa-solid fa-trash"></i>';
            rm.addEventListener('click', () => {
                favorites.splice(idx, 1);
                saveFavorites();
                renderFavoritesList();
                renderQuote();
            });

            row.append(p, rm);
            favListEl.appendChild(row);
        });
    }

    // Crisp client-side PNG quote card generator (1080x1080, zero external dependency)
    async function downloadQuotePNG() {
        if (!quotes.length) return;
        const q = quotes[currentIndex];
        if (document.fonts && document.fonts.ready) {
            await document.fonts.ready;
        }

        const size = 1080;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');

        // Background gradient
        const grad = ctx.createLinearGradient(0, 0, size, size);
        grad.addColorStop(0, '#0f172a');
        grad.addColorStop(0.55, '#1e1b4b');
        grad.addColorStop(1, '#3b0764');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);

        // Soft accent glows
        const glow1 = ctx.createRadialGradient(180, 180, 20, 180, 180, 380);
        glow1.addColorStop(0, 'rgba(0, 194, 255, 0.25)');
        glow1.addColorStop(1, 'transparent');
        ctx.fillStyle = glow1;
        ctx.fillRect(0, 0, size, size);

        const glow2 = ctx.createRadialGradient(900, 900, 20, 900, 900, 420);
        glow2.addColorStop(0, 'rgba(255, 77, 109, 0.28)');
        glow2.addColorStop(1, 'transparent');
        ctx.fillStyle = glow2;
        ctx.fillRect(0, 0, size, size);

        // Text wrapping
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '700 46px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';

        const words = q.quote.split(/\s+/);
        const lines = [];
        let line = '';
        const maxWidth = 860;
        for (const w of words) {
            const test = line ? `${line} ${w}` : w;
            if (ctx.measureText(test).width > maxWidth && line) {
                lines.push(line);
                line = w;
            } else {
                line = test;
            }
        }
        if (line) lines.push(line);

        const lineHeight = 76;
        const startY = size / 2 - ((lines.length - 1) * lineHeight) / 2 - 20;
        lines.forEach((l, i) => ctx.fillText(l, size / 2, startY + i * lineHeight));

        // Author
        ctx.font = '600 30px "Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = '#cbd5e1';
        ctx.fillText(q.author || '- प्रेमिल शब्द संसार', size / 2, startY + lines.length * lineHeight + 52);

        // Subtle footer brand
        ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.fillText('prchapagain.com.np/sabda-sansar', size / 2, size - 64);

        const link = document.createElement('a');
        link.download = `sabda-sansar-quote-${currentIndex + 1}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
        showToast('Quote card downloaded!');
    }

    // Event bindings
    document.getElementById('next-quote').addEventListener('click', () => {
        nextQuote();
        setAutoPlay(false);
    });
    document.getElementById('prev-quote').addEventListener('click', () => {
        prevQuote();
        setAutoPlay(false);
    });
    document.getElementById('random-quote').addEventListener('click', randomQuote);
    document.getElementById('toggle-auto').addEventListener('click', () => setAutoPlay(!isAutoPlaying));
    favBtn.addEventListener('click', toggleFavorite);

    document.getElementById('copy-quote').addEventListener('click', async () => {
        if (!quotes.length) return;
        const q = quotes[currentIndex];
        try {
            await navigator.clipboard.writeText(`"${q.quote}" ${q.author || ''}`.trim());
            showToast('Quote copied!');
        } catch {
            showToast('Could not copy quote');
        }
    });

    document.getElementById('whatsapp-share').addEventListener('click', () => {
        if (!quotes.length) return;
        const q = quotes[currentIndex];
        const msg = encodeURIComponent(`"${q.quote}"\n${q.author || '- प्रेमिल शब्द संसार'}\n\nhttps://prchapagain.com.np/sabda-sansar/`);
        window.open(`https://wa.me/?text=${msg}`, '_blank', 'noopener');
    });

    document.getElementById('download-quote').addEventListener('click', downloadQuotePNG);

    document.getElementById('fullscreen-btn').addEventListener('click', () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen?.();
        } else {
            document.exitFullscreen?.();
        }
    });

    // Modals
    const openModal = (id) => {
        document.getElementById(id).hidden = false;
    };
    const closeModal = (id) => {
        document.getElementById(id).hidden = true;
    };

    document.getElementById('open-converter-btn').addEventListener('click', () => openModal('converter-modal'));
    document.getElementById('open-favorites-btn').addEventListener('click', () => {
        renderFavoritesList();
        openModal('favorites-modal');
    });

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
        btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll('.modal-backdrop').forEach((bd) => {
        bd.addEventListener('click', (e) => {
            if (e.target === bd) bd.hidden = true;
        });
    });

    // Date Converter Tabs & Setup
    const bsMonthSelect = document.getElementById('bs-month');
    BS_MONTHS.forEach((m, i) => {
        const opt = document.createElement('option');
        opt.value = i + 1;
        opt.textContent = `${i + 1} — ${m}`;
        bsMonthSelect.appendChild(opt);
    });

    const today = new Date();
    document.getElementById('ad-input').value = today.toISOString().slice(0, 10);
    const todayBs = adToBs(today.getFullYear(), today.getMonth() + 1, today.getDate());
    if (todayBs) {
        document.getElementById('bs-year').value = todayBs.year;
        bsMonthSelect.value = todayBs.month;
        document.getElementById('bs-day').value = todayBs.day;
    }

    document.querySelectorAll('[data-conv-tab]').forEach((tab) => {
        tab.addEventListener('click', () => {
            const target = tab.dataset.convTab;
            document.querySelectorAll('[data-conv-tab]').forEach((t) =>
                t.classList.toggle('active', t.dataset.convTab === target)
            );
            document.getElementById('ad2bs-form').classList.toggle('active', target === 'ad2bs');
            document.getElementById('bs2ad-form').classList.toggle('active', target === 'bs2ad');
        });
    });

    document.getElementById('ad2bs-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const val = document.getElementById('ad-input').value;
        const out = document.getElementById('ad2bs-result');
        if (!val) return;
        const [y, m, d] = val.split('-').map(Number);
        const bs = adToBs(y, m, d);
        out.hidden = false;
        out.textContent = bs ? formatBsDate(bs) : 'Date out of supported range (1943–2033 AD)';
    });

    document.getElementById('bs2ad-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const y = Number(document.getElementById('bs-year').value);
        const m = Number(bsMonthSelect.value);
        const d = Number(document.getElementById('bs-day').value);
        const out = document.getElementById('bs2ad-result');
        const ad = bsToAd(y, m, d);
        out.hidden = false;
        out.textContent = ad
            ? new Intl.DateTimeFormat('en-US', {
                timeZone: 'UTC',
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
            }).format(ad)
            : 'Invalid BS date or out of supported range (2000–2090 BS)';
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
        if (e.key === 'ArrowRight') { nextQuote(); setAutoPlay(false); }
        else if (e.key === 'ArrowLeft') { prevQuote(); setAutoPlay(false); }
        else if (e.key === ' ') { e.preventDefault(); setAutoPlay(!isAutoPlaying); }
        else if (e.key.toLowerCase() === 'c') document.getElementById('copy-quote').click();
        else if (e.key.toLowerCase() === 'f') document.getElementById('fullscreen-btn').click();
        else if (e.key === 'Escape') {
            document.querySelectorAll('.modal-backdrop').forEach((m) => { m.hidden = true; });
        }
    });

    // Register service worker safely with relative path
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('./service-worker.js').catch(() => {});
    }

    // Load quotes
    favCountEl.textContent = favorites.length;
    fetch('quotes.json')
        .then((res) => res.json())
        .then((data) => {
            quotes = Array.isArray(data) ? data.filter((q) => q && q.quote) : [];
            if (quotes.length) {
                currentIndex = Math.floor(Math.random() * quotes.length);
                renderQuote();
                setAutoPlay(true);
            }
        })
        .catch(() => {
            quoteTextEl.textContent = 'उद्धरणहरू लोड गर्न सकिएन। कृपया पुनः प्रयास गर्नुहोस्।';
        });
});