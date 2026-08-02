const API = '/api';

function showTab(tab) {
  document.getElementById('tabLogin').classList.toggle('active', tab === 'login');
  document.getElementById('tabRegister').classList.toggle('active', tab === 'register');
  document.getElementById('loginForm').style.display = tab === 'login' ? 'block' : 'none';
  document.getElementById('registerForm').style.display = tab === 'register' ? 'block' : 'none';
  document.getElementById('msg').className = 'msg';
}

function showMsg(text, type) {
  const el = document.getElementById('msg');
  el.textContent = text;
  el.className = 'msg ' + type;
}

// If already logged in, skip straight to dashboard
if (localStorage.getItem('imp_token')) {
  window.location.href = '/dashboard.html';
}

document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;
  try {
    const res = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.message || 'Login failed');
    localStorage.setItem('imp_token', json.data.token);
    localStorage.setItem('imp_user', JSON.stringify(json.data.user));
    window.location.href = '/dashboard.html';
  } catch (err) {
    showMsg(err.message, 'error');
  }
});

document.getElementById('registerForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = document.getElementById('regName').value;
  const email = document.getElementById('regEmail').value;
  const password = document.getElementById('regPassword').value;
  try {
    const res = await fetch(`${API}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });
    const json = await res.json();
    if (!res.ok || !json.success) throw new Error(json.message || 'Registration failed');
    localStorage.setItem('imp_token', json.data.token);
    localStorage.setItem('imp_user', JSON.stringify(json.data.user));
    window.location.href = '/dashboard.html';
  } catch (err) {
    showMsg(err.message, 'error');
  }
});
