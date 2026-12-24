// Already logged in? go straight to chat
const API_BASE_URL = "http://localhost:3000"; 
if (localStorage.getItem('token')) location.href = `http://127.0.0.1:5500/frontEnd/src/chat.html`;

const form = document.getElementById('loginForm');
const errorEl = document.getElementById('error');
const btn = document.getElementById('loginBtn');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorEl.textContent = '';
  btn.disabled = true;

  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: form.email.value.trim(),
        password: form.password.value,
        fcmToken:"fH1zDDEPNWexOsEqXKEiT_:APA91bGBJe7ofSIei2b73GDS6P_gv2w9a9yBvVLgzcfbDnw9WfzDZrvQ4r6_PCHj2hEhFhnFMBTD-iuUhSeKUOgEh2oGoIr_IKQUW7hVzI5Ulj4YlOgevs0"
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Login failed');

    localStorage.setItem('token', data.accessToken);
    localStorage.setItem('user', JSON.stringify(data.user));
window.location.href = "./chat.html";   
  } catch (err) {
    errorEl.textContent = err.message;
  } finally {
    btn.disabled = false;
  }
});