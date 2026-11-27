// Словник ймовірностей слів (слово → ймовірність). Map захищає від службових слів на кшталт "constructor"
let probs = new Map();

// Латиниця для операцій заміни та вставки літер
const letters = 'abcdefghijklmnopqrstuvwxyz';

const statusEl = document.getElementById('status');
const textInput = document.getElementById('textInput');
const correctBtn = document.getElementById('correctBtn');
const resultEl = document.getElementById('result');
const changesEl = document.getElementById('changes');

// Завантаження словника, який експортовано з ноутбука (vocab.json)
fetch('vocab.json')
    .then((res) => res.json())
    .then((data) => {
        probs = new Map(Object.entries(data));
        statusEl.textContent = `Словник завантажено (${probs.size} слів).`;
        correctBtn.disabled = false;
    })
    .catch(() => {
        statusEl.textContent = 'Не вдалося завантажити vocab.json. Відкрийте сторінку через локальний сервер або GitHub Pages.';
    });

// Усі слова на відстані одного редагування: видалення, перестановка, заміна, вставка літери
function edits(word) {
    const result = new Set();
    for (let i = 0; i <= word.length; i++) {
        const left = word.slice(0, i);
        const right = word.slice(i);
        if (right) result.add(left + right.slice(1));                          // видалення
        if (right.length > 1) result.add(left + right[1] + right[0] + right.slice(2)); // перестановка
        for (const c of letters) {
            if (right) result.add(left + c + right.slice(1));                  // заміна
            result.add(left + c + right);                                      // вставка
        }
    }
    return result;
}

// Обирає зі списку кандидатів слово словника з найбільшою ймовірністю (або null)
function best(candidates) {
    let found = null;
    for (const c of candidates) {
        if (probs.has(c) && (!found || probs.get(c) > probs.get(found))) found = c;
    }
    return found;
}

// Виправлення одного слова: у словнику → відстань 1 → відстань 2 → без змін
function correct(word) {
    if (probs.has(word)) return word;

    const one = edits(word);
    let found = best(one);
    if (found) return found;

    for (const w of one) {                       // друге редагування застосовуємо до кожного кандидата
        const c = best(edits(w));
        if (c && (!found || probs.get(c) > probs.get(found))) found = c;
    }
    return found || word;
}

// Виправляє слова у введеному тексті, зберігаючи пробіли, пунктуацію й підсвічуючи заміни
function correctText() {
    const text = textInput.value;
    const changes = [];
    let last = 0;
    resultEl.textContent = '';

    for (const m of text.matchAll(/[a-z]+/gi)) {
        const orig = m[0];
        const fixed = correct(orig.toLowerCase());
        resultEl.append(text.slice(last, m.index));      // текст між словами
        last = m.index + orig.length;

        if (fixed === orig.toLowerCase()) {
            resultEl.append(orig);                       // слово правильне
            continue;
        }
        // Зберігаємо велику першу літеру, якщо вона була в оригіналі
        const word = orig[0] === orig[0].toUpperCase() ? fixed[0].toUpperCase() + fixed.slice(1) : fixed;
        const mark = document.createElement('mark');
        mark.textContent = word;
        resultEl.append(mark);
        changes.push(`${orig} → ${word}`);
    }
    resultEl.append(text.slice(last));

    changesEl.textContent = changes.length
        ? `Виправлено (${changes.length}): ${changes.join(', ')}`
        : 'Помилок не знайдено.';
}

correctBtn.addEventListener('click', correctText);