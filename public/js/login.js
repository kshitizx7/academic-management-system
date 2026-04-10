/**
 * Login Page Logic
 */

// If already logged in, redirect to dashboard
(function checkExisting() {
  const token = localStorage.getItem('ams_token');
  const user = localStorage.getItem('ams_user');
  if (token && user) {
    window.location.href = '/dashboard.html';
  }
})();

// Fill demo credentials when clicked
function fillCredentials(username, password) {
  document.getElementById('username').value = username;
  document.getElementById('password').value = password;
  // Clear any error
  const errorEl = document.getElementById('loginError');
  errorEl.classList.remove('visible');
}

// Handle login form submission
document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();

  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;
  const errorEl = document.getElementById('loginError');
  const loginBtn = document.getElementById('loginBtn');

  if (!username || !password) {
    errorEl.textContent = 'Please enter both username and password.';
    errorEl.classList.add('visible');
    return;
  }

  // Disable button & show loading
  loginBtn.disabled = true;
  loginBtn.textContent = 'Signing in...';
  errorEl.classList.remove('visible');

  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Login failed.');
    }

    // Store auth & redirect
    localStorage.setItem('ams_token', data.token);
    localStorage.setItem('ams_user', JSON.stringify(data.user));

    window.location.href = '/dashboard.html';
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.classList.add('visible');
    loginBtn.disabled = false;
    loginBtn.textContent = 'Sign In';
  }
});
