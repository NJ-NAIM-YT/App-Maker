import type { TemplateItem } from '../types';

export const APP_TEMPLATES: TemplateItem[] = [
  {
    id: 'todo',
    name: { en: 'Todo List App', bn: 'টু-ডু লিস্ট অ্যাপ' },
    category: { en: 'Productivity', bn: 'প্রোডাক্টিভিটি' },
    description: {
      en: 'Clean daily task manager with filters, completion counters, and persistent localStorage.',
      bn: 'ফিল্টার, কাউন্টার এবং লোকাল স্টোরেজসহ সহজ দৈনন্দিন কাজের তালিকা।',
    },
    packageId: 'com.apkmaker.todoapp',
    accentColor: '#059669',
    html: `<div class="app">
  <header class="header">
    <div>
      <h1>Today</h1>
      <p id="dateLabel" class="subtitle"></p>
    </div>
    <div id="counter" class="counter">0 left</div>
  </header>

  <form id="todoForm" class="input-row">
    <input id="todoInput" type="text" placeholder="Add a new task…" autocomplete="off" />
    <button type="submit">Add</button>
  </form>

  <div class="filters">
    <button class="filter active" data-filter="all">All</button>
    <button class="filter" data-filter="active">Active</button>
    <button class="filter" data-filter="done">Completed</button>
  </div>

  <ul id="todoList" class="list"></ul>
</div>`,
    css: `* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  background: #f8fafc;
  color: #0f172a;
  min-height: 100vh;
  padding: 20px 16px 32px;
}

.app {
  max-width: 420px;
  margin: 0 auto;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-bottom: 18px;
}

h1 {
  font-size: 26px;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.subtitle {
  font-size: 13px;
  color: #64748b;
  margin-top: 2px;
}

.counter {
  font-size: 13px;
  font-weight: 600;
  color: #059669;
  font-variant-numeric: tabular-nums;
}

.input-row {
  display: flex;
  gap: 8px;
  margin-bottom: 14px;
}

.input-row input {
  flex: 1;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  border-radius: 12px;
  padding: 12px 14px;
  font-size: 15px;
  outline: none;
}

.input-row input:focus {
  border-color: #059669;
}

.input-row button {
  border: none;
  background: #059669;
  color: #ffffff;
  font-weight: 600;
  font-size: 14px;
  padding: 0 18px;
  border-radius: 12px;
  cursor: pointer;
}

.filters {
  display: flex;
  gap: 6px;
  margin-bottom: 14px;
  background: #e2e8f0;
  padding: 4px;
  border-radius: 10px;
}

.filter {
  flex: 1;
  border: none;
  background: transparent;
  padding: 7px 10px;
  border-radius: 7px;
  font-size: 13px;
  font-weight: 600;
  color: #475569;
  cursor: pointer;
}

.filter.active {
  background: #ffffff;
  color: #0f172a;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
}

.list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.item {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 12px 14px;
}

.item.done .text {
  text-decoration: line-through;
  color: #94a3b8;
}

.check {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 2px solid #cbd5e1;
  background: transparent;
  cursor: pointer;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 12px;
}

.item.done .check {
  background: #059669;
  border-color: #059669;
}

.text {
  flex: 1;
  font-size: 15px;
  line-height: 1.35;
}

.del {
  border: none;
  background: transparent;
  color: #94a3b8;
  font-size: 18px;
  cursor: pointer;
  padding: 2px 6px;
}

.empty {
  text-align: center;
  color: #64748b;
  font-size: 14px;
  padding: 36px 12px;
}`,
    js: `const STORAGE_KEY = 'apk_maker_todos_v1';
let filter = 'all';

let todos = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') || [
  { id: 1, text: 'Plan weekend groceries', done: false },
  { id: 2, text: 'Export Android APK build', done: true },
  { id: 3, text: 'Test app icon on home screen', done: false }
];

const listEl = document.getElementById('todoList');
const formEl = document.getElementById('todoForm');
const inputEl = document.getElementById('todoInput');
const counterEl = document.getElementById('counter');
const dateEl = document.getElementById('dateLabel');

dateEl.textContent = new Date().toLocaleDateString(undefined, {
  weekday: 'long',
  month: 'short',
  day: 'numeric'
});

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function render() {
  const remaining = todos.filter(t => !t.done).length;
  counterEl.textContent = remaining + ' left';

  const visible = todos.filter(t => {
    if (filter === 'active') return !t.done;
    if (filter === 'done') return t.done;
    return true;
  });

  if (!visible.length) {
    listEl.innerHTML = '<li class="empty">No tasks here yet.</li>';
    return;
  }

  listEl.innerHTML = '';
  visible.forEach(item => {
    const li = document.createElement('li');
    li.className = 'item' + (item.done ? ' done' : '');

    const checkBtn = document.createElement('button');
    checkBtn.className = 'check';
    checkBtn.textContent = item.done ? '✓' : '';
    checkBtn.onclick = () => {
      item.done = !item.done;
      save();
      render();
    };

    const span = document.createElement('span');
    span.className = 'text';
    span.textContent = item.text;

    const delBtn = document.createElement('button');
    delBtn.className = 'del';
    delBtn.textContent = '×';
    delBtn.onclick = () => {
      todos = todos.filter(t => t.id !== item.id);
      save();
      render();
    };

    li.append(checkBtn, span, delBtn);
    listEl.appendChild(li);
  });
}

formEl.addEventListener('submit', e => {
  e.preventDefault();
  const text = inputEl.value.trim();
  if (!text) return;
  todos.unshift({ id: Date.now(), text, done: false });
  inputEl.value = '';
  save();
  render();
});

document.querySelectorAll('.filter').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    filter = btn.dataset.filter;
    render();
  });
});

render();`,
  },
  {
    id: 'calculator',
    name: { en: 'Calculator', bn: 'ক্যালকুলেটর' },
    category: { en: 'Utility', bn: 'ইউটিলিটি' },
    description: {
      en: 'Tactile mobile calculator with safe expression parsing and clear history display.',
      bn: 'নিরাপদ ক্যালকুলেশন লজিক ও হিস্টোরি ডিসপ্লেসহ আধুনিক মোবাইল ক্যালকুলেটর।',
    },
    packageId: 'com.apkmaker.calculator',
    accentColor: '#0284c7',
    html: `<div class="calc">
  <div class="display">
    <div id="expr" class="expr">0</div>
    <div id="result" class="result">0</div>
  </div>
  <div class="keys">
    <button class="fn" data-key="C">C</button>
    <button class="fn" data-key="DEL">⌫</button>
    <button class="fn" data-key="%">%</button>
    <button class="op" data-key="/">÷</button>

    <button data-key="7">7</button>
    <button data-key="8">8</button>
    <button data-key="9">9</button>
    <button class="op" data-key="*">×</button>

    <button data-key="4">4</button>
    <button data-key="5">5</button>
    <button data-key="6">6</button>
    <button class="op" data-key="-">−</button>

    <button data-key="1">1</button>
    <button data-key="2">2</button>
    <button data-key="3">3</button>
    <button class="op" data-key="+">+</button>

    <button class="zero" data-key="0">0</button>
    <button data-key=".">.</button>
    <button class="eq" data-key="=">=</button>
  </div>
</div>`,
    css: `* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  background: #0f172a;
  color: #f8fafc;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  min-height: 100vh;
  display: flex;
  align-items: flex-end;
  padding: 16px;
}

.calc {
  width: 100%;
  max-width: 380px;
  margin: 0 auto;
}

.display {
  text-align: right;
  padding: 20px 8px 24px;
}

.expr {
  font-size: 18px;
  color: #94a3b8;
  min-height: 26px;
  word-break: break-all;
}

.result {
  font-size: 46px;
  font-weight: 600;
  letter-spacing: -0.03em;
  font-variant-numeric: tabular-nums;
  margin-top: 6px;
}

.keys {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}

button {
  height: 62px;
  border-radius: 16px;
  border: none;
  background: #1e293b;
  color: #f8fafc;
  font-size: 22px;
  font-weight: 500;
  cursor: pointer;
  transition: transform 0.1s ease, background 0.15s ease;
}

button:active {
  transform: scale(0.96);
}

button.fn {
  background: #334155;
  color: #e2e8f0;
}

button.op {
  background: #0369a1;
  color: #ffffff;
}

button.eq {
  background: #059669;
  color: #ffffff;
}

button.zero {
  grid-column: span 2;
}`,
    js: `const exprEl = document.getElementById('expr');
const resultEl = document.getElementById('result');
let tokens = ['0'];

function safeCompute(expression) {
  const clean = expression.replace(/[^0-9.+\\-*/%() ]/g, '');
  const parts = clean.match(/\\d*\\.?\\d+|[+\\-*/%]/g);
  if (!parts || parts.length === 0) return 0;

  // Compute *, /, % first then +, -
  let values = [];
  let ops = [];

  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (['+', '-', '*', '/', '%'].includes(p)) {
      ops.push(p);
    } else {
      values.push(parseFloat(p));
      while (ops.length && ['*', '/', '%'].includes(ops[ops.length - 1]) && values.length >= 2) {
        const op = ops.pop();
        const b = values.pop();
        const a = values.pop();
        if (op === '*') values.push(a * b);
        else if (op === '/') values.push(b === 0 ? NaN : a / b);
        else if (op === '%') values.push(a % b);
      }
    }
  }

  let acc = values[0] || 0;
  for (let i = 0; i < ops.length; i++) {
    const rhs = values[i + 1] ?? 0;
    acc = ops[i] === '+' ? acc + rhs : acc - rhs;
  }
  return Number.isFinite(acc) ? Math.round(acc * 1e8) / 1e8 : 'Error';
}

function updateDisplay() {
  const str = tokens.join('');
  exprEl.textContent = str;
  const val = safeCompute(str);
  resultEl.textContent = val;
}

document.querySelectorAll('button').forEach(btn => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.key;
    if (key === 'C') {
      tokens = ['0'];
    } else if (key === 'DEL') {
      tokens = tokens.length > 1 ? tokens.slice(0, -1) : ['0'];
    } else if (key === '=') {
      const val = safeCompute(tokens.join(''));
      tokens = [String(val)];
    } else {
      if (tokens.length === 1 && tokens[0] === '0' && /[0-9]/.test(key)) {
        tokens = [key];
      } else {
        tokens.push(key);
      }
    }
    updateDisplay();
  });
});

updateDisplay();`,
  },
  {
    id: 'quiz',
    name: { en: 'Quiz App', bn: 'কুইজ অ্যাপ' },
    category: { en: 'Education', bn: 'শিক্ষা' },
    description: {
      en: 'Interactive multiple-choice quiz with progress bar, instant feedback, and final score.',
      bn: 'প্রোগ্রেস বার, তাৎক্ষণিক উত্তর ও স্কোরবোর্ডসহ ইন্টারঅ্যাক্টিভ কুইজ অ্যাপ।',
    },
    packageId: 'com.apkmaker.quizapp',
    accentColor: '#7c3aed',
    html: `<div class="quiz">
  <div class="top">
    <span id="stepLabel">Question 1 of 4</span>
    <span id="scoreLabel">Score: 0</span>
  </div>
  <div class="bar"><div id="barFill" class="bar-fill"></div></div>

  <main id="card" class="card">
    <h2 id="question"></h2>
    <div id="options" class="options"></div>
    <p id="feedback" class="feedback"></p>
    <button id="nextBtn" class="next hidden">Next Question</button>
  </main>

  <section id="done" class="card hidden done">
    <h2>Quiz Complete</h2>
    <p id="finalScore" class="final"></p>
    <button id="restartBtn" class="next">Play Again</button>
  </section>
</div>`,
    css: `* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  background: #f1f5f9;
  color: #0f172a;
  min-height: 100vh;
  padding: 20px 16px;
}

.quiz {
  max-width: 400px;
  margin: 0 auto;
}

.top {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  font-weight: 600;
  color: #475569;
  margin-bottom: 10px;
  font-variant-numeric: tabular-nums;
}

.bar {
  height: 6px;
  background: #cbd5e1;
  border-radius: 99px;
  overflow: hidden;
  margin-bottom: 20px;
}

.bar-fill {
  height: 100%;
  background: #059669;
  width: 25%;
  transition: width 0.25s ease;
}

.card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 20px;
}

h2 {
  font-size: 20px;
  line-height: 1.35;
  margin-bottom: 18px;
}

.options {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.opt {
  text-align: left;
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  padding: 13px 14px;
  border-radius: 12px;
  font-size: 15px;
  font-weight: 500;
  cursor: pointer;
}

.opt.correct {
  background: #d1fae5;
  border-color: #059669;
  color: #065f46;
}

.opt.wrong {
  background: #ffe4e6;
  border-color: #e11d48;
  color: #881337;
}

.feedback {
  margin-top: 14px;
  font-size: 14px;
  font-weight: 500;
  min-height: 20px;
}

.next {
  margin-top: 16px;
  width: 100%;
  border: none;
  background: #0f172a;
  color: #ffffff;
  padding: 13px;
  border-radius: 12px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
}

.done {
  text-align: center;
  padding: 32px 20px;
}

.final {
  font-size: 36px;
  font-weight: 700;
  color: #059669;
  margin: 12px 0 8px;
  font-variant-numeric: tabular-nums;
}

.hidden {
  display: none;
}`,
    js: `const questions = [
  {
    q: 'Which tool wraps web apps into native Android projects?',
    options: ['Capacitor', 'Sass', 'PostCSS', 'ESLint'],
    answer: 0
  },
  {
    q: 'What format must an Android package ID follow?',
    options: ['app-name-1', 'com.name.app', 'My App 2', 'http://app'],
    answer: 1
  },
  {
    q: 'Which build tool compiles Capacitor Android APKs?',
    options: ['Cargo', 'Gradle', 'Webpack', 'Composer'],
    answer: 1
  },
  {
    q: 'Which file format is recommended for Android app icons?',
    options: ['PNG', 'TXT', 'DOCX', 'MP3'],
    answer: 0
  }
];

let idx = 0;
let score = 0;
let answered = false;

const stepLabel = document.getElementById('stepLabel');
const scoreLabel = document.getElementById('scoreLabel');
const barFill = document.getElementById('barFill');
const questionEl = document.getElementById('question');
const optionsEl = document.getElementById('options');
const feedbackEl = document.getElementById('feedback');
const nextBtn = document.getElementById('nextBtn');
const cardEl = document.getElementById('card');
const doneEl = document.getElementById('done');
const finalScoreEl = document.getElementById('finalScore');

function render() {
  answered = false;
  const item = questions[idx];
  stepLabel.textContent = 'Question ' + (idx + 1) + ' of ' + questions.length;
  scoreLabel.textContent = 'Score: ' + score;
  barFill.style.width = ((idx + 1) / questions.length) * 100 + '%';
  questionEl.textContent = item.q;
  feedbackEl.textContent = '';
  nextBtn.classList.add('hidden');
  optionsEl.innerHTML = '';

  item.options.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.className = 'opt';
    btn.textContent = opt;
    btn.onclick = () => pick(i, btn);
    optionsEl.appendChild(btn);
  });
}

function pick(choice, clicked) {
  if (answered) return;
  answered = true;
  const item = questions[idx];
  const buttons = optionsEl.querySelectorAll('.opt');
  if (choice === item.answer) {
    score++;
    clicked.classList.add('correct');
    feedbackEl.textContent = 'Correct answer!';
  } else {
    clicked.classList.add('wrong');
    buttons[item.answer].classList.add('correct');
    feedbackEl.textContent = 'Correct answer: ' + item.options[item.answer];
  }
  scoreLabel.textContent = 'Score: ' + score;
  nextBtn.classList.remove('hidden');
}

nextBtn.onclick = () => {
  idx++;
  if (idx >= questions.length) {
    cardEl.classList.add('hidden');
    doneEl.classList.remove('hidden');
    finalScoreEl.textContent = score + ' / ' + questions.length;
  } else {
    render();
  }
};

document.getElementById('restartBtn').onclick = () => {
  idx = 0;
  score = 0;
  doneEl.classList.add('hidden');
  cardEl.classList.remove('hidden');
  render();
};

render();`,
  },
  {
    id: 'notes',
    name: { en: 'Notes App', bn: 'নোটস অ্যাপ' },
    category: { en: 'Writing', bn: 'লেখালেখি' },
    description: {
      en: 'Fast offline notes pad with live search, pin toggle, and automatic localStorage saving.',
      bn: 'লাইভ সার্চ ও অটো-সেভ সুবিধাসহ দ্রুত অফলাইন নোটপ্যাড অ্যাপ।',
    },
    packageId: 'com.apkmaker.notesapp',
    accentColor: '#d97706',
    html: `<div class="notes-app">
  <header>
    <h1>Quick Notes</h1>
    <button id="newBtn" class="add">+ New</button>
  </header>

  <input id="search" class="search" type="search" placeholder="Search notes…" />

  <section id="editor" class="editor hidden">
    <input id="noteTitle" type="text" placeholder="Note title" />
    <textarea id="noteBody" rows="6" placeholder="Write something…"></textarea>
    <div class="editor-actions">
      <button id="cancelBtn" class="ghost">Cancel</button>
      <button id="saveBtn" class="save">Save Note</button>
    </div>
  </section>

  <div id="grid" class="grid"></div>
</div>`,
    css: `* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  background: #fafafa;
  color: #18181b;
  min-height: 100vh;
  padding: 20px 16px 32px;
}

.notes-app {
  max-width: 420px;
  margin: 0 auto;
}

header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
}

h1 {
  font-size: 24px;
  font-weight: 700;
}

.add {
  border: none;
  background: #0f172a;
  color: #ffffff;
  font-size: 13px;
  font-weight: 600;
  padding: 8px 14px;
  border-radius: 10px;
  cursor: pointer;
}

.search {
  width: 100%;
  border: 1px solid #e4e4e7;
  background: #ffffff;
  padding: 10px 12px;
  border-radius: 10px;
  font-size: 14px;
  margin-bottom: 16px;
}

.editor {
  background: #ffffff;
  border: 1px solid #d4d4d8;
  border-radius: 14px;
  padding: 14px;
  margin-bottom: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.editor input,
.editor textarea {
  border: 1px solid #e4e4e7;
  border-radius: 8px;
  padding: 10px;
  font-size: 14px;
  font-family: inherit;
  outline: none;
}

.editor-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.ghost {
  border: 1px solid #d4d4d8;
  background: transparent;
  padding: 8px 14px;
  border-radius: 8px;
  font-size: 13px;
  cursor: pointer;
}

.save {
  border: none;
  background: #059669;
  color: #fff;
  padding: 8px 16px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.grid {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.note {
  background: #ffffff;
  border: 1px solid #e4e4e7;
  border-radius: 14px;
  padding: 14px;
}

.note-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.note h3 {
  font-size: 15px;
  font-weight: 600;
}

.note p {
  font-size: 13px;
  color: #52525b;
  line-height: 1.45;
  white-space: pre-wrap;
}

.meta {
  margin-top: 8px;
  font-size: 11px;
  color: #71717a;
  display: flex;
  justify-content: space-between;
}

.rm {
  border: none;
  background: transparent;
  color: #e11d48;
  font-size: 12px;
  cursor: pointer;
}

.hidden {
  display: none;
}`,
    js: `const KEY = 'apk_maker_notes_v1';
let notes = JSON.parse(localStorage.getItem(KEY) || 'null') || [
  {
    id: 1,
    title: 'Shopping Checklist',
    body: 'Rice, fresh vegetables, green tea, almonds.',
    updated: new Date().toLocaleDateString()
  },
  {
    id: 2,
    title: 'App Ideas',
    body: 'Prayer times widget, Bangla flashcard trainer, expense tracker.',
    updated: new Date().toLocaleDateString()
  }
];

let editingId = null;

const grid = document.getElementById('grid');
const search = document.getElementById('search');
const editor = document.getElementById('editor');
const titleEl = document.getElementById('noteTitle');
const bodyEl = document.getElementById('noteBody');

function persist() {
  localStorage.setItem(KEY, JSON.stringify(notes));
}

function render() {
  const q = search.value.trim().toLowerCase();
  const filtered = notes.filter(
    n => n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q)
  );
  grid.innerHTML = '';

  filtered.forEach(note => {
    const card = document.createElement('article');
    card.className = 'note';
    const head = document.createElement('div');
    head.className = 'note-head';

    const h3 = document.createElement('h3');
    h3.textContent = note.title || 'Untitled';
    h3.onclick = () => openEditor(note);
    h3.style.cursor = 'pointer';

    const rm = document.createElement('button');
    rm.className = 'rm';
    rm.textContent = 'Delete';
    rm.onclick = () => {
      notes = notes.filter(n => n.id !== note.id);
      persist();
      render();
    };

    const p = document.createElement('p');
    p.textContent = note.body;

    const meta = document.createElement('div');
    meta.className = 'meta';
    meta.textContent = 'Updated ' + note.updated;

    head.append(h3, rm);
    card.append(head, p, meta);
    grid.appendChild(card);
  });
}

function openEditor(note) {
  editingId = note ? note.id : null;
  titleEl.value = note ? note.title : '';
  bodyEl.value = note ? note.body : '';
  editor.classList.remove('hidden');
  titleEl.focus();
}

document.getElementById('newBtn').onclick = () => openEditor(null);
document.getElementById('cancelBtn').onclick = () => editor.classList.add('hidden');
document.getElementById('saveBtn').onclick = () => {
  const title = titleEl.value.trim() || 'Untitled';
  const body = bodyEl.value.trim();
  const updated = new Date().toLocaleDateString();
  if (editingId) {
    notes = notes.map(n => (n.id === editingId ? { ...n, title, body, updated } : n));
  } else {
    notes.unshift({ id: Date.now(), title, body, updated });
  }
  persist();
  editor.classList.add('hidden');
  render();
};

search.addEventListener('input', render);
render();`,
  },
];
