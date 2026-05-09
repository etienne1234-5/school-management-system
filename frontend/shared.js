/* ── shared.js ── included on every page ── */
const API = 'http://localhost:5000/api';

function getToken() { return localStorage.getItem('token'); }
function getUser()  { return JSON.parse(localStorage.getItem('user') || 'null'); }

function guardAuth() {
  if (!getToken()) { window.location.href = 'index.html'; return false; }
  return true;
}

function logout() {
  localStorage.clear();
  window.location.href = 'index.html';
}

/* Central fetch wrapper — handles auth header + error parsing */
async function api(endpoint, options = {}) {
  const res = await fetch(`${API}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${getToken()}`,
      ...(options.headers || {})
    }
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || `Error ${res.status}`);
  return data;
}

/* Toast notifications */
function toast(msg, type = 'success') {
  const t = document.createElement('div');
  t.className = `toast toast-${type}`;
  t.textContent = msg;
  document.getElementById('toastContainer')?.appendChild(t);
  setTimeout(() => t.classList.add('show'), 10);
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 3500);
}

/* Render shared nav */
function renderNav(active) {
  const user = getUser();
  const links = [
    { href: 'dashboard.html', label: '📊 Dashboard', key: 'dashboard' },
    { href: 'students.html',  label: '👨‍🎓 Students',  key: 'students'  },
    { href: 'teachers.html',  label: '👨‍🏫 Teachers',  key: 'teachers'  },
    { href: 'classes.html',   label: '🏫 Classes',    key: 'classes'   },
    { href: 'subjects.html',  label: '📚 Subjects',   key: 'subjects'  },
    { href: 'attendance.html',label: '✅ Attendance', key: 'attendance'},
  ];
  return `
    <aside class="sidebar">
      <div class="sidebar-logo">🏫 SchoolMS</div>
      <nav>
        ${links.map(l => `<a href="${l.href}" class="nav-link ${active === l.key ? 'active' : ''}">${l.label}</a>`).join('')}
      </nav>
      <div class="sidebar-footer">
        <div class="user-badge">${user?.name?.[0]?.toUpperCase() || 'U'}</div>
        <div>
          <div class="user-name">${user?.name || 'User'}</div>
          <div class="user-role">${user?.role || ''}</div>
        </div>
        <button class="logout-btn" onclick="logout()">⏻</button>
      </div>
    </aside>`;
}

/* Shared CSS variables injected once */
const SHARED_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=Sora:wght@600;700&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --bg: #0f1117; --surface: #1a1d27; --surface2: #20232f;
    --border: #2a2d3a; --accent: #4f8ef7; --accent2: #7c5cfc;
    --text: #e8eaf0; --muted: #7a7f96;
    --danger: #f04f59; --success: #34c77b; --warn: #f5a623;
  }
  body { font-family: 'DM Sans', sans-serif; background: var(--bg); color: var(--text); min-height: 100vh; display: flex; }

  /* Sidebar */
  .sidebar {
    width: 220px; min-height: 100vh; background: var(--surface);
    border-right: 1px solid var(--border);
    display: flex; flex-direction: column; padding: 24px 0; flex-shrink: 0;
    position: sticky; top: 0; height: 100vh;
  }
  .sidebar-logo { font-family: 'Sora', sans-serif; font-size: 18px; font-weight: 700; color: var(--accent); padding: 0 20px 24px; }
  .nav-link {
    display: block; padding: 11px 20px; color: var(--muted); text-decoration: none;
    font-size: 14px; font-weight: 500; border-left: 3px solid transparent;
    transition: all .15s;
  }
  .nav-link:hover { color: var(--text); background: rgba(255,255,255,.04); }
  .nav-link.active { color: var(--accent); border-left-color: var(--accent); background: rgba(79,142,247,.08); }
  .sidebar-footer {
    margin-top: auto; padding: 16px 20px;
    border-top: 1px solid var(--border);
    display: flex; align-items: center; gap: 10px;
  }
  .user-badge {
    width: 32px; height: 32px; border-radius: 50%;
    background: var(--accent2); color: #fff;
    display: flex; align-items: center; justify-content: center;
    font-weight: 700; font-size: 13px; flex-shrink: 0;
  }
  .user-name { font-size: 13px; font-weight: 600; }
  .user-role { font-size: 11px; color: var(--muted); text-transform: capitalize; }
  .logout-btn {
    margin-left: auto; background: none; border: none;
    color: var(--muted); cursor: pointer; font-size: 16px;
    transition: color .15s;
  }
  .logout-btn:hover { color: var(--danger); }

  /* Main area */
  .main { flex: 1; padding: 36px 40px; overflow-y: auto; }
  .page-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 28px; }
  .page-title { font-family: 'Sora', sans-serif; font-size: 24px; font-weight: 700; }

  /* Buttons */
  .btn {
    padding: 10px 18px; border: none; border-radius: 8px;
    font-family: 'DM Sans', sans-serif; font-size: 14px; font-weight: 600;
    cursor: pointer; transition: opacity .15s;
  }
  .btn:hover { opacity: .85; }
  .btn-primary { background: var(--accent); color: #fff; }
  .btn-danger  { background: var(--danger); color: #fff; }
  .btn-sm { padding: 6px 12px; font-size: 12px; border-radius: 6px; }
  .btn-ghost { background: var(--surface2); color: var(--text); border: 1px solid var(--border); }

  /* Table */
  .table-wrap { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; overflow: hidden; }
  table { width: 100%; border-collapse: collapse; }
  thead { background: var(--surface2); }
  th { padding: 13px 16px; text-align: left; font-size: 12px; font-weight: 600; color: var(--muted); text-transform: uppercase; letter-spacing: .5px; }
  td { padding: 13px 16px; font-size: 14px; border-top: 1px solid var(--border); }
  tr:hover td { background: rgba(255,255,255,.02); }
  .badge {
    display: inline-block; padding: 3px 10px; border-radius: 99px;
    font-size: 11px; font-weight: 600;
  }
  .badge-active  { background: rgba(52,199,123,.15); color: var(--success); }
  .badge-inactive{ background: rgba(240,79,89,.15);  color: var(--danger);  }
  .badge-present { background: rgba(52,199,123,.15); color: var(--success); }
  .badge-absent  { background: rgba(240,79,89,.15);  color: var(--danger);  }
  .badge-late    { background: rgba(245,166,35,.15); color: var(--warn);    }
  .empty-row td  { text-align: center; color: var(--muted); padding: 40px; }

  /* Modal */
  .modal-overlay {
    position: fixed; inset: 0; background: rgba(0,0,0,.6);
    display: none; align-items: center; justify-content: center; z-index: 100;
  }
  .modal-overlay.open { display: flex; }
  .modal {
    background: var(--surface); border: 1px solid var(--border);
    border-radius: 14px; padding: 32px; width: 460px; max-width: 95vw;
    position: relative; max-height: 90vh; overflow-y: auto;
  }
  .modal-title { font-family: 'Sora', sans-serif; font-size: 18px; font-weight: 700; margin-bottom: 20px; }
  .modal-close {
    position: absolute; top: 16px; right: 16px;
    background: none; border: none; color: var(--muted); font-size: 20px; cursor: pointer;
  }
  label { display: block; font-size: 12px; font-weight: 600; color: var(--muted); margin: 14px 0 5px; text-transform: uppercase; letter-spacing: .4px; }
  input, select, textarea {
    width: 100%; padding: 10px 13px;
    background: var(--bg); border: 1px solid var(--border); border-radius: 7px;
    color: var(--text); font-family: 'DM Sans', sans-serif; font-size: 14px; outline: none;
    transition: border-color .2s;
  }
  input:focus, select:focus, textarea:focus { border-color: var(--accent); }
  select option { background: var(--bg); }
  .modal-actions { display: flex; gap: 10px; justify-content: flex-end; margin-top: 22px; }
  .form-error {
    background: rgba(240,79,89,.12); border: 1px solid rgba(240,79,89,.3);
    color: var(--danger); border-radius: 7px; padding: 9px 13px; font-size: 13px;
    margin-top: 14px; display: none;
  }

  /* Stat cards */
  .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px; margin-bottom: 32px; }
  .stat-card {
    background: var(--surface); border: 1px solid var(--border);
    border-radius: 12px; padding: 22px;
  }
  .stat-label { font-size: 12px; color: var(--muted); font-weight: 600; text-transform: uppercase; letter-spacing: .5px; }
  .stat-value { font-family: 'Sora', sans-serif; font-size: 36px; font-weight: 700; margin-top: 6px; }
  .stat-value.blue  { color: var(--accent); }
  .stat-value.purple{ color: var(--accent2); }
  .stat-value.green { color: var(--success); }
  .stat-value.red   { color: var(--danger); }

  /* Search bar */
  .search-bar { display: flex; gap: 10px; margin-bottom: 20px; align-items: center; }
  .search-bar input { flex: 1; }

  /* Toast */
  #toastContainer { position: fixed; bottom: 24px; right: 24px; z-index: 999; display: flex; flex-direction: column; gap: 8px; }
  .toast {
    padding: 12px 18px; border-radius: 8px; font-size: 14px; font-weight: 500;
    opacity: 0; transform: translateY(8px); transition: all .25s;
    max-width: 320px;
  }
  .toast.show { opacity: 1; transform: translateY(0); }
  .toast-success { background: rgba(52,199,123,.15); border: 1px solid rgba(52,199,123,.3); color: var(--success); }
  .toast-error   { background: rgba(240,79,89,.15);  border: 1px solid rgba(240,79,89,.3);  color: var(--danger); }
  .loading { color: var(--muted); font-size: 14px; padding: 40px; text-align: center; }
`;
