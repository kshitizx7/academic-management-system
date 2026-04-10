/**
 * API Helper Module
 * Provides fetch wrappers that auto-attach JWT tokens and handle errors.
 */

const API_BASE = '/api';

function getToken() {
  return localStorage.getItem('ams_token');
}

function getUser() {
  const data = localStorage.getItem('ams_user');
  return data ? JSON.parse(data) : null;
}

function setAuth(token, user) {
  localStorage.setItem('ams_token', token);
  localStorage.setItem('ams_user', JSON.stringify(user));
}

function clearAuth() {
  localStorage.removeItem('ams_token');
  localStorage.removeItem('ams_user');
}

async function apiRequest(method, endpoint, body = null) {
  const headers = {
    'Content-Type': 'application/json'
  };

  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const options = { method, headers };
  if (body) {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE}${endpoint}`, options);

  if (response.status === 401) {
    clearAuth();
    window.location.href = '/index.html';
    throw new Error('Session expired. Please login again.');
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }

  return data;
}

function apiGet(endpoint) {
  return apiRequest('GET', endpoint);
}

function apiPost(endpoint, body) {
  return apiRequest('POST', endpoint, body);
}

function apiPut(endpoint, body) {
  return apiRequest('PUT', endpoint, body);
}

function apiDelete(endpoint) {
  return apiRequest('DELETE', endpoint);
}

/* ── Toast notifications ── */
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;

  const icons = { success: '<i class="ri-check-line"></i>', error: '<i class="ri-close-circle-line"></i>', info: '<i class="ri-information-line"></i>' };
  toast.innerHTML = `<span>${icons[type] || '<i class="ri-information-line"></i>'}</span><span>${message}</span>`;

  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('toast-exit');
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

/* ── Modal helpers ── */
function openModal(title, bodyHTML, footerHTML = '') {
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalBody').innerHTML = bodyHTML;
  document.getElementById('modalFooter').innerHTML = footerHTML;
  document.getElementById('modalOverlay').classList.add('visible');
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('visible');
}

// Close modal on overlay click
document.addEventListener('click', (e) => {
  if (e.target.id === 'modalOverlay') {
    closeModal();
  }
});

// Close modal on Escape key
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeModal();
  }
});

/* ── Utility ── */
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function getInitials(name) {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}
