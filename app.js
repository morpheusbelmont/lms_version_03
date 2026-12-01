let db = {
    users: [
        { id: '1', user: 'docente', pass: '1234', name: 'Docente Demo', role: 'docente', color: '#2563eb', avatar: '' },
        { id: '2', user: 'estudiante', pass: '1234', name: 'Estudiante Demo', role: 'estudiante', color: '#059669', avatar: '' }
    ],
    subjects: [
        { id: 'subj-1', title: 'Diseño Gráfico Computarizado', desc: 'Fundamentos de ilustración y diseño digital.', code: 'DGC-2026', teacherId: '1' }
    ],
    enrollments: [
        { studentId: '2', subjectId: 'subj-1' }
    ],
    activities: [
        { id: 'act-1', subjectId: 'subj-1', title: 'Taller 1: Boceto y Composición', desc: 'Sube tu propuesta inicial y comenta tus avances.', fileName: 'guia_taller1.pdf' }
    ],
    submissions: [],
    chats: [],
    attendance: []
};

let currentUser = null;
let selectedLoginRole = 'estudiante';
let activeSubjectId = null;
let activeActivityId = null;
let fontScale = 1;
let darkMode = false;

window.addEventListener('DOMContentLoaded', () => {
    loadPreferences();
    loadDatabase();
    runPreloader(() => {
        document.getElementById('preloader').style.display = 'none';
        document.getElementById('auth-screen').style.display = 'block';
        document.getElementById('attendance-date-input').value = new Date().toISOString().split('T')[0];
    });
});

function loadPreferences() {
    const savedScale = parseFloat(localStorage.getItem('lms_font_scale'));
    if (!Number.isNaN(savedScale) && savedScale >= 0.8 && savedScale <= 1.4) {
        fontScale = savedScale;
    }
    applyFontScale();

    darkMode = localStorage.getItem('lms_dark_mode') === 'true';
    applyDarkMode();
}

function changeFontSize(delta) {
    const next = Math.round((fontScale + delta * 0.1) * 10) / 10;
    fontScale = Math.min(1.4, Math.max(0.8, next));
    localStorage.setItem('lms_font_scale', String(fontScale));
    applyFontScale();
}

function applyFontScale() {
    document.documentElement.style.setProperty('--font-scale', String(fontScale));
    const indicator = document.getElementById('font-size-indicator');
    if (indicator) {
        indicator.innerText = `${Math.round(fontScale * 100)}%`;
    }
}

function toggleDarkMode() {
    darkMode = !darkMode;
    localStorage.setItem('lms_dark_mode', String(darkMode));
    applyDarkMode();
}

function applyDarkMode() {
    document.body.classList.toggle('dark-mode', darkMode);
    const btn = document.getElementById('btn-theme-mode');
    if (btn) {
        btn.innerText = darkMode ? '☀️ Claro' : '🌙 Oscuro';
    }
}

function runPreloader(callback) {
    const fill = document.getElementById('preload-fill');
    const text = document.getElementById('preload-text');
    const steps = [
        { p: '35%', t: 'Cargando datos locales...' },
        { p: '70%', t: 'Preparando módulos de clase...' },
        { p: '100%', t: 'Listo' }
    ];

    let i = 0;
    const interval = setInterval(() => {
        if (i < steps.length) {
            fill.style.width = steps[i].p;
            text.innerText = steps[i].t;
            i++;
        } else {
            clearInterval(interval);
            setTimeout(callback, 300);
        }
    }, 250);
}

function loadDatabase() {
    const stored = localStorage.getItem('lms_state_db');
    if (stored) {
        try {
            db = JSON.parse(stored);
        } catch (e) {
            console.error('Error al leer almacenamiento local:', e);
        }
    } else {
        saveDatabase();
    }
}

function saveDatabase() {
    localStorage.setItem('lms_state_db', JSON.stringify(db));
}

function switchAuthTab(tab) {
    hideLoginError();
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    if (tab === 'login') {
        document.querySelectorAll('.tab-btn')[0].classList.add('active');
        document.getElementById('form-login').style.display = 'block';
        document.getElementById('form-register').style.display = 'none';
    } else {
        document.querySelectorAll('.tab-btn')[1].classList.add('active');
        document.getElementById('form-login').style.display = 'none';
        document.getElementById('form-register').style.display = 'block';
    }
}

function selectLoginRole(role) {
    selectedLoginRole = role;
    hideLoginError();

    const isStudent = role === 'estudiante';
    document.getElementById('role-tab-estudiante').classList.toggle('active', isStudent);
    document.getElementById('role-tab-docente').classList.toggle('active', !isStudent);

    document.getElementById('login-role-hint').innerHTML = isStudent
        ? 'Ingresa con tu cuenta de <strong>Estudiante</strong>.'
        : 'Ingresa con tu cuenta de <strong>Docente</strong>.';
    document.getElementById('btn-login-submit').innerText = isStudent
        ? 'Ingresar como Estudiante'
        : 'Ingresar como Docente';
    document.getElementById('student-code-link').style.display = isStudent ? 'block' : 'none';
}

function showLoginError(msg) {
    const box = document.getElementById('login-error-box');
    box.innerText = msg;
    box.style.display = 'block';
    alert(msg);
}

function hideLoginError() {
    const box = document.getElementById('login-error-box');
    if (box) {
        box.style.display = 'none';
        box.innerText = '';
    }
}

function toggleRegCodeField() {
    const role = document.getElementById('reg-role').value;
    document.getElementById('group-reg-code').style.display = role === 'estudiante' ? 'block' : 'none';
}

function handleLogin(e) {
    e.preventDefault();
    hideLoginError();

    const uInput = document.getElementById('login-user').value.trim();
    const pInput = document.getElementById('login-pass').value;

    const userByUsername = db.users.find(u => u.user.toLowerCase() === uInput.toLowerCase());

    if (!userByUsername) {
        showLoginError('El usuario ingresado no existe.');
        return;
    }

    if (userByUsername.role !== selectedLoginRole) {
        showLoginError(`Este usuario corresponde al perfil de ${userByUsername.role}. Cambia a "Login ${userByUsername.role === 'docente' ? 'Docente' : 'Estudiante'}".`);
        return;
    }

    if (userByUsername.pass !== pInput) {
        showLoginError('La contraseña no corresponde al usuario ingresado.');
        return;
    }

    initUserSession(userByUsername);
}

function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('reg-name').value.trim();
    const userStr = document.getElementById('reg-user').value.trim();
    const pass = document.getElementById('reg-pass').value;
    const role = document.getElementById('reg-role').value;
    const code = document.getElementById('reg-code').value.trim();

    if (db.users.some(u => u.user.toLowerCase() === userStr.toLowerCase())) {
        alert('Ese nombre de usuario ya existe.');
        return;
    }

    let subjectToEnroll = null;
    if (role === 'estudiante' && code) {
        subjectToEnroll = db.subjects.find(s => s.code.toLowerCase() === code.toLowerCase());
        if (!subjectToEnroll) {
            alert('Código de clase no válido.');
            return;
        }
    }

    const newUser = {
        id: 'usr-' + Date.now(),
        user: userStr,
        pass: pass,
        name: name,
        role: role,
        color: '#2563eb',
        avatar: ''
    };

    db.users.push(newUser);
    if (subjectToEnroll) {
        db.enrollments.push({ studentId: newUser.id, subjectId: subjectToEnroll.id });
    }

    saveDatabase();
    initUserSession(newUser);
}

function openQrLoginModal() {
    const code = prompt('Ingresa el código de la asignatura:');
    if (!code) return;

    const subject = db.subjects.find(s => s.code.toLowerCase() === code.trim().toLowerCase());
    if (!subject) {
        alert('Código no encontrado.');
        return;
    }

    let student = db.users.find(u => u.role === 'estudiante');
    if (!student) {
        student = { id: 'usr-guest', user: 'invitado', pass: '1234', name: 'Estudiante Invitado', role: 'estudiante', color: '#059669', avatar: '' };
        db.users.push(student);
    }
    if (!db.enrollments.some(e => e.studentId === student.id && e.subjectId === subject.id)) {
        db.enrollments.push({ studentId: student.id, subjectId: subject.id });
    }
    saveDatabase();
    initUserSession(student);
}

function initUserSession(user) {
    currentUser = user;
    hideLoginError();
    document.getElementById('auth-screen').style.display = 'none';
    document.getElementById('app-layout').style.display = 'grid';

    document.getElementById('user-display-name').innerText = user.name;
    document.getElementById('user-display-role').innerText = user.role;
    document.getElementById('user-avatar').src = user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=random`;

    setThemeColor(user.color || '#2563eb');

    const isTeacher = user.role === 'docente';
    document.getElementById('teacher-actions').style.display = isTeacher ? 'block' : 'none';
    document.getElementById('nav-attendance').style.display = isTeacher ? 'flex' : 'none';

    showSection('dashboard');
}

function logout() {
    currentUser = null;
    activeSubjectId = null;
    activeActivityId = null;
    document.getElementById('login-pass').value = '';
    hideLoginError();
    document.getElementById('app-layout').style.display = 'none';
    document.getElementById('auth-screen').style.display = 'block';
}

function showSection(sec) {
    ['sec-dashboard', 'sec-subject-detail', 'sec-activity-detail', 'sec-analytics', 'sec-attendance']
        .forEach(s => document.getElementById(s).style.display = 'none');

    document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));

    if (sec === 'dashboard') {
        document.getElementById('sec-dashboard').style.display = 'block';
        document.querySelectorAll('.nav-item')[0].classList.add('active');
        renderSubjects();
    } else if (sec === 'subject-detail') {
        document.getElementById('sec-subject-detail').style.display = 'block';
        renderSubjectDetail();
    } else if (sec === 'activity-detail') {
        document.getElementById('sec-activity-detail').style.display = 'block';
        renderActivityDetail();
    } else if (sec === 'analytics') {
        document.getElementById('sec-analytics').style.display = 'block';
        document.getElementById('nav-analytics').classList.add('active');
        renderAnalytics();
    } else if (sec === 'attendance') {
        document.getElementById('sec-attendance').style.display = 'block';
        document.getElementById('nav-attendance').classList.add('active');
        setupAttendanceView();
    }
}

function renderSubjects() {
    const container = document.getElementById('subjects-container');
    container.innerHTML = '';

    const list = currentUser.role === 'docente'
        ? db.subjects.filter(s => s.teacherId === currentUser.id)
        : db.subjects.filter(s => db.enrollments.some(e => e.studentId === currentUser.id && e.subjectId === s.id));

    if (list.length === 0) {
        container.innerHTML = `<p class="muted-text">No hay asignaturas disponibles.</p>`;
        return;
    }

    list.forEach(subj => {
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
            <div class="card-title">${escapeHTML(subj.title)}</div>
            <p class="muted-text" style="font-size: 0.9rem; margin-bottom: 1rem;">${escapeHTML(subj.desc)}</p>
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <span class="card-code">Código: ${subj.code}</span>
                ${currentUser.role === 'docente' ? `<button class="btn btn-secondary btn-sm" onclick="event.stopPropagation(); openQrModal('${subj.code}', '${escapeHTML(subj.title)}')">QR</button>` : ''}
            </div>
        `;
        card.onclick = () => {
            activeSubjectId = subj.id;
            showSection('subject-detail');
        };
        container.appendChild(card);
    });
}

function openCreateSubjectModal() {
    document.getElementById('subj-title').value = '';
    document.getElementById('subj-desc').value = '';
    document.getElementById('modal-create-subject').classList.add('active');
}

function handleCreateSubject(e) {
    e.preventDefault();
    const title = document.getElementById('subj-title').value.trim();
    const desc = document.getElementById('subj-desc').value.trim();

    if (db.subjects.some(s => s.teacherId === currentUser.id && s.title.trim().toLowerCase() === title.toLowerCase())) {
        alert('Ya existe una asignatura con este título.');
        return;
    }

    if (!confirm(`¿Estás listo para crear la asignatura "${title}"?`)) return;

    db.subjects.push({
        id: 'subj-' + Date.now(),
        title,
        desc,
        code: 'CLASE-' + Math.floor(1000 + Math.random() * 9000),
        teacherId: currentUser.id
    });

    saveDatabase();
    closeModal('modal-create-subject');
    renderSubjects();
}

function deleteCurrentSubject() {
    if (!confirm('¿Eliminar esta asignatura y todos sus talleres?')) return;

    const actIds = db.activities.filter(a => a.subjectId === activeSubjectId).map(a => a.id);
    db.subjects = db.subjects.filter(s => s.id !== activeSubjectId);
    db.activities = db.activities.filter(a => a.subjectId !== activeSubjectId);
    db.submissions = db.submissions.filter(sub => !actIds.includes(sub.activityId));
    db.chats = db.chats.filter(c => !actIds.includes(c.activityId));
    db.enrollments = db.enrollments.filter(e => e.subjectId !== activeSubjectId);

    saveDatabase();
    activeSubjectId = null;
    showSection('dashboard');
}

function renderSubjectDetail() {
    const subj = db.subjects.find(s => s.id === activeSubjectId);
    if (!subj) return;

    document.getElementById('detail-subject-title').innerText = subj.title;
    document.getElementById('detail-subject-desc').innerText = subj.desc;
    document.getElementById('detail-subject-code').innerText = subj.code;
    document.getElementById('detail-teacher-ops').style.display = currentUser.role === 'docente' ? 'flex' : 'none';

    const container = document.getElementById('activities-container');
    container.innerHTML = '';

    const activities = db.activities.filter(a => a.subjectId === activeSubjectId);
    if (activities.length === 0) {
        container.innerHTML = `<p class="muted-text">Sin talleres registrados.</p>`;
        return;
    }

    activities.forEach(act => {
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
            <div class="card-title">${escapeHTML(act.title)}</div>
            <p class="muted-text" style="font-size: 0.85rem; margin-bottom: 0.5rem;">${escapeHTML(act.desc)}</p>
            ${act.fileName ? `<div style="font-size: 0.8rem; color: var(--primary);">Archivo: ${escapeHTML(act.fileName)}</div>` : ''}
        `;
        card.onclick = () => {
            activeActivityId = act.id;
            showSection('activity-detail');
        };
        container.appendChild(card);
    });
}

function openCreateActivityModal() {
    document.getElementById('act-title').value = '';
    document.getElementById('act-desc').value = '';
    document.getElementById('modal-create-activity').classList.add('active');
}

function handleCreateActivity(e) {
    e.preventDefault();
    const title = document.getElementById('act-title').value.trim();
    const desc = document.getElementById('act-desc').value.trim();
    const fileInput = document.getElementById('act-file');
    const fileName = fileInput.files.length > 0 ? fileInput.files[0].name : '';

    db.activities.push({
        id: 'act-' + Date.now(),
        subjectId: activeSubjectId,
        title,
        desc,
        fileName
    });

    saveDatabase();
    closeModal('modal-create-activity');
    renderSubjectDetail();
}

function deleteActivity(actId) {
    if (!confirm('¿Eliminar este taller?')) return;

    db.activities = db.activities.filter(a => a.id !== actId);
    db.submissions = db.submissions.filter(s => s.activityId !== actId);
    db.chats = db.chats.filter(c => c.activityId !== actId);

    saveDatabase();
    showSection('subject-detail');
}

function renderActivityDetail() {
    const act = db.activities.find(a => a.id === activeActivityId);
    if (!act) return;

    document.getElementById('act-detail-title').innerText = act.title;
    document.getElementById('act-detail-desc').innerText = act.desc;
    document.getElementById('act-resources').innerHTML = act.fileName ? `<strong>Recurso:</strong> ${escapeHTML(act.fileName)}` : '';
    document.getElementById('act-teacher-delete-btn').innerHTML = currentUser.role === 'docente'
        ? `<button class="btn btn-danger btn-sm" onclick="deleteActivity('${act.id}')">Eliminar Taller</button>`
        : '';

    const subZone = document.getElementById('student-submission-zone');
    if (currentUser.role === 'estudiante') {
        subZone.style.display = 'block';
        const mySub = db.submissions.find(s => s.activityId === act.id && s.studentId === currentUser.id);
        document.getElementById('submission-status').innerHTML = mySub
            ? `<div><strong>Entregado:</strong> ${escapeHTML(mySub.fileName)} — ${mySub.score !== null ? `Nota: <strong>${mySub.score}</strong> (${escapeHTML(mySub.feedback || '')})` : 'Pendiente de nota'}</div>`
            : `<span style="color: var(--warning);">Pendiente de entrega</span>`;
    } else {
        subZone.style.display = 'none';
    }

    renderSubmissionsList();
    renderChatMessages();
}

function submitWork() {
    const fileInput = document.getElementById('submission-file-input');
    const comment = document.getElementById('submission-comment').value.trim();
    const fileName = fileInput.files.length > 0 ? fileInput.files[0].name : 'entrega.txt';

    let sub = db.submissions.find(s => s.activityId === activeActivityId && s.studentId === currentUser.id);
    if (sub) {
        sub.fileName = fileName;
        sub.comment = comment;
    } else {
        db.submissions.push({
            id: 'sub-' + Date.now(),
            activityId: activeActivityId,
            studentId: currentUser.id,
            fileName,
            comment,
            score: null,
            feedback: ''
        });
    }

    saveDatabase();
    renderActivityDetail();
}

function renderSubmissionsList() {
    const container = document.getElementById('submissions-list');
    container.innerHTML = '';

    if (currentUser.role === 'docente') {
        document.getElementById('panel-submissions-title').innerText = 'Entregas de Estudiantes';
        const submissions = db.submissions.filter(s => s.activityId === activeActivityId);

        if (submissions.length === 0) {
            container.innerHTML = `<p class="muted-text" style="font-size: 0.9rem;">Sin entregas aún.</p>`;
            return;
        }

        submissions.forEach(sub => {
            const student = db.users.find(u => u.id === sub.studentId);
            const item = document.createElement('div');
            item.style.cssText = 'padding: 0.7rem; border: 1px solid var(--border); border-radius: 8px; margin-bottom: 0.5rem;';
            item.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <strong>${escapeHTML(student ? student.name : 'Estudiante')}</strong>
                    <button class="btn btn-sm" onclick="openGradeModal('${sub.id}')">${sub.score !== null ? 'Nota: ' + sub.score : 'Calificar'}</button>
                </div>
                <div class="muted-text" style="font-size: 0.85rem;">Archivo: ${escapeHTML(sub.fileName)}</div>
            `;
            container.appendChild(item);
        });
    } else {
        document.getElementById('panel-submissions-title').innerText = 'Indicaciones';
        container.innerHTML = `<p class="muted-text" style="font-size: 0.9rem;">Revisa los comentarios y usa el chat para consultar dudas.</p>`;
    }
}

function openGradeModal(subId) {
    const sub = db.submissions.find(s => s.id === subId);
    if (!sub) return;
    document.getElementById('grade-submission-id').value = sub.id;
    document.getElementById('grade-score').value = sub.score !== null ? sub.score : '';
    document.getElementById('grade-feedback').value = sub.feedback || '';
    document.getElementById('modal-grade').classList.add('active');
}

function handleSaveGrade(e) {
    e.preventDefault();
    const subId = document.getElementById('grade-submission-id').value;
    const score = parseFloat(document.getElementById('grade-score').value);
    const feedback = document.getElementById('grade-feedback').value.trim();

    const sub = db.submissions.find(s => s.id === subId);
    if (sub) {
        sub.score = score;
        sub.feedback = feedback;
        saveDatabase();
        closeModal('modal-grade');
        renderActivityDetail();
    }
}

function renderChatMessages() {
    const box = document.getElementById('chat-messages');
    box.innerHTML = '';

    db.chats.filter(c => c.activityId === activeActivityId).forEach(m => {
        const div = document.createElement('div');
        div.className = `chat-msg ${m.senderId === currentUser.id ? 'sent' : 'received'}`;
        div.innerHTML = `<header>${escapeHTML(m.senderName)}</header><div>${escapeHTML(m.text)}</div>`;
        box.appendChild(div);
    });

    box.scrollTop = box.scrollHeight;
}

function sendChatMessage() {
    const input = document.getElementById('chat-input');
    const text = input.value.trim();
    if (!text) return;

    db.chats.push({
        id: 'msg-' + Date.now(),
        activityId: activeActivityId,
        senderId: currentUser.id,
        senderName: currentUser.name,
        text
    });

    saveDatabase();
    input.value = '';
    renderChatMessages();
}

function handleChatKeyPress(e) {
    if (e.key === 'Enter') sendChatMessage();
}

function renderAnalytics() {
    const list = currentUser.role === 'docente'
        ? db.submissions.filter(s => {
            const act = db.activities.find(a => a.id === s.activityId);
            const subj = act ? db.subjects.find(sb => sb.id === act.subjectId) : null;
            return subj && subj.teacherId === currentUser.id;
        })
        : db.submissions.filter(s => s.studentId === currentUser.id);

    const scored = list.filter(s => s.score !== null);
    const avg = scored.length > 0 ? (scored.reduce((a, b) => a + b.score, 0) / scored.length).toFixed(1) : '0.0';

    document.getElementById('stat-avg-score').innerText = avg;
    document.getElementById('stat-completion-rate').innerText = list.length > 0 ? `${Math.round((scored.length / list.length) * 100)}%` : '0%';

    const tbody = document.querySelector('#grades-table tbody');
    tbody.innerHTML = '';

    list.forEach(sub => {
        const act = db.activities.find(a => a.id === sub.activityId);
        const subj = act ? db.subjects.find(s => s.id === act.subjectId) : null;
        const student = db.users.find(u => u.id === sub.studentId);

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${escapeHTML(student ? student.name : 'Estudiante')}</td>
            <td>${escapeHTML(subj ? subj.title : '---')}</td>
            <td>${escapeHTML(act ? act.title : '---')}</td>
            <td><strong>${sub.score !== null ? sub.score : 'Pendiente'}</strong></td>
            <td>${escapeHTML(sub.feedback || '-')}</td>
        `;
        tbody.appendChild(tr);
    });
}

function setupAttendanceView() {
    const select = document.getElementById('attendance-subject-select');
    select.innerHTML = '';
    db.subjects.filter(s => s.teacherId === currentUser.id).forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.id;
        opt.innerText = s.title;
        select.appendChild(opt);
    });
    renderAttendanceTable();
}

function renderAttendanceTable() {
    const subjectId = document.getElementById('attendance-subject-select').value;
    const date = document.getElementById('attendance-date-input').value;
    const tbody = document.querySelector('#attendance-table tbody');
    tbody.innerHTML = '';

    if (!subjectId || !date) return;

    const studentIds = db.enrollments.filter(e => e.subjectId === subjectId).map(e => e.studentId);
    const students = db.users.filter(u => studentIds.includes(u.id));
    const existing = db.attendance.find(a => a.subjectId === subjectId && a.date === date);

    students.forEach(st => {
        const status = existing && existing.records[st.id] ? existing.records[st.id] : 'Presente';
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${escapeHTML(st.name)}</td>
            <td>
                <select data-student-id="${st.id}" class="attendance-status-select">
                    <option value="Presente" ${status === 'Presente' ? 'selected' : ''}>Presente</option>
                    <option value="Ausente" ${status === 'Ausente' ? 'selected' : ''}>Ausente</option>
                    <option value="Excusa" ${status === 'Excusa' ? 'selected' : ''}>Excusa</option>
                </select>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function saveAttendance() {
    const subjectId = document.getElementById('attendance-subject-select').value;
    const date = document.getElementById('attendance-date-input').value;
    if (!subjectId || !date) return;

    const records = {};
    document.querySelectorAll('.attendance-status-select').forEach(sel => {
        records[sel.getAttribute('data-student-id')] = sel.value;
    });

    const existing = db.attendance.find(a => a.subjectId === subjectId && a.date === date);
    if (existing) {
        existing.records = records;
    } else {
        db.attendance.push({ subjectId, date, records });
    }

    saveDatabase();
    alert('Asistencia guardada.');
}

function exportAttendanceCSV() {
    const subjectId = document.getElementById('attendance-subject-select').value;
    const records = db.attendance.filter(a => a.subjectId === subjectId);
    if (records.length === 0) return alert('Sin registros de asistencia.');

    const studentIds = db.enrollments.filter(e => e.subjectId === subjectId).map(e => e.studentId);
    const students = db.users.filter(u => studentIds.includes(u.id));
    const dates = records.map(r => r.date);

    let csv = '\uFEFFEstudiante,' + dates.join(',') + '\n';
    students.forEach(st => {
        const row = dates.map(d => {
            const rec = records.find(r => r.date === d);
            return rec && rec.records[st.id] ? rec.records[st.id] : '-';
        });
        csv += `"${st.name}",${row.join(',')}\n`;
    });

    downloadFile(csv, `Asistencia_${subjectId}.csv`, 'text/csv;charset=utf-8;');
}

function exportAttendanceTXT() {
    const subjectId = document.getElementById('attendance-subject-select').value;
    const records = db.attendance.filter(a => a.subjectId === subjectId);
    if (records.length === 0) return alert('Sin registros de asistencia.');

    let txt = `REPORTE DE ASISTENCIA - ${subjectId}\n\n`;
    records.forEach(r => {
        txt += `Fecha: ${r.date}\n`;
        Object.keys(r.records).forEach(stId => {
            const st = db.users.find(u => u.id === stId);
            txt += ` - ${st ? st.name : stId}: ${r.records[stId]}\n`;
        });
        txt += '\n';
    });

    downloadFile(txt, `Asistencia_${subjectId}.txt`, 'text/plain;charset=utf-8;');
}

function exportGradesCSV() {
    let csv = '\uFEFFEstudiante,Asignatura,Actividad,Nota,Retroalimentación\n';
    db.submissions.forEach(sub => {
        const act = db.activities.find(a => a.id === sub.activityId);
        const subj = act ? db.subjects.find(s => s.id === act.subjectId) : null;
        const st = db.users.find(u => u.id === sub.studentId);
        csv += `"${st ? st.name : ''}","${subj ? subj.title : ''}","${act ? act.title : ''}","${sub.score ?? ''}","${sub.feedback || ''}"\n`;
    });
    downloadFile(csv, 'Calificaciones_LMS.csv', 'text/csv;charset=utf-8;');
}

function exportGradesTXT() {
    let txt = 'REPORTE DE CALIFICACIONES\n\n';
    db.submissions.forEach(sub => {
        const act = db.activities.find(a => a.id === sub.activityId);
        const st = db.users.find(u => u.id === sub.studentId);
        txt += `Estudiante: ${st ? st.name : '---'}\nActividad: ${act ? act.title : '---'}\nNota: ${sub.score ?? 'Pendiente'}\nComentarios: ${sub.feedback || '-'}\n---\n`;
    });
    downloadFile(txt, 'Calificaciones_LMS.txt', 'text/plain;charset=utf-8;');
}

function openQrModal(code, title) {
    document.getElementById('qr-modal-title').innerText = title;
    document.getElementById('qr-modal-code').innerText = code;
    new QRious({ element: document.getElementById('qr-canvas'), value: code, size: 190 });
    document.getElementById('modal-qr').classList.add('active');
}

function openProfileModal() {
    document.getElementById('prof-name').value = currentUser.name;
    document.getElementById('prof-color-picker').value = currentUser.color || '#2563eb';
    document.getElementById('modal-profile').classList.add('active');
}

function handleSaveProfile(e) {
    e.preventDefault();
    currentUser.name = document.getElementById('prof-name').value.trim();
    currentUser.color = document.getElementById('prof-color-picker').value;

    const file = document.getElementById('prof-avatar-file').files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = evt => {
            currentUser.avatar = evt.target.result;
            finalizeProfileSave();
        };
        reader.readAsDataURL(file);
    } else {
        finalizeProfileSave();
    }
}

function finalizeProfileSave() {
    const idx = db.users.findIndex(u => u.id === currentUser.id);
    if (idx !== -1) db.users[idx] = currentUser;
    saveDatabase();
    setThemeColor(currentUser.color);
    document.getElementById('user-display-name').innerText = currentUser.name;
    if (currentUser.avatar) document.getElementById('user-avatar').src = currentUser.avatar;
    closeModal('modal-profile');
}

function setThemeColor(hexColor) {
    document.documentElement.style.setProperty('--primary', hexColor);
}

function closeModal(id) {
    document.getElementById(id).classList.remove('active');
}

function downloadFile(content, fileName, contentType) {
    const a = document.createElement('a');
    const blob = new Blob([content], { type: contentType });
    a.href = URL.createObjectURL(blob);
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(a.href);
}

function escapeHTML(str) {
    return String(str).replace(/[&<>"']/g, m => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
}
