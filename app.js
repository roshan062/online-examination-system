/********** Storage + Seed **********/
const STORE = {
    users: 'oes_users',
    questions: 'oes_questions',
    exams: 'oes_exams',
    attempts: 'oes_attempts',
    session: 'oes_session',
};
const nowISO = () => new Date().toISOString();

function get(key) { return JSON.parse(localStorage.getItem(key) || '[]'); }
function set(key, val) { localStorage.setItem(key, JSON.stringify(val)); }
function getSession() { return JSON.parse(localStorage.getItem(STORE.session) || 'null'); }
function setSession(data) { localStorage.setItem(STORE.session, JSON.stringify(data)); }
function clearSession() { localStorage.removeItem(STORE.session); }

function seedIfEmpty() {
    if (!localStorage.getItem(STORE.users)) {
        set(STORE.users, [
            { id: crypto.randomUUID(), email: 'admin@demo', pass: 'admin123', role: 'Admin', createdAt: nowISO() },
            { id: crypto.randomUUID(), email: 'inst@demo', pass: 'inst123', role: 'Instructor', createdAt: nowISO() },
            { id: crypto.randomUUID(), email: 'stud@demo', pass: 'stud123', role: 'Student', createdAt: nowISO() },
        ]);
    }
    if (!localStorage.getItem(STORE.questions)) {
        const q = [];
        const add = (subject, topic, diff, text, options, ans, marks = 1, explanation = '') =>
            q.push({ id: crypto.randomUUID(), subject, topic, diff, text, options, ans, marks, explanation, createdAt: nowISO() });
        // DBMS
        add('DBMS', 'Normalization', 'Easy', 'Which normal form removes partial dependency?', ['1NF', '2NF', '3NF', 'BCNF'], 1, 1, '2NF removes partial dependency');
        add('DBMS', 'Keys', 'Medium', 'A minimal super key is called?', ['Candidate Key', 'Primary Key', 'Foreign Key', 'Composite Key'], 0, 1, 'Candidate Key');
        add('DBMS', 'Transactions', 'Medium', 'ACID property ensuring results are permanent is?', ['Atomicity', 'Consistency', 'Isolation', 'Durability'], 3, 1, 'Durability');
        add('DBMS', 'SQL', 'Easy', 'What does SELECT * do?', ['Deletes all', 'Selects all columns', 'Updates table', 'Creates table'], 1, 1, 'All columns');
        add('DBMS', 'Indexing', 'Hard', 'Which index supports range queries efficiently?', ['Hash', 'B+ Tree', 'Bitmap', 'Full-text'], 1, 1, 'B+ trees');
        // CN
        add('CN', 'OSI', 'Easy', 'How many layers in OSI model?', ['5', '6', '7', '8'], 2, 1, '7 layers');
        add('CN', 'TCP/IP', 'Medium', 'TCP provides:', ['Connectionless, unreliable', 'Connection-oriented, reliable', 'Connectionless, reliable', 'Connection-oriented, unreliable'], 1, 1, 'Conn.-oriented reliable');
        add('CN', 'Routing', 'Hard', 'Dijkstra is used in which type?', ['Distance Vector', 'Link State', 'Path Vector', 'Hybrid'], 1, 1, 'Link State');
        add('CN', 'HTTP', 'Easy', 'Default HTTP port?', ['53', '110', '80', '25'], 2, 1, '80');
        add('CN', 'Wireless', 'Medium', '802.11n max theoretical throughput closest to:', ['11 Mbps', '54 Mbps', '300 Mbps', '1 Gbps'], 2, 1, '~300 Mbps');
        set(STORE.questions, q);
    }
    if (!localStorage.getItem(STORE.exams)) {
        const start = new Date(Date.now() - 5 * 60 * 1000).toISOString();
        const end = new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString();
        set(STORE.exams, [
            { id: crypto.randomUUID(), title: 'CN Basic Quiz', subject: 'CN', topics: [], count: 5, durationMin: 8, marks: 1, neg: 0.25, mix: '60/30/10', start, end, createdAt: nowISO(), createdBy: 'inst@demo' },
        ]);
    }
    if (!localStorage.getItem(STORE.attempts)) set(STORE.attempts, []);
}

/********** Utilities **********/
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);
const fmtDT = (iso) => new Date(iso).toLocaleString();
const within = (isoStart, isoEnd, at = new Date()) => at >= new Date(isoStart) && at <= new Date(isoEnd);
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a; }
function sample(arr, n) { return shuffle([...arr]).slice(0, n); }
function parseMix(mix) {
    if (!mix) return null;
    const parts = mix.split('/').map(s => parseInt(s.trim(), 10));
    if (parts.length !== 3 || parts.some(isNaN)) return null;
    const total = parts[0] + parts[1] + parts[2];
    return { E: parts[0] / total, M: parts[1] / total, H: parts[2] / total };
}

/********** Auth & Nav **********/
let currentUser = null;
function setView(id) {
    ['homeView', 'adminUsers', 'instBank', 'instExams', 'studAvail', 'studAttempts', 'examView', 'resultView'].forEach(v => $('#' + v).classList.add('hide'));
    if (id) $('#' + id).classList.remove('hide');
}
function populateNav() {
    const common = $('#navCommon');
    common.innerHTML = `<div class="flex"><button class="btn" data-jump="homeView">Home</button>
    <button class="btn" onclick="exportJSON()">Export Data</button></div>`;

    $('#navAdmin').classList.toggle('hide', currentUser.role !== 'Admin');
    $('#navInstructor').classList.toggle('hide', currentUser.role !== 'Instructor');
    $('#navStudent').classList.toggle('hide', currentUser.role !== 'Student');

    $('#navAdmin').innerHTML = `<div class="flex"><button class="btn" data-jump="adminUsers">Users</button></div>`;
    $('#navInstructor').innerHTML = `<div class="flex"><button class="btn" data-jump="instBank">Question Bank</button>
    <button class="btn" data-jump="instExams">Exams</button></div>`;
    $('#navStudent').innerHTML = `<div class="flex"><button class="btn" data-jump="studAvail">Available Exams</button>
    <button class="btn" data-jump="studAttempts">My Attempts</button></div>`;
    $$('#dashWrap [data-jump]').forEach(b => b.onclick = () => setView(b.getAttribute('data-jump')));
}

function login() {
    const email = $('#loginEmail').value.trim();
    const pass = $('#loginPass').value;
    const u = get(STORE.users).find(x => x.email === email && x.pass === pass);
    if (!u) { $('#loginMsg').classList.remove('hide'); return; }
    $('#loginMsg').classList.add('hide');
    currentUser = { id: u.id, email: u.email, role: u.role };
    setSession(currentUser);
    onLogin();
}
function onLogin() {
    $('#loginView').classList.add('hide');
    $('#dashWrap').classList.remove('hide');
    $('#userPill').classList.remove('hide');
    $('#userName').textContent = currentUser.email;
    $('#userRole').textContent = currentUser.role;
    populateNav();
    refreshOverview();
    if (currentUser.role === 'Admin') setView('adminUsers');
    if (currentUser.role === 'Instructor') setView('instBank');
    if (currentUser.role === 'Student') setView('studAvail');
}
function logout() { clearSession(); location.reload(); }

/********** Dashboard – Overview **********/
function refreshOverview() {
    const users = get(STORE.users).length;
    const q = get(STORE.questions).length;
    const e = get(STORE.exams).length;
    $('#usersCount').textContent = users;
    $('#qCount').textContent = q;
    $('#eCount').textContent = e;
    $('#usersBar').style.width = Math.min(100, users * 10) + '%';
    $('#qBar').style.width = Math.min(100, q * 5) + '%';
    $('#eBar').style.width = Math.min(100, e * 20) + '%';
}

/********** Admin – Users **********/
function drawUsers() {
    const tbody = $('#usersTbl tbody');
    const users = get(STORE.users);
    tbody.innerHTML = users.map(u => `<tr>
    <td>${u.email}</td><td><span class="chip">${u.role}</span></td>
    <td>
      <button class="btn" onclick="resetPass('${u.id}')">Reset PW</button>
      <button class="btn danger" onclick="delUser('${u.id}')">Delete</button>
    </td></tr>`).join('');
}
function resetPass(id) {
    const np = prompt('New password for user:');
    if (!np) return;
    const users = get(STORE.users).map(u => u.id === id ? { ...u, pass: np } : u);
    set(STORE.users, users); alert('Password updated.');
}
function delUser(id) { if (!confirm('Delete user?')) return; set(STORE.users, get(STORE.users).filter(u => u.id !== id)); drawUsers(); refreshOverview(); }

$('#uCreate')?.addEventListener('click', () => {
    const role = $('#uRole').value; const email = $('#uEmail').value.trim(); const pass = $('#uPass').value;
    if (!email || !pass) return alert('Email & password required.');
    const users = get(STORE.users);
    if (users.some(u => u.email === email)) return alert('Email already exists.');
    users.push({ id: crypto.randomUUID(), email, pass, role, createdAt: nowISO() });
    set(STORE.users, users); drawUsers(); refreshOverview(); $('#uEmail').value = ''; $('#uPass').value = '';
});

/********** Instructor – Question Bank **********/
function drawBank() {
    const tbody = $('#bankTbl tbody');
    const S = $('#fSubject').value.trim().toLowerCase();
    const T = $('#fTopic').value.trim().toLowerCase();
    const D = $('#fDiff').value;
    let items = get(STORE.questions);
    if (S) items = items.filter(x => x.subject.toLowerCase().includes(S));
    if (T) items = items.filter(x => x.topic.toLowerCase().includes(T));
    if (D !== "All") items = items.filter(x => x.diff === D);
    tbody.innerHTML = items.map((q, i) => `<tr>
    <td>${i + 1}</td><td>${q.subject}</td><td>${q.topic}</td><td>${q.diff}</td>
    <td>${q.text}</td><td>${'ABCD'[q.ans]}</td><td>${q.marks}</td>
    <td><button class="btn" onclick="editQ('${q.id}')">Edit</button> <button class="btn danger" onclick="delQ('${q.id}')">Delete</button></td>
  </tr>`).join('');
}
function delQ(id) { if (!confirm('Delete question?')) return; set(STORE.questions, get(STORE.questions).filter(q => q.id !== id)); drawBank(); refreshOverview(); }
function editQ(id) {
    const q = get(STORE.questions).find(x => x.id === id); if (!q) return;
    const nt = prompt('Edit question text:', q.text); if (!nt) return;
    const qs = get(STORE.questions).map(x => x.id === id ? { ...x, text: nt } : x); set(STORE.questions, qs); drawBank();
}

$('#addQ')?.addEventListener('click', () => {
    const subject = $('#qSubject').value.trim(); const topic = $('#qTopic').value.trim(); const diff = $('#qDiff').value;
    const text = $('#qText').value.trim(); const options = [$('#o0').value, $('#o1').value, $('#o2').value, $('#o3').value];
    const ans = parseInt($('#qAns').value, 10); const marks = parseFloat($('#qMarks').value || '1'); const explanation = $('#qExpl').value.trim();
    if (!subject || !topic || !text || options.some(x => !x)) return alert('Fill subject, topic, question and all options');
    const items = get(STORE.questions);
    items.push({ id: crypto.randomUUID(), subject, topic, diff, text, options, ans, marks, explanation, createdAt: nowISO() });
    set(STORE.questions, items);
    ['#qText', '#o0', '#o1', '#o2', '#o3', '#qExpl'].forEach(s => $(s).value = ''); refreshOverview(); drawBank();
});
$('#applyQFilter')?.addEventListener('click', drawBank);
$('#seedBtn')?.addEventListener('click', () => { if (confirm('Add 10 more varied sample questions?')) seedMoreQs(); });

function seedMoreQs() {
    const topics = [
        ['OS', 'Scheduling', 'Medium', 'Which algorithm can cause starvation?', ['FCFS', 'Round Robin', 'SJF', 'Priority (non-preemptive)'], 3, 'Priority may starve low prio'],
        ['OS', 'Deadlock', 'Easy', 'Deadlock avoidance uses:', ['Banker\'s', 'FIFO', 'LRU', 'Mutex'], 0, 'Banker\'s algo'],
        ['SE', 'SDLC', 'Easy', 'Which phase collects requirements?', ['Design', 'Analysis', 'Coding', 'Testing'], 1, 'Analysis'],
        ['SE', 'Testing', 'Medium', 'Which tests integrated modules?', ['Unit', 'Integration', 'System', 'UAT'], 1, 'Integration'],
        ['CN', 'Security', 'Hard', 'TLS works at which layer (OSI mapping)?', ['App', 'Transport', 'Network', 'Link'], 1, 'Transport'],
        ['DBMS', 'Concurrency', 'Hard', 'Phenomenon prevented by serializable?', ['Dirty Read', 'Non-repeatable', 'Phantom', 'All'], 3, 'All'],
        ['DBMS', 'ER', 'Easy', 'ER to relational: entity becomes:', ['Table', 'Index', 'Trigger', 'View'], 0, 'Table'],
        ['AI', 'ML', 'Easy', 'Supervised learning uses:', ['Unlabeled', 'Reinforcement', 'Labeled', 'No data'], 2, 'Labeled data'],
        ['AI', 'DL', 'Medium', 'Activation often used:', ['Sigmoid', 'Step', 'None', 'Both'], 0, 'Sigmoid/ReLU variants'],
        ['CN', 'LAN', 'Easy', 'Which is not a topology?', ['Star', 'Bus', 'Tree', 'Sphere'], 3, 'Sphere is not']
    ];
    const items = get(STORE.questions);
    topics.forEach(([subject, topic, diff, text, options, ans, explanation]) =>
        items.push({ id: crypto.randomUUID(), subject, topic, diff, text, options, ans, marks: 1, explanation, createdAt: nowISO() }));
    set(STORE.questions, items); drawBank(); refreshOverview();
}

/********** Instructor – Exams **********/
function drawExams() {
    const tbody = $('#examTbl tbody');
    const exams = get(STORE.exams);
    const attempts = get(STORE.attempts);
    tbody.innerHTML = exams.map(ex => {
        const a = attempts.filter(t => t.examId === ex.id && t.status === 'submitted');
        const avg = a.length ? (a.reduce((s, t) => s + t.score, 0) / a.length).toFixed(2) : '-';
        return `<tr>
      <td>${ex.title}</td>
      <td><span class="chip">${fmtDT(ex.start)}</span> → <span class="chip">${fmtDT(ex.end)}</span></td>
      <td>${[ex.subject || 'Any', (ex.topics || []).join(', ') || 'All'].join(' / ')}</td>
      <td>${ex.count}</td>
      <td>${ex.marks} / -${ex.neg}</td>
      <td>${a.length} attempts, Avg: <b>${avg}</b></td>
      <td>
        <button class="btn" onclick="viewExamStats('${ex.id}')">Stats</button>
        <button class="btn danger" onclick="delExam('${ex.id}')">Delete</button>
      </td>
    </tr>`
    }).join('');
}
function delExam(id) { if (!confirm('Delete exam?')) return; set(STORE.exams, get(STORE.exams).filter(e => e.id !== id)); drawExams(); refreshOverview(); }

function createExam() {
    const title = $('#exTitle').value.trim(); const subject = $('#exSubject').value.trim();
    const topics = ($('#exTopics').value.trim() || '').split(',').map(s => s.trim()).filter(Boolean);
    const count = parseInt($('#exCount').value, 10); const durationMin = parseInt($('#exDur').value, 10);
    const marks = parseFloat($('#exMarks').value); const neg = parseFloat($('#exNeg').value);
    const mixStr = $('#exMix').value.trim(); const start = $('#exStart').value ? new Date($('#exStart').value).toISOString() : nowISO();
    const end = $('#exEnd').value ? new Date($('#exEnd').value).toISOString() : new Date(Date.now() + 60 * 60 * 1000).toISOString();
    if (!title || !count || !durationMin) return alert('Title, question count and duration are required.');
    const ex = { id: crypto.randomUUID(), title, subject, topics, count, durationMin, marks, neg, mix: mixStr, start, end, createdAt: nowISO(), createdBy: currentUser.email };
    const arr = get(STORE.exams); arr.push(ex); set(STORE.exams, arr); drawExams(); refreshOverview();
    ['#exTitle', '#exSubject', '#exTopics', '#exCount', '#exDur', '#exMarks', '#exNeg', '#exMix', '#exStart', '#exEnd'].forEach(s => $(s).value = '');
}

function viewExamStats(examId) {
    const ex = get(STORE.exams).find(x => x.id === examId); if (!ex) return;
    const attempts = get(STORE.attempts).filter(t => t.examId === examId && t.status === 'submitted');
    const n = attempts.length;
    const avg = n ? (attempts.reduce((s, t) => s + t.score, 0) / n).toFixed(2) : '-';
    const body = [
        `<h3>${ex.title} — Stats</h3>`,
        `<div class="note">Window: ${fmtDT(ex.start)} → ${fmtDT(ex.end)} | Filter: ${(ex.subject || 'Any')} / ${(ex.topics || []).join(', ') || 'All'}</div>`,
        `<div class="mt12">Attempts: <b>${n}</b> | Average Score: <b>${avg}</b></div>`
    ];
    const byDiff = { Easy: 0, Medium: 0, Hard: 0 };
    attempts.forEach(a => { Object.entries(a.breakdown.byDiff).forEach(([k, v]) => byDiff[k] = (byDiff[k] || 0) + v); });
    const totalCorrect = Object.values(byDiff).reduce((s, x) => s + x, 0) || 1;
    body.push(`<div class="mt16 card"><div class="hd"><b>Correct by Difficulty</b></div><div class="bd">
    ${['Easy', 'Medium', 'Hard'].map(d => {
        const pct = Math.round((byDiff[d] || 0) / totalCorrect * 100);
        return `<div class="mt8"><div class="flex"><span style="width:120px">${d}</span><div style="flex:1" class="bar gray"><div class="bar" style="width:${pct}%"></div></div><span class="right">${pct}%</span></div></div>`
    }).join('')}
  </div></div>`);
    $('#resultBody').innerHTML = body.join('');
    setView('resultView');
}
$('#createExam')?.addEventListener('click', createExam);

/********** Student – Available & Attempts **********/
function drawAvailable() {
    const tbody = $('#availTbl tbody');
    const exams = get(STORE.exams).filter(ex => within(ex.start, ex.end));
    tbody.innerHTML = exams.map(ex => {
        return `<tr>
      <td>${ex.title}</td>
      <td>${fmtDT(ex.start)}</td>
      <td>${fmtDT(ex.end)}</td>
      <td>${ex.durationMin} min</td>
      <td><button class="btn primary" onclick="startExam('${ex.id}')">Start</button></td>
    </tr>`
    }).join('');
}
function drawAttempts() {
    const tbody = $('#attemptTbl tbody');
    const atts = get(STORE.attempts).filter(a => a.userId === currentUser.id).sort((a, b) => new Date(b.submittedAt || b.startedAt) - new Date(a.submittedAt || a.startedAt));
    tbody.innerHTML = atts.map(a => {
        const ex = get(STORE.exams).find(e => e.id === a.examId) || { title: '(deleted)' };
        const status = `<span class="chip">${a.status}</span>`;
        const score = a.status === 'submitted' ? a.score.toFixed(2) : '-';
        return `<tr>
      <td>${ex.title}</td><td>${status}</td><td>${score}</td><td>${a.submittedAt ? fmtDT(a.submittedAt) : '-'}</td>
      <td>${a.status === 'submitted' ? `<button class=btn onclick="viewAttempt('${a.id}')">View</button>` : ''}</td>
    </tr>`
    }).join('');
}

/********** Exam Generation & Delivery **********/
let live = { timer: null, remainMs: 0, attempt: null, idx: 0 };

function generatePaper(ex) {
    const bank = get(STORE.questions);
    let pool = bank.filter(q => !ex.subject || q.subject.toLowerCase() === ex.subject.toLowerCase());
    if (ex.topics && ex.topics.length) pool = pool.filter(q => ex.topics.map(t => t.toLowerCase()).includes(q.topic.toLowerCase()));
    if (pool.length < ex.count) throw new Error('Not enough questions matching filters.');
    const mix = parseMix(ex.mix);
    if (!mix) { return sample(pool, ex.count); }
    const needE = Math.round(ex.count * mix.E);
    const needM = Math.round(ex.count * mix.M);
    let needH = ex.count - needE - needM;
    const E = pool.filter(q => q.diff === 'Easy');
    const M = pool.filter(q => q.diff === 'Medium');
    const H = pool.filter(q => q.diff === 'Hard');
    let paper = [...sample(E, Math.min(needE, E.length)), ...sample(M, Math.min(needM, M.length)), ...sample(H, Math.min(needH, H.length))];
    if (paper.length < ex.count) {
        const remaining = pool.filter(x => !paper.includes(x));
        paper = paper.concat(sample(remaining, ex.count - paper.length));
    }
    return shuffle(paper).slice(0, ex.count);
}

function startExam(examId) {
    const ex = get(STORE.exams).find(x => x.id === examId); if (!ex) return alert('Exam not found');
    if (!within(ex.start, ex.end)) return alert('Exam not in active window');

    const mine = get(STORE.attempts).find(a => a.userId === currentUser.id && a.examId === examId && a.status === 'ongoing');
    let attempt = mine;
    if (!attempt) {
        let paper;
        try { paper = generatePaper(ex).map(q => ({ qid: q.id, choice: null, marked: false })); }
        catch (err) { return alert(err.message); }
        attempt = { id: crypto.randomUUID(), userId: currentUser.id, examId, status: 'ongoing', paper, startedAt: nowISO(), submittedAt: null, answers: {}, score: 0, breakdown: { byDiff: { Easy: 0, Medium: 0, Hard: 0 } } };
        const all = get(STORE.attempts); all.push(attempt); set(STORE.attempts, all);
    }
    live.attempt = attempt; live.idx = 0;
    const msTotal = getRemainingMs(examId, attempt);
    live.remainMs = msTotal;
    renderExam(ex, attempt);
    tickTimer();
    setView('examView');
    window.onbeforeunload = () => 'Exam in progress. Are you sure you want to leave?';
}

function getRemainingMs(examId, attempt) {
    const ex = get(STORE.exams).find(x => x.id === examId);
    const start = new Date(attempt.startedAt).getTime();
    const total = ex.durationMin * 60 * 1000;
    const elapsed = Date.now() - start;
    return Math.max(0, total - elapsed);
}

function tickTimer() {
    clearInterval(live.timer);
    const update = () => {
        live.remainMs -= 1000; if (live.remainMs < 0) live.remainMs = 0;
        const m = String(Math.floor(live.remainMs / 60000)).padStart(2, '0');
        const s = String(Math.floor((live.remainMs % 60000) / 1000)).padStart(2, '0');
        $('#timeLeft').textContent = `${m}:${s}`;
        if (live.remainMs === 0) { clearInterval(live.timer); submitExam(); }
    };
    update(); live.timer = setInterval(update, 1000);
}

function renderExam(ex, attempt) {
    $('#examTitle').textContent = ex.title;
    const nav = attempt.paper.map((item, i) => {
        const q = get(STORE.questions).find(x => x.id === item.qid);
        const cls = ['qbtn', item.choice != null ? 'answered' : '', i === live.idx ? 'active' : '', item.marked ? 'marked' : ''].join(' ');
        return `<button class="${cls}" onclick="gotoQ(${i})">${i + 1}</button>`
    }).join('');
    $('#qNav').innerHTML = nav;

    const cur = attempt.paper[live.idx];
    const q = get(STORE.questions).find(x => x.id === cur.qid);
    $('#qHdr').textContent = `Question ${live.idx + 1} of ${attempt.paper.length} — ${q.subject} / ${q.topic} [${q.diff}]`;

    const opts = q.options.map((op, idx) => {
        const checked = cur.choice === idx ? 'checked' : '';
        return `<label class="card" style="display:block; padding:10px 12px; margin:8px 0;">
      <div class="flex"><input type="radio" name="opt" value="${idx}" ${checked} onchange="choose(${idx})"/> <div>${'ABCD'[idx]}. ${op}</div></div>
    </label>`;
    }).join('');
    $('#qBody').innerHTML = `<div>${q.text}</div>${opts}
    <div class="flex mt12"><button class="btn" onclick="prevQ()">Prev</button><button class="btn" onclick="nextQ()">Next</button><div class="right note">Auto-saves your selection</div></div>`;
    $('#markBtn').onclick = () => { cur.marked = !cur.marked; renderExam(ex, attempt); saveAttempt(attempt); };
}

function gotoQ(i) { live.idx = i; const ex = get(STORE.exams).find(e => e.id === live.attempt.examId); renderExam(ex, live.attempt); }
function prevQ() { if (live.idx > 0) gotoQ(live.idx - 1); }
function nextQ() { if (live.idx < live.attempt.paper.length - 1) gotoQ(live.idx + 1); }
function choose(idx) { live.attempt.paper[live.idx].choice = idx; saveAttempt(live.attempt); renderExam(get(STORE.exams).find(e => e.id === live.attempt.examId), live.attempt); }
function saveAttempt(a) { set(STORE.attempts, get(STORE.attempts).map(x => x.id === a.id ? a : x)); }

document.getElementById('submitExam')?.addEventListener('click', () => { if (confirm('Submit exam?')) submitExam(); });
function submitExam() {
    clearInterval(live.timer);
    window.onbeforeunload = null;
    const a = live.attempt; const ex = get(STORE.exams).find(e => e.id === a.examId);
    let score = 0; const byDiff = { Easy: 0, Medium: 0, Hard: 0 };
    a.paper.forEach(item => {
        const q = get(STORE.questions).find(x => x.id === item.qid);
        if (item.choice == null) return;
        if (item.choice === q.ans) { score += ex.marks; byDiff[q.diff] = (byDiff[q.diff] || 0) + 1; }
        else { score -= ex.neg; }
    });
    a.status = 'submitted'; a.submittedAt = nowISO(); a.score = Math.max(0, score); a.breakdown = { byDiff };
    saveAttempt(a);
    showResult(a);
}

function viewAttempt(id) { const a = get(STORE.attempts).find(x => x.id === id); if (a) showResult(a); }
function showResult(a) {
    const ex = get(STORE.exams).find(e => e.id === a.examId) || {};
    const body = [];
    body.push(`<h3>${ex.title || 'Exam'} — Result</h3>`);
    body.push(`<div class="note">Submitted at ${fmtDT(a.submittedAt)}</div>`);
    body.push(`<div class="mt8 alert ok"><b>Score:</b> ${a.score.toFixed(2)} (Marks: +${ex.marks}, Negative: -${ex.neg})</div>`);
    const rows = a.paper.map((item, i) => {
        const q = get(STORE.questions).find(x => x.id === item.qid);
        const correct = item.choice === q.ans;
        const your = item.choice != null ? 'ABCD'[item.choice] : '-';
        const right = 'ABCD'[q.ans];
        return `<tr>
      <td>${i + 1}</td><td>${q.subject}/${q.topic}</td><td>${q.diff}</td><td>${q.text}</td><td>${your}</td><td>${right}</td>
      <td>${correct ? `<span class=chip style="background:rgba(16,185,129,.2)">Correct</span>` : `<span class=chip style="background:rgba(239,68,68,.2)">Wrong</span>`}</td>
    </tr>`
    }).join('');
    body.push(`<div class="mt16 card"><div class="hd"><b>Review</b></div><div class="bd"><table><thead><tr><th>#</th><th>Subject/Topic</th><th>Diff</th><th>Question</th><th>Your</th><th>Ans</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table></div></div>`);
    const bd = a.breakdown.byDiff || { Easy: 0, Medium: 0, Hard: 0 }; const sum = Object.values(bd).reduce((s, x) => s + x, 0) || 1;
    body.push(`<div class="mt16 card"><div class="hd"><b>Correct by Difficulty</b></div><div class="bd">
    ${['Easy', 'Medium', 'Hard'].map(d => { const pct = Math.round((bd[d] || 0) / sum * 100); return `<div class=mt8><div class="flex"><span style="width:120px">${d}</span><div style="flex:1" class="bar gray"><div class="bar" style="width:${pct}%"></div></div><span class="right">${pct}%</span></div></div>` }).join('')}
  </div></div>`);
    $('#resultBody').innerHTML = body.join('');
    setView('resultView');
}

/********** Export / Clock **********/
function exportJSON() {
    const blob = new Blob([JSON.stringify({ users: get(STORE.users), questions: get(STORE.questions), exams: get(STORE.exams), attempts: get(STORE.attempts) }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'oes-data.json'; a.click(); URL.revokeObjectURL(a.href);
}
setInterval(() => { const el = document.getElementById('clock'); if (el) el.textContent = new Date().toLocaleString(); }, 1000);

/********** Bootstrap app **********/
seedIfEmpty();
const sess = getSession();
if (sess) { currentUser = sess; onLogin(); }
else { document.getElementById('loginView')?.classList.remove('hide'); }

document.getElementById('loginBtn')?.addEventListener('click', login);
document.getElementById('logoutBtn')?.addEventListener('click', logout);

// auto-refresh lists when dashboard becomes visible
const dashWrap = document.getElementById('dashWrap');
if (dashWrap) {
    const obs = new MutationObserver(() => {
        if (!dashWrap.classList.contains('hide')) {
            drawUsers(); drawBank(); drawExams(); drawAvailable(); drawAttempts(); refreshOverview();
        }
    });
    obs.observe(dashWrap, { attributes: true });
}
