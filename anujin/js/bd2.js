/* =====================================================
   bd2.js — Бие даалт 2: интерактив веб
   ===================================================== */
(function () {
    'use strict';

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* Жижиг туслах: элемент үүсгэх (innerHTML-гүй тул өгөгдөл код болж ажиллахгүй) */
    function el(tag, attrs, children) {
        const node = document.createElement(tag);
        Object.entries(attrs || {}).forEach(([k, v]) => {
            if (k === 'class') node.className = v;
            else if (k === 'text') node.textContent = v;
            else node.setAttribute(k, v);
        });
        (children || []).forEach((c) => node.append(c));
        return node;
    }

    /* Ачаалж буй / хоосон / алдаа төлөвийн нэг загвар */
    function stateBox(kind, message, action) {
        const icon = { empty: 'fa-inbox', error: 'fa-circle-exclamation' }[kind];
        const box = el('div', { class: 'bd2-state is-' + kind, role: kind === 'error' ? 'alert' : 'status' }, [
            kind === 'loading' ? el('span', { class: 'spinner', 'aria-hidden': 'true' }) : el('i', { class: 'fas ' + icon, 'aria-hidden': 'true' }),
            el('span', { text: message })
        ]);
        if (action) box.append(action);
        return box;
    }

    const norm = (s) => s.toLocaleLowerCase('mn').replace(/\s+/g, ' ').trim();

    /* ---------- 1. Бүртгэлийн маягт ---------- */
    document.querySelectorAll('form[data-bd2-form]').forEach((form) => {
        const button = form.querySelector('button[type="submit"]');
        const result = el('div', { class: 'bd2-result', role: 'status', 'aria-live': 'polite' });
        result.hidden = true;
        button.after(result);

        // Асуултын талбарт үлдсэн тэмдэгтийг харуулна
        const note = form.querySelector('textarea[maxlength]');
        if (note) {
            const max = Number(note.maxLength);
            const counter = el('span', { class: 'char-count', 'aria-live': 'polite' });
            const update = () => {
                const left = max - note.value.length;
                counter.textContent = left + ' тэмдэгт үлдсэн';
                counter.classList.toggle('is-near', left <= 40);
            };
            note.after(counter);
            note.addEventListener('input', update);
            form.addEventListener('reset', () => setTimeout(update));
            update();
        }

        // Хөтчийн шалгалтад тэнцээгүй үед нэг удаа ерөнхий тайлбар өгнө
        let invalidShown = false;
        form.addEventListener('invalid', () => {
            if (invalidShown) return;
            invalidShown = true;
            result.className = 'bd2-result is-error';
            result.textContent = 'Улаан хүрээтэй эсвэл хоосон заавал бөглөх талбарыг шалгана уу. Утасны дугаар 8 оронтой байна.';
            result.hidden = false;
            setTimeout(() => { invalidShown = false; });
        }, true);

        form.addEventListener('submit', (e) => {
            e.preventDefault();               // сервер байхгүй тул хуудсыг дахин ачаалахгүй
            const data = new FormData(form);
            const select = form.querySelector('select');
            const shift = { day: 'Өдрийн', eve: 'Оройн' }[data.get('shift')] || '—';

            result.className = 'bd2-result is-ok';
            result.replaceChildren(
                el('strong', { text: 'Мэдээлэл зөв бөглөгдсөн байна.' }),
                document.createTextNode(' Гэхдээ энэ хувилбар серверт холбогдоогүй тул хүсэлт илгээгдээгүй, хаана ч хадгалагдаагүй. Бүртгэлээ баталгаажуулахын тулд +976 77 005589 дугаарт залгана уу.'),
                el('ul', {}, [
                    el('li', { text: 'Нэр: ' + data.get('lastname') + ' ' + data.get('firstname') }),
                    el('li', { text: 'Утас: ' + data.get('phone') }),
                    el('li', { text: 'Сургалт: ' + select.options[select.selectedIndex].text }),
                    el('li', { text: 'Бүлэг: ' + shift })
                ])
            );
            result.hidden = false;
        });

        form.addEventListener('reset', () => { result.hidden = true; });
    });

    /* ---------- 2. Мэргэжил хайх (anu_lab3) ---------- */
    const search = document.getElementById('courseSearch');
    if (search) {
        const cards = [...document.querySelectorAll('#programList .program-card')];
        const status = document.getElementById('courseStatus');
        // Нэрэнд шууд байхгүй ч хэрэглэгчийн бичиж магадгүй үгс
        const keywords = {
            'Бариста': 'кофе эспрессо латте', 'Бартендер': 'коктейль ундаа баар',
            'Оффис хэрэглээ': 'word excel powerpoint ворд эксел', 'Фотошоп': 'зураг дизайн photoshop',
            'Автокад': 'autocad зураг төсөл', 'Сошиал маркетинг': 'фэйсбүүк инстаграм facebook instagram зар',
            'Авто засвар': 'машин мотор', 'Компьютер засвар': 'зөөврийн notebook', 'Шивээс': 'тату',
            'Маникюр, педикюр': 'хумс', 'Гуаша, сормуус': 'нүүр арчилгаа'
        };
        const items = cards.map((card) => ({
            card,
            title: norm(card.querySelector('h3').textContent),
            courses: [...card.querySelectorAll('.course-list li')].map((li) => {
                const name = li.textContent.trim();
                return { li, text: norm(name + ' ' + (keywords[name] || '')) };
            })
        }));

        function filter() {
            const q = norm(search.value);
            let shownCards = 0, shownCourses = 0;
            items.forEach(({ card, title, courses }) => {
                const titleHit = q !== '' && title.includes(q);
                let hits = 0;
                courses.forEach(({ li, text }) => {
                    const hit = q !== '' && !titleHit && text.includes(q);
                    li.classList.toggle('is-match', hit);
                    if (hit) hits++;
                });
                const visible = q === '' || titleHit || hits > 0;
                card.hidden = !visible;
                if (visible) { shownCards++; shownCourses += titleHit || q === '' ? courses.length : hits; }
            });
            if (q === '') status.textContent = '';
            else if (shownCards === 0) status.textContent = '«' + search.value.trim() + '» гэсэн мэргэжил олдсонгүй. Өөр үгээр хайх эсвэл салбартаа залгаж лавлана уу.';
            else status.textContent = shownCards + ' чиглэлээс ' + shownCourses + ' мэргэжил олдлоо.';
        }

        search.closest('.finder').hidden = false;   // JavaScript-гүй үед хайлт харагдахгүй
        search.addEventListener('input', filter);
        search.addEventListener('keydown', (e) => { if (e.key === 'Escape') { search.value = ''; filter(); } });
        document.getElementById('courseClear').addEventListener('click', () => { search.value = ''; filter(); search.focus(); });
    }

    /* ---------- 3. Хүснэгт эрэмбэлэх (anu1) ---------- */
    const sortBy = document.getElementById('sortBy');
    if (sortBy) {
        const tbody = document.querySelector('#courseTable tbody');
        const rows = [...tbody.rows];
        rows.forEach((r, i) => { r.dataset.index = i; });
        const status = document.getElementById('sortStatus');
        const num = (row, col) => Number(row.cells[col].dataset.value);
        const name = (row) => row.cells[0].textContent.trim();
        const rules = {
            '': [(a, b) => a.dataset.index - b.dataset.index, ''],
            'name': [(a, b) => name(a).localeCompare(name(b), 'mn'), 'Нэрээр эрэмбэлэв.'],
            'dur-asc': [(a, b) => num(a, 1) - num(b, 1), 'Хамгийн богино сургалт эхэнд.'],
            'dur-desc': [(a, b) => num(b, 1) - num(a, 1), 'Хамгийн урт сургалт эхэнд.'],
            'prac-desc': [(a, b) => num(b, 2) - num(a, 2) || num(a, 1) - num(b, 1), 'Практикийн хувь ихээс бага руу.']
        };

        sortBy.closest('.sort-bar').hidden = false;
        sortBy.addEventListener('change', () => {
            const [compare, message] = rules[sortBy.value];
            const before = [...tbody.rows];
            const sorted = rows.slice().sort(compare);
            tbody.append(...sorted);
            // байраа сольсон мөрийг богино хугацаанд тодруулна (transition)
            sorted.forEach((row, i) => {
                if (before[i] !== row) {
                    row.classList.add('is-moved');
                    setTimeout(() => row.classList.remove('is-moved'), 700);
                }
            });
            status.textContent = message;
        });
    }

    /* ---------- 4. Элсэлтийн хуваарь: AJAX + JSON (anu4) ---------- */
    const list = document.getElementById('schedule-list');
    if (list) {
        // Туршилт: anu4.html?src=empty → хоосон, ?src=error → алдаа, ?delay=2000 → удаан ачаалал
        const params = new URLSearchParams(location.search);
        const sources = { empty: 'data/empty.json', error: 'data/not-found.json' };
        const url = sources[params.get('src')] || 'data/schedule.json';
        const delay = Math.min(Number(params.get('delay')) || 0, 5000);
        const chips = [...document.querySelectorAll('.filter-bar .chip')];
        let data = null;
        let shift = 'all';

        const fmtDate = (iso) => iso.replaceAll('-', '.');
        const shiftName = { day: 'Өдрийн', eve: 'Оройн' };

        function card(item) {
            const free = Math.max(item.seats - item.taken, 0);
            const full = free === 0;
            const button = el('button', { type: 'button', class: 'btn btn-primary btn-sm', text: full ? 'Бүлэг дүүрсэн' : 'Энэ бүлгийг сонгох' });
            if (full) button.disabled = true;
            else button.addEventListener('click', () => choose(item));
            const bar = el('span', { style: 'width:0' });
            requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = (item.taken / item.seats * 100) + '%'; }));
            return el('article', { class: 'sched-card' + (full ? ' is-full' : '') }, [
                el('span', { class: 'tag' + (item.shift === 'eve' ? ' is-eve' : ''), text: shiftName[item.shift] + ' бүлэг' }),
                el('h3', { text: item.title }),
                el('dl', {}, [
                    ['Эхлэх', fmtDate(item.start)], ['Өдөр', item.days], ['Цаг', item.time],
                    ['Хугацаа', item.weeks + ' долоо хоног'], ['Салбар', 'Салбар ' + item.branch],
                    ['Сул суудал', free + ' / ' + item.seats]
                ].map(([k, v]) => el('div', {}, [el('dt', { text: k }), el('dd', { text: v })]))),
                el('div', { class: 'seats', role: 'img', 'aria-label': item.seats + ' суудлаас ' + item.taken + ' нь бүртгэгдсэн' }, [bar]),
                button
            ]);
        }

        function render() {
            if (data.length === 0) {
                list.replaceChildren(stateBox('empty', 'Одоогоор зарлагдсан бүлэг алга. Шинэ бүлгийн мэдээллийг утсаар лавлана уу.'));
                return;
            }
            const shown = data.filter((d) => shift === 'all' || d.shift === shift);
            if (shown.length === 0) {
                list.replaceChildren(stateBox('empty', 'Сонгосон бүлэгт хуваарь алга. «Бүгд»-ийг сонгож бусад бүлгийг үзнэ үү.'));
                return;
            }
            list.replaceChildren(el('div', { class: 'sched-grid' }, shown.map(card)));
        }

        async function load() {
            list.setAttribute('aria-busy', 'true');
            list.replaceChildren(stateBox('loading', 'Хуваарийг ачаалж байна…'));
            try {
                if (delay) await new Promise((r) => setTimeout(r, delay));
                const res = await fetch(url, { cache: 'no-store' });
                if (!res.ok) throw new Error('HTTP ' + res.status);
                const json = await res.json();
                if (!Array.isArray(json)) throw new Error('Өгөгдлийн бүтэц буруу');
                data = json;
                render();
            } catch (err) {
                const retry = el('button', { type: 'button', class: 'btn btn-outline btn-sm', text: 'Дахин оролдох' });
                retry.addEventListener('click', load);
                list.replaceChildren(stateBox('error', 'Хуваарийг ачаалж чадсангүй (' + err.message + '). Дахин оролдох эсвэл +976 77 005589 дугаарт залгана уу.', retry));
            } finally {
                list.removeAttribute('aria-busy');
            }
        }

        // Сонгосон бүлгийг доорх маягтад бөглөнө
        function choose(item) {
            const select = document.getElementById('direction');
            const radio = document.querySelector('input[name="shift"][value="' + item.shift + '"]');
            const note = document.getElementById('note');
            select.value = String(item.program);
            radio.checked = true;
            if (note && note.value.trim() === '') {
                note.value = 'Сонгосон бүлэг: ' + item.title + ', ' + fmtDate(item.start) + '-нээс, ' + item.days + ' ' + item.time + ', Салбар ' + item.branch + '.';
                note.dispatchEvent(new Event('input'));
            }
            [select.closest('.field'), radio.closest('.choices')].forEach((n) => {
                n.classList.remove('is-filled'); void n.offsetWidth; n.classList.add('is-filled');
            });
            document.getElementById('register').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
            document.getElementById('lastname').focus({ preventScroll: true });
        }

        chips.forEach((chip) => chip.addEventListener('click', () => {
            shift = chip.dataset.shift;
            chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
            if (data) render();
        }));

        load();
    }

    /* ---------- 5. Алхмууд гүйлгэхэд гарч ирэх (anu2) ---------- */
    const steps = document.querySelector('.steps');
    if (steps && 'IntersectionObserver' in window && !reduceMotion) {
        steps.classList.add('reveal');
        const io = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                const li = entry.target;
                li.style.transitionDelay = (Number(li.dataset.i) % 5) * 90 + 'ms';
                li.classList.add('is-visible');
                io.unobserve(li);
            });
        }, { threshold: 0.2 });
        steps.querySelectorAll('li').forEach((li, i) => { li.dataset.i = i; io.observe(li); });
    }
})();
