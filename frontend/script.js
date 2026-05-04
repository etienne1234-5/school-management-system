// School Management API Utils
const API_BASE = 'http://localhost:5000/api';
let token = localStorage.getItem('token');
let user = JSON.parse(localStorage.getItem('user') || 'null');

// Show alerts
function showAlert(message, type = 'danger') {
    const alert = `<div class="alert alert-${type} alert-dismissible fade show" role="alert">
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    </div>`;
    document.querySelector('.container').insertAdjacentHTML('afterbegin', alert);
    setTimeout(() => document.querySelector('.alert')?.remove(), 5000);
}

// API helper with auth
async function apiRequest(endpoint, options = {}) {
    const config = {
        headers: {
            'Content-Type': 'application/json',
            ...(token && { 'Authorization': `Bearer ${token}` })
        },
        ...options
    };

    try {
        const res = await fetch(`${API_BASE}${endpoint}`, config);
        const data = await res.json();

        if (!res.ok) throw new Error(data.message || 'Error occurred');
        return data;
    } catch (err) {
        showAlert(err.message || 'Network error');
        throw err;
    }
}

// Login handler
document.getElementById('loginFormEl')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    try {
        const { user: u, token: t } = await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
        token = t;
        user = u;
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));
        document.getElementById('userName').textContent = user.name;
        document.getElementById('loginForm').style.display = 'none';
        document.getElementById('dashboardLink').style.display = 'block';
    } catch {}
});

// Register handler
document.getElementById('registerFormEl')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('regName').value;
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPassword').value;
    const role = document.getElementById('regRole').value;

    try {
        const { user: u, token: t } = await apiRequest('/auth/register', {
            method: 'POST',
            body: JSON.stringify({ name, email, password, role })
        });
        token = t;
        user = u;
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));
        document.getElementById('userName').textContent = user.name;
        document.getElementById('registerForm').style.display = 'none';
        document.getElementById('dashboardLink').style.display = 'block';
    } catch {}
});

// Toggle forms
document.getElementById('showRegister')?.addEventListener('click', () => {
    document.getElementById('loginForm').style.display = 'none';
    document.getElementById('registerForm').style.display = 'block';
});

document.getElementById('showLogin')?.addEventListener('click', () => {
    document.getElementById('registerForm').style.display = 'none';
    document.getElementById('loginForm').style.display = 'block';
});

// Check if already logged in
if (token && user) {
    document.getElementById('loginForm') && (document.getElementById('loginForm').style.display = 'none');
    document.getElementById('registerForm') && (document.getElementById('registerForm').style.display = 'none');
    document.getElementById('dashboardLink') && (document.getElementById('dashboardLink').style.display = 'block');
    document.getElementById('userName') && (document.getElementById('userName').textContent = user.name);
}

// Logout
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    token = null;
    user = null;
    window.location.href = 'index.html';
}
