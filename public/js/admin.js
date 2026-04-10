/**
 * Admin Module — Dashboard sections for managing students, teachers, and courses.
 */

// Cache
let adminStudents = [];
let adminTeachers = [];
let adminCourses = [];

/**
 * Load admin section
 */
async function loadAdminSection(sectionId, container) {
  switch (sectionId) {
    case 'overview':
      await loadAdminOverview(container);
      break;
    case 'students':
      await loadAdminStudents(container);
      break;
    case 'teachers':
      await loadAdminTeachers(container);
      break;
    case 'courses':
      await loadAdminCourses(container);
      break;
  }
}

/* ═══════════════════════════════
   OVERVIEW
   ═══════════════════════════════ */
async function loadAdminOverview(container) {
  try {
    const [students, teachers, courses] = await Promise.all([
      apiGet('/students'),
      apiGet('/teachers'),
      apiGet('/courses')
    ]);

    adminStudents = students;
    adminTeachers = teachers;
    adminCourses = courses;

    container.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon"><i class="ri-group-line"></i></div>
          <div class="stat-value">${students.length}</div>
          <div class="stat-label">Total Students</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon"><i class="ri-user-star-line"></i></div>
          <div class="stat-value">${teachers.length}</div>
          <div class="stat-label">Total Teachers</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon"><i class="ri-book-open-line"></i></div>
          <div class="stat-value">${courses.length}</div>
          <div class="stat-label">Total Courses</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon"><i class="ri-graduation-cap-line"></i></div>
          <div class="stat-value">${courses.reduce((sum, c) => sum + (c.studentIds?.length || 0), 0)}</div>
          <div class="stat-label">Total Enrollments</div>
        </div>
      </div>

      <div class="table-container">
        <div class="table-header">
          <h3><i class="ri-book-open-line"></i> Recent Courses</h3>
        </div>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Course Name</th>
                <th>Teacher</th>
                <th>Enrolled</th>
                <th>Semester</th>
              </tr>
            </thead>
            <tbody>
              ${courses.map(c => {
                const teacher = teachers.find(t => t.id === c.teacherId);
                return `<tr>
                  <td><strong>${escapeHtml(c.code)}</strong></td>
                  <td>${escapeHtml(c.name)}</td>
                  <td>${teacher ? escapeHtml(teacher.name) : '<span style="color:var(--text-muted)">Unassigned</span>'}</td>
                  <td>${c.studentIds?.length || 0} students</td>
                  <td>${escapeHtml(c.semester || '—')}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon"><i class="ri-error-warning-line"></i></div><p>${err.message}</p></div>`;
  }
}

/* ═══════════════════════════════
   STUDENTS MANAGEMENT
   ═══════════════════════════════ */
async function loadAdminStudents(container) {
  try {
    adminStudents = await apiGet('/students');

    container.innerHTML = `
      <div class="table-container">
        <div class="table-header">
          <h3><i class="ri-group-line"></i> Students (${adminStudents.length})</h3>
          <button class="btn btn-primary btn-sm" onclick="openAddStudentModal()"><i class="ri-add-line"></i> Add Student</button>
        </div>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Username</th>
                <th>Email</th>
                <th>Enrollment Year</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="studentsTableBody">
              ${renderStudentRows(adminStudents)}
            </tbody>
          </table>
        </div>
        ${adminStudents.length === 0 ? '<div class="empty-state"><div class="empty-icon"><i class="ri-group-line"></i></div><p>No students yet. Add your first student!</p></div>' : ''}
      </div>
    `;
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon"><i class="ri-error-warning-line"></i></div><p>${err.message}</p></div>`;
  }
}

function renderStudentRows(students) {
  return students.map(s => `
    <tr>
      <td><strong>${escapeHtml(s.name)}</strong></td>
      <td>${escapeHtml(s.username)}</td>
      <td>${escapeHtml(s.email || '—')}</td>
      <td>${s.enrollmentYear || '—'}</td>
      <td>
        <div class="actions-cell">
          <button class="btn btn-secondary btn-sm" onclick="openEditStudentModal('${s.id}')"><i class="ri-pencil-line"></i> Edit</button>
          <button class="btn btn-danger btn-sm" onclick="deleteStudent('${s.id}', '${escapeHtml(s.name)}')"><i class="ri-delete-bin-line"></i></button>
        </div>
      </td>
    </tr>
  `).join('');
}

function openAddStudentModal() {
  const body = `
    <div class="form-group">
      <label for="sName">Full Name</label>
      <input type="text" id="sName" placeholder="e.g. John Doe">
    </div>
    <div class="form-group">
      <label for="sUsername">Username</label>
      <input type="text" id="sUsername" placeholder="e.g. johndoe">
    </div>
    <div class="form-group">
      <label for="sPassword">Password</label>
      <input type="password" id="sPassword" placeholder="Min. 4 characters">
    </div>
    <div class="form-group">
      <label for="sEmail">Email</label>
      <input type="email" id="sEmail" placeholder="e.g. john@academy.edu">
    </div>
    <div class="form-group">
      <label for="sYear">Enrollment Year</label>
      <input type="number" id="sYear" value="${new Date().getFullYear()}" min="2000" max="2100">
    </div>
  `;

  const footer = `
    <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
    <button class="btn btn-primary" onclick="submitAddStudent()">Add Student</button>
  `;

  openModal('Add New Student', body, footer);
}

async function submitAddStudent() {
  try {
    const data = {
      name: document.getElementById('sName').value.trim(),
      username: document.getElementById('sUsername').value.trim(),
      password: document.getElementById('sPassword').value,
      email: document.getElementById('sEmail').value.trim(),
      enrollmentYear: parseInt(document.getElementById('sYear').value) || new Date().getFullYear()
    };

    if (!data.name || !data.username || !data.password) {
      showToast('Please fill in name, username, and password.', 'error');
      return;
    }

    await apiPost('/students', data);
    closeModal();
    showToast('Student added successfully!', 'success');
    navigateTo('students');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function openEditStudentModal(id) {
  const student = adminStudents.find(s => s.id === id);
  if (!student) return;

  const body = `
    <div class="form-group">
      <label for="sName">Full Name</label>
      <input type="text" id="sName" value="${escapeHtml(student.name)}">
    </div>
    <div class="form-group">
      <label for="sUsername">Username</label>
      <input type="text" id="sUsername" value="${escapeHtml(student.username)}">
    </div>
    <div class="form-group">
      <label for="sPassword">New Password (leave blank to keep current)</label>
      <input type="password" id="sPassword" placeholder="Leave blank to keep current">
    </div>
    <div class="form-group">
      <label for="sEmail">Email</label>
      <input type="email" id="sEmail" value="${escapeHtml(student.email || '')}">
    </div>
    <div class="form-group">
      <label for="sYear">Enrollment Year</label>
      <input type="number" id="sYear" value="${student.enrollmentYear || ''}" min="2000" max="2100">
    </div>
  `;

  const footer = `
    <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
    <button class="btn btn-primary" onclick="submitEditStudent('${id}')">Save Changes</button>
  `;

  openModal('Edit Student', body, footer);
}

async function submitEditStudent(id) {
  try {
    const data = {
      name: document.getElementById('sName').value.trim(),
      username: document.getElementById('sUsername').value.trim(),
      email: document.getElementById('sEmail').value.trim(),
      enrollmentYear: parseInt(document.getElementById('sYear').value) || undefined
    };

    const newPass = document.getElementById('sPassword').value;
    if (newPass) data.password = newPass;

    if (!data.name || !data.username) {
      showToast('Name and username are required.', 'error');
      return;
    }

    await apiPut(`/students/${id}`, data);
    closeModal();
    showToast('Student updated successfully!', 'success');
    navigateTo('students');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function deleteStudent(id, name) {
  if (!confirm(`Are you sure you want to delete student "${name}"? This action cannot be undone.`)) return;

  try {
    await apiDelete(`/students/${id}`);
    showToast('Student deleted successfully!', 'success');
    navigateTo('students');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

/* ═══════════════════════════════
   TEACHERS MANAGEMENT
   ═══════════════════════════════ */
async function loadAdminTeachers(container) {
  try {
    adminTeachers = await apiGet('/teachers');

    container.innerHTML = `
      <div class="table-container">
        <div class="table-header">
          <h3><i class="ri-user-star-line"></i> Teachers (${adminTeachers.length})</h3>
          <button class="btn btn-primary btn-sm" onclick="openAddTeacherModal()"><i class="ri-add-line"></i> Add Teacher</button>
        </div>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Username</th>
                <th>Email</th>
                <th>Department</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${renderTeacherRows(adminTeachers)}
            </tbody>
          </table>
        </div>
        ${adminTeachers.length === 0 ? '<div class="empty-state"><div class="empty-icon"><i class="ri-user-star-line"></i></div><p>No teachers yet. Add your first teacher!</p></div>' : ''}
      </div>
    `;
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon"><i class="ri-error-warning-line"></i></div><p>${err.message}</p></div>`;
  }
}

function renderTeacherRows(teachers) {
  return teachers.map(t => `
    <tr>
      <td><strong>${escapeHtml(t.name)}</strong></td>
      <td>${escapeHtml(t.username)}</td>
      <td>${escapeHtml(t.email || '—')}</td>
      <td>${escapeHtml(t.department || '—')}</td>
      <td>
        <div class="actions-cell">
          <button class="btn btn-secondary btn-sm" onclick="openEditTeacherModal('${t.id}')"><i class="ri-pencil-line"></i> Edit</button>
          <button class="btn btn-danger btn-sm" onclick="deleteTeacher('${t.id}', '${escapeHtml(t.name)}')"><i class="ri-delete-bin-line"></i></button>
        </div>
      </td>
    </tr>
  `).join('');
}

function openAddTeacherModal() {
  const body = `
    <div class="form-group">
      <label for="tName">Full Name</label>
      <input type="text" id="tName" placeholder="e.g. Prof. Jane Smith">
    </div>
    <div class="form-group">
      <label for="tUsername">Username</label>
      <input type="text" id="tUsername" placeholder="e.g. jsmith">
    </div>
    <div class="form-group">
      <label for="tPassword">Password</label>
      <input type="password" id="tPassword" placeholder="Min. 4 characters">
    </div>
    <div class="form-group">
      <label for="tEmail">Email</label>
      <input type="email" id="tEmail" placeholder="e.g. jane@academy.edu">
    </div>
    <div class="form-group">
      <label for="tDept">Department</label>
      <input type="text" id="tDept" placeholder="e.g. Computer Science">
    </div>
  `;

  const footer = `
    <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
    <button class="btn btn-primary" onclick="submitAddTeacher()">Add Teacher</button>
  `;

  openModal('Add New Teacher', body, footer);
}

async function submitAddTeacher() {
  try {
    const data = {
      name: document.getElementById('tName').value.trim(),
      username: document.getElementById('tUsername').value.trim(),
      password: document.getElementById('tPassword').value,
      email: document.getElementById('tEmail').value.trim(),
      department: document.getElementById('tDept').value.trim()
    };

    if (!data.name || !data.username || !data.password) {
      showToast('Please fill in name, username, and password.', 'error');
      return;
    }

    await apiPost('/teachers', data);
    closeModal();
    showToast('Teacher added successfully!', 'success');
    navigateTo('teachers');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function openEditTeacherModal(id) {
  const teacher = adminTeachers.find(t => t.id === id);
  if (!teacher) return;

  const body = `
    <div class="form-group">
      <label for="tName">Full Name</label>
      <input type="text" id="tName" value="${escapeHtml(teacher.name)}">
    </div>
    <div class="form-group">
      <label for="tUsername">Username</label>
      <input type="text" id="tUsername" value="${escapeHtml(teacher.username)}">
    </div>
    <div class="form-group">
      <label for="tPassword">New Password (leave blank to keep current)</label>
      <input type="password" id="tPassword" placeholder="Leave blank to keep current">
    </div>
    <div class="form-group">
      <label for="tEmail">Email</label>
      <input type="email" id="tEmail" value="${escapeHtml(teacher.email || '')}">
    </div>
    <div class="form-group">
      <label for="tDept">Department</label>
      <input type="text" id="tDept" value="${escapeHtml(teacher.department || '')}">
    </div>
  `;

  const footer = `
    <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
    <button class="btn btn-primary" onclick="submitEditTeacher('${id}')">Save Changes</button>
  `;

  openModal('Edit Teacher', body, footer);
}

async function submitEditTeacher(id) {
  try {
    const data = {
      name: document.getElementById('tName').value.trim(),
      username: document.getElementById('tUsername').value.trim(),
      email: document.getElementById('tEmail').value.trim(),
      department: document.getElementById('tDept').value.trim()
    };

    const newPass = document.getElementById('tPassword').value;
    if (newPass) data.password = newPass;

    if (!data.name || !data.username) {
      showToast('Name and username are required.', 'error');
      return;
    }

    await apiPut(`/teachers/${id}`, data);
    closeModal();
    showToast('Teacher updated successfully!', 'success');
    navigateTo('teachers');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function deleteTeacher(id, name) {
  if (!confirm(`Are you sure you want to delete teacher "${name}"? This action cannot be undone.`)) return;

  try {
    await apiDelete(`/teachers/${id}`);
    showToast('Teacher deleted successfully!', 'success');
    navigateTo('teachers');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

/* ═══════════════════════════════
   COURSES MANAGEMENT
   ═══════════════════════════════ */
async function loadAdminCourses(container) {
  try {
    const [courses, teachers, students] = await Promise.all([
      apiGet('/courses'),
      apiGet('/teachers'),
      apiGet('/students')
    ]);

    adminCourses = courses;
    adminTeachers = teachers;
    adminStudents = students;

    container.innerHTML = `
      <div class="table-container">
        <div class="table-header">
          <h3><i class="ri-book-open-line"></i> Courses (${courses.length})</h3>
          <button class="btn btn-primary btn-sm" onclick="openAddCourseModal()"><i class="ri-add-line"></i> Add Course</button>
        </div>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Name</th>
                <th>Teacher</th>
                <th>Students</th>
                <th>Credits</th>
                <th>Semester</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${courses.map(c => {
                const teacher = teachers.find(t => t.id === c.teacherId);
                return `<tr>
                  <td><strong>${escapeHtml(c.code)}</strong></td>
                  <td>${escapeHtml(c.name)}</td>
                  <td>${teacher ? escapeHtml(teacher.name) : '<span style="color:var(--warning)">Unassigned</span>'}</td>
                  <td>${c.studentIds?.length || 0} enrolled</td>
                  <td>${c.credits || '—'}</td>
                  <td>${escapeHtml(c.semester || '—')}</td>
                  <td>
                    <div class="actions-cell">
                      <button class="btn btn-secondary btn-sm" onclick="openEditCourseModal('${c.id}')"><i class="ri-pencil-line"></i> Edit</button>
                      <button class="btn btn-danger btn-sm" onclick="deleteCourse('${c.id}', '${escapeHtml(c.name)}')"><i class="ri-delete-bin-line"></i></button>
                    </div>
                  </td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
        ${courses.length === 0 ? '<div class="empty-state"><div class="empty-icon"><i class="ri-book-open-line"></i></div><p>No courses yet. Create your first course!</p></div>' : ''}
      </div>
    `;
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon"><i class="ri-error-warning-line"></i></div><p>${err.message}</p></div>`;
  }
}

function openAddCourseModal() {
  const teacherOptions = adminTeachers.map(t =>
    `<option value="${t.id}">${escapeHtml(t.name)} (${escapeHtml(t.department || 'N/A')})</option>`
  ).join('');

  const studentCheckboxes = adminStudents.map(s =>
    `<label class="checkbox-item">
      <input type="checkbox" value="${s.id}">
      ${escapeHtml(s.name)}
    </label>`
  ).join('');

  const body = `
    <div class="form-group">
      <label for="cName">Course Name</label>
      <input type="text" id="cName" placeholder="e.g. Data Structures">
    </div>
    <div class="form-group">
      <label for="cCode">Course Code</label>
      <input type="text" id="cCode" placeholder="e.g. CS201">
    </div>
    <div class="form-group">
      <label for="cTeacher">Assign Teacher</label>
      <select id="cTeacher">
        <option value="">— Select Teacher —</option>
        ${teacherOptions}
      </select>
    </div>
    <div class="form-group">
      <label for="cCredits">Credits</label>
      <input type="number" id="cCredits" value="3" min="1" max="10">
    </div>
    <div class="form-group">
      <label for="cSemester">Semester</label>
      <input type="text" id="cSemester" placeholder="e.g. Spring 2026">
    </div>
    <div class="form-group">
      <label>Enroll Students</label>
      <div class="checkbox-grid" id="cStudents">
        ${studentCheckboxes || '<p style="color:var(--text-muted);font-size:0.85rem;">No students available</p>'}
      </div>
    </div>
  `;

  const footer = `
    <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
    <button class="btn btn-primary" onclick="submitAddCourse()">Create Course</button>
  `;

  openModal('Create New Course', body, footer);
}

async function submitAddCourse() {
  try {
    const studentCheckboxes = document.querySelectorAll('#cStudents input[type="checkbox"]:checked');
    const studentIds = Array.from(studentCheckboxes).map(cb => cb.value);

    const data = {
      name: document.getElementById('cName').value.trim(),
      code: document.getElementById('cCode').value.trim().toUpperCase(),
      teacherId: document.getElementById('cTeacher').value,
      credits: parseInt(document.getElementById('cCredits').value) || 3,
      semester: document.getElementById('cSemester').value.trim(),
      studentIds
    };

    if (!data.name || !data.code) {
      showToast('Course name and code are required.', 'error');
      return;
    }

    await apiPost('/courses', data);
    closeModal();
    showToast('Course created successfully!', 'success');
    navigateTo('courses');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function openEditCourseModal(id) {
  const course = adminCourses.find(c => c.id === id);
  if (!course) return;

  const teacherOptions = adminTeachers.map(t =>
    `<option value="${t.id}" ${t.id === course.teacherId ? 'selected' : ''}>
      ${escapeHtml(t.name)} (${escapeHtml(t.department || 'N/A')})
    </option>`
  ).join('');

  const studentCheckboxes = adminStudents.map(s => {
    const checked = course.studentIds?.includes(s.id) ? 'checked' : '';
    return `<label class="checkbox-item">
      <input type="checkbox" value="${s.id}" ${checked}>
      ${escapeHtml(s.name)}
    </label>`;
  }).join('');

  const body = `
    <div class="form-group">
      <label for="cName">Course Name</label>
      <input type="text" id="cName" value="${escapeHtml(course.name)}">
    </div>
    <div class="form-group">
      <label for="cCode">Course Code</label>
      <input type="text" id="cCode" value="${escapeHtml(course.code)}">
    </div>
    <div class="form-group">
      <label for="cTeacher">Assign Teacher</label>
      <select id="cTeacher">
        <option value="">— Select Teacher —</option>
        ${teacherOptions}
      </select>
    </div>
    <div class="form-group">
      <label for="cCredits">Credits</label>
      <input type="number" id="cCredits" value="${course.credits || 3}" min="1" max="10">
    </div>
    <div class="form-group">
      <label for="cSemester">Semester</label>
      <input type="text" id="cSemester" value="${escapeHtml(course.semester || '')}">
    </div>
    <div class="form-group">
      <label>Enrolled Students</label>
      <div class="checkbox-grid" id="cStudents">
        ${studentCheckboxes || '<p style="color:var(--text-muted);font-size:0.85rem;">No students available</p>'}
      </div>
    </div>
  `;

  const footer = `
    <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
    <button class="btn btn-primary" onclick="submitEditCourse('${id}')">Save Changes</button>
  `;

  openModal('Edit Course', body, footer);
}

async function submitEditCourse(id) {
  try {
    const studentCheckboxes = document.querySelectorAll('#cStudents input[type="checkbox"]:checked');
    const studentIds = Array.from(studentCheckboxes).map(cb => cb.value);

    const data = {
      name: document.getElementById('cName').value.trim(),
      code: document.getElementById('cCode').value.trim().toUpperCase(),
      teacherId: document.getElementById('cTeacher').value,
      credits: parseInt(document.getElementById('cCredits').value) || 3,
      semester: document.getElementById('cSemester').value.trim(),
      studentIds
    };

    if (!data.name || !data.code) {
      showToast('Course name and code are required.', 'error');
      return;
    }

    await apiPut(`/courses/${id}`, data);
    closeModal();
    showToast('Course updated successfully!', 'success');
    navigateTo('courses');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function deleteCourse(id, name) {
  if (!confirm(`Are you sure you want to delete course "${name}"? All attendance and marks data will be lost.`)) return;

  try {
    await apiDelete(`/courses/${id}`);
    showToast('Course deleted successfully!', 'success');
    navigateTo('courses');
  } catch (err) {
    showToast(err.message, 'error');
  }
}
