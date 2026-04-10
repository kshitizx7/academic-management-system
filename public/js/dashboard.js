/**
 * Dashboard — Central router that initializes the correct role module.
 */

// Auth guard: redirect to login if not authenticated
(function authGuard() {
  const token = localStorage.getItem('ams_token');
  const user = localStorage.getItem('ams_user');
  if (!token || !user) {
    window.location.href = '/index.html';
  }
})();

const currentUser = getUser();

// Navigation configs per role
const NAV_CONFIG = {
  admin: [
    { id: 'overview', icon: '<i class="ri-dashboard-line"></i>', label: 'Overview' },
    { id: 'students', icon: '<i class="ri-group-line"></i>', label: 'Manage Students' },
    { id: 'teachers', icon: '<i class="ri-user-star-line"></i>', label: 'Manage Teachers' },
    { id: 'courses', icon: '<i class="ri-book-open-line"></i>', label: 'Manage Courses' }
  ],
  teacher: [
    { id: 'overview', icon: '<i class="ri-dashboard-line"></i>', label: 'Overview' },
    { id: 'my-courses', icon: '<i class="ri-book-open-line"></i>', label: 'My Courses' },
    { id: 'attendance', icon: '<i class="ri-calendar-check-line"></i>', label: 'Attendance' },
    { id: 'marks', icon: '<i class="ri-file-list-3-line"></i>', label: 'Upload Marks' }
  ],
  student: [
    { id: 'overview', icon: '<i class="ri-dashboard-line"></i>', label: 'Overview' },
    { id: 'my-courses', icon: '<i class="ri-book-open-line"></i>', label: 'My Courses' },
    { id: 'my-attendance', icon: '<i class="ri-calendar-check-line"></i>', label: 'My Attendance' },
    { id: 'my-grades', icon: '<i class="ri-bar-chart-box-line"></i>', label: 'My Grades' }
  ]
};

let currentSection = 'overview';

/**
 * Initialize dashboard
 */
function initDashboard() {
  if (!currentUser) return;

  // Set user info in sidebar
  document.getElementById('userName').textContent = currentUser.name;
  document.getElementById('userRole').textContent = currentUser.role;
  document.getElementById('userAvatar').textContent = getInitials(currentUser.name);

  // Build navigation
  buildNav();

  // Load default section
  navigateTo('overview');
}

/**
 * Build sidebar navigation based on user role
 */
function buildNav() {
  const nav = document.getElementById('sidebarNav');
  const items = NAV_CONFIG[currentUser.role] || [];

  let sectionTitle = '';
  if (currentUser.role === 'admin') sectionTitle = 'Administration';
  else if (currentUser.role === 'teacher') sectionTitle = 'Teaching';
  else sectionTitle = 'Academics';

  nav.innerHTML = `
    <div class="nav-section-title">Main</div>
    ${items.map(item => `
      <div class="nav-item" data-section="${item.id}" onclick="navigateTo('${item.id}')">
        <span class="nav-icon">${item.icon}</span>
        <span>${item.label}</span>
      </div>
    `).join('')}
  `;
}

/**
 * Navigate to a section
 */
function navigateTo(sectionId) {
  currentSection = sectionId;

  // Update active state in nav
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.toggle('active', item.dataset.section === sectionId);
  });

  // Update page title
  const navItem = NAV_CONFIG[currentUser.role]?.find(n => n.id === sectionId);
  const titleEl = document.getElementById('pageTitle');
  titleEl.innerHTML = `${navItem ? navItem.icon : '<i class="ri-dashboard-line"></i>'} ${navItem ? navItem.label : 'Dashboard'}`;

  // Close sidebar on mobile
  closeSidebar();

  // Load content based on role and section
  loadSection(sectionId);
}

/**
 * Load section content
 */
function loadSection(sectionId) {
  const content = document.getElementById('contentBody');
  content.innerHTML = '<div class="spinner"></div>';

  switch (currentUser.role) {
    case 'admin':
      loadAdminSection(sectionId, content);
      break;
    case 'teacher':
      loadTeacherSection(sectionId, content);
      break;
    case 'student':
      loadStudentSection(sectionId, content);
      break;
  }
}

/**
 * Sidebar toggle for mobile
 */
function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebarBackdrop');
  sidebar.classList.toggle('open');
  backdrop.classList.toggle('visible');
}

function closeSidebar() {
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebarBackdrop');
  sidebar.classList.remove('open');
  backdrop.classList.remove('visible');
}

document.getElementById('sidebarBackdrop')?.addEventListener('click', closeSidebar);

/**
 * Logout
 */
function handleLogout() {
  clearAuth();
  window.location.href = '/index.html';
}

// Initialize
initDashboard();
