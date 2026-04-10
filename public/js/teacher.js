/**
 * Teacher Module — View courses, upload attendance and marks.
 */

let teacherCourses = [];
let teacherStudentsCache = {};

/**
 * Load teacher section
 */
async function loadTeacherSection(sectionId, container) {
  switch (sectionId) {
    case 'overview':
      await loadTeacherOverview(container);
      break;
    case 'my-courses':
      await loadTeacherCourses(container);
      break;
    case 'attendance':
      await loadTeacherAttendance(container);
      break;
    case 'marks':
      await loadTeacherMarks(container);
      break;
  }
}

/**
 * Fetch students list for use in attendance/marks forms
 */
async function fetchStudentsList() {
  try {
    const students = await apiGet('/students');
    students.forEach(s => { teacherStudentsCache[s.id] = s; });
    return students;
  } catch (err) {
    return [];
  }
}

function getStudentName(id) {
  return teacherStudentsCache[id]?.name || id;
}

/* ═══════════════════════════════
   TEACHER OVERVIEW
   ═══════════════════════════════ */
async function loadTeacherOverview(container) {
  try {
    teacherCourses = await apiGet('/courses');
    await fetchStudentsList();

    const totalStudents = new Set(teacherCourses.flatMap(c => c.studentIds || [])).size;

    container.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon"><i class="ri-book-open-line"></i></div>
          <div class="stat-value">${teacherCourses.length}</div>
          <div class="stat-label">Assigned Courses</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon"><i class="ri-group-line"></i></div>
          <div class="stat-value">${totalStudents}</div>
          <div class="stat-label">Total Students</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon"><i class="ri-award-line"></i></div>
          <div class="stat-value">${teacherCourses.reduce((sum, c) => sum + (c.credits || 0), 0)}</div>
          <div class="stat-label">Total Credits</div>
        </div>
      </div>

      <div class="table-container">
        <div class="table-header">
          <h3><i class="ri-book-open-line"></i> My Courses</h3>
        </div>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Course Name</th>
                <th>Students</th>
                <th>Credits</th>
                <th>Semester</th>
              </tr>
            </thead>
            <tbody>
              ${teacherCourses.map(c => `
                <tr>
                  <td><strong>${escapeHtml(c.code)}</strong></td>
                  <td>${escapeHtml(c.name)}</td>
                  <td>${c.studentIds?.length || 0}</td>
                  <td>${c.credits || '—'}</td>
                  <td>${escapeHtml(c.semester || '—')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        ${teacherCourses.length === 0 ? '<div class="empty-state"><div class="empty-icon"><i class="ri-book-open-line"></i></div><p>No courses assigned to you yet.</p></div>' : ''}
      </div>
    `;
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon"><i class="ri-error-warning-line"></i></div><p>${err.message}</p></div>`;
  }
}

/* ═══════════════════════════════
   TEACHER COURSES LIST
   ═══════════════════════════════ */
async function loadTeacherCourses(container) {
  try {
    teacherCourses = await apiGet('/courses');
    await fetchStudentsList();

    container.innerHTML = `
      <div class="table-container">
        <div class="table-header">
          <h3><i class="ri-book-open-line"></i> My Courses (${teacherCourses.length})</h3>
        </div>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Course Name</th>
                <th>Enrolled Students</th>
                <th>Credits</th>
                <th>Semester</th>
              </tr>
            </thead>
            <tbody>
              ${teacherCourses.map(c => `
                <tr>
                  <td><strong>${escapeHtml(c.code)}</strong></td>
                  <td>${escapeHtml(c.name)}</td>
                  <td>${(c.studentIds || []).map(id => escapeHtml(getStudentName(id))).join(', ') || '—'}</td>
                  <td>${c.credits || '—'}</td>
                  <td>${escapeHtml(c.semester || '—')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        ${teacherCourses.length === 0 ? '<div class="empty-state"><div class="empty-icon"><i class="ri-book-open-line"></i></div><p>No courses assigned yet.</p></div>' : ''}
      </div>
    `;
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon"><i class="ri-error-warning-line"></i></div><p>${err.message}</p></div>`;
  }
}

/* ═══════════════════════════════
   ATTENDANCE
   ═══════════════════════════════ */
async function loadTeacherAttendance(container) {
  try {
    teacherCourses = await apiGet('/courses');
    await fetchStudentsList();

    const courseOptions = teacherCourses.map(c =>
      `<option value="${c.id}">${escapeHtml(c.code)} — ${escapeHtml(c.name)}</option>`
    ).join('');

    container.innerHTML = `
      <div class="table-container">
        <div class="table-header">
          <h3><i class="ri-calendar-check-line"></i> Mark Attendance</h3>
        </div>
        <div style="padding: 24px;">
          <div class="form-group">
            <label for="attCourse">Select Course</label>
            <select id="attCourse" onchange="loadAttendanceForm()">
              <option value="">— Choose a course —</option>
              ${courseOptions}
            </select>
          </div>
          <div class="form-group">
            <label for="attDate">Date</label>
            <input type="date" id="attDate" value="${new Date().toISOString().split('T')[0]}">
          </div>
          <div id="attendanceFormArea"></div>
        </div>
      </div>

      <div id="attendanceHistory" style="margin-top: 24px;"></div>
    `;

    if (teacherCourses.length === 0) {
      container.innerHTML = '<div class="empty-state"><div class="empty-icon"><i class="ri-calendar-check-line"></i></div><p>No courses assigned. Ask admin to assign courses to you.</p></div>';
    }
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon"><i class="ri-error-warning-line"></i></div><p>${err.message}</p></div>`;
  }
}

function loadAttendanceForm() {
  const courseId = document.getElementById('attCourse').value;
  const area = document.getElementById('attendanceFormArea');
  const historyArea = document.getElementById('attendanceHistory');

  if (!courseId) {
    area.innerHTML = '';
    historyArea.innerHTML = '';
    return;
  }

  const course = teacherCourses.find(c => c.id === courseId);
  if (!course || !course.studentIds?.length) {
    area.innerHTML = '<div class="empty-state"><p>No students enrolled in this course.</p></div>';
    historyArea.innerHTML = '';
    return;
  }

  area.innerHTML = `
    <div class="attendance-grid">
      ${course.studentIds.map(sid => `
        <div class="attendance-row">
          <span class="student-name">${escapeHtml(getStudentName(sid))}</span>
          <select id="att_${sid}">
            <option value="present">✓ Present</option>
            <option value="absent">✗ Absent</option>
            <option value="late">◷ Late</option>
          </select>
        </div>
      `).join('')}
    </div>
    <div style="margin-top: 20px;">
      <button class="btn btn-primary" onclick="submitAttendance('${courseId}')">
        <i class="ri-save-line"></i> Save Attendance
      </button>
    </div>
  `;

  // Load history
  loadAttendanceHistory(courseId, historyArea);
}

async function loadAttendanceHistory(courseId, historyArea) {
  try {
    const records = await apiGet(`/attendance/${courseId}`);

    if (records.length === 0) {
      historyArea.innerHTML = '';
      return;
    }

    const sortedRecords = records.sort((a, b) => b.date.localeCompare(a.date));

    historyArea.innerHTML = `
      <div class="table-container">
        <div class="table-header">
          <h3><i class="ri-calendar-line"></i> Attendance History</h3>
        </div>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                ${sortedRecords[0].records.map(r =>
                  `<th>${escapeHtml(getStudentName(r.studentId))}</th>`
                ).join('')}
              </tr>
            </thead>
            <tbody>
              ${sortedRecords.map(rec => `
                <tr>
                  <td><strong>${rec.date}</strong></td>
                  ${rec.records.map(r => `
                    <td><span class="badge badge-${r.status}">${r.status}</span></td>
                  `).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } catch (err) {
    historyArea.innerHTML = '';
  }
}

async function submitAttendance(courseId) {
  try {
    const course = teacherCourses.find(c => c.id === courseId);
    const date = document.getElementById('attDate').value;

    if (!date) {
      showToast('Please select a date.', 'error');
      return;
    }

    const records = course.studentIds.map(sid => ({
      studentId: sid,
      status: document.getElementById(`att_${sid}`).value
    }));

    await apiPost('/attendance', { courseId, date, records });
    showToast('Attendance saved successfully!', 'success');

    // Refresh history
    const historyArea = document.getElementById('attendanceHistory');
    loadAttendanceHistory(courseId, historyArea);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

/* ═══════════════════════════════
   MARKS
   ═══════════════════════════════ */
async function loadTeacherMarks(container) {
  try {
    teacherCourses = await apiGet('/courses');
    await fetchStudentsList();

    const courseOptions = teacherCourses.map(c =>
      `<option value="${c.id}">${escapeHtml(c.code)} — ${escapeHtml(c.name)}</option>`
    ).join('');

    container.innerHTML = `
      <div class="table-container">
        <div class="table-header">
          <h3><i class="ri-file-list-3-line"></i> Upload Marks</h3>
        </div>
        <div style="padding: 24px;">
          <div class="form-group">
            <label for="marksCourse">Select Course</label>
            <select id="marksCourse" onchange="loadMarksForm()">
              <option value="">— Choose a course —</option>
              ${courseOptions}
            </select>
          </div>
          <div class="form-group">
            <label for="marksExam">Exam Name</label>
            <input type="text" id="marksExam" placeholder="e.g. Midterm, Final, Quiz 1">
          </div>
          <div class="form-group">
            <label for="marksTotal">Total Marks</label>
            <input type="number" id="marksTotal" value="100" min="1">
          </div>
          <div id="marksFormArea"></div>
        </div>
      </div>

      <div id="marksHistory" style="margin-top: 24px;"></div>
    `;

    if (teacherCourses.length === 0) {
      container.innerHTML = '<div class="empty-state"><div class="empty-icon"><i class="ri-file-list-3-line"></i></div><p>No courses assigned. Ask admin to assign courses to you.</p></div>';
    }
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon"><i class="ri-error-warning-line"></i></div><p>${err.message}</p></div>`;
  }
}

function loadMarksForm() {
  const courseId = document.getElementById('marksCourse').value;
  const area = document.getElementById('marksFormArea');
  const historyArea = document.getElementById('marksHistory');

  if (!courseId) {
    area.innerHTML = '';
    historyArea.innerHTML = '';
    return;
  }

  const course = teacherCourses.find(c => c.id === courseId);
  if (!course || !course.studentIds?.length) {
    area.innerHTML = '<div class="empty-state"><p>No students enrolled in this course.</p></div>';
    historyArea.innerHTML = '';
    return;
  }

  area.innerHTML = `
    <div style="margin-top: 8px;">
      ${course.studentIds.map(sid => `
        <div class="marks-row">
          <span class="student-name">${escapeHtml(getStudentName(sid))}</span>
          <input type="number" id="mark_${sid}" placeholder="Marks" min="0">
        </div>
      `).join('')}
    </div>
    <div style="margin-top: 20px;">
      <button class="btn btn-primary" onclick="submitMarks('${courseId}')">
        <i class="ri-save-line"></i> Save Marks
      </button>
    </div>
  `;

  // Load history
  loadMarksHistory(courseId, historyArea);
}

async function loadMarksHistory(courseId, historyArea) {
  try {
    const records = await apiGet(`/marks/${courseId}`);

    if (records.length === 0) {
      historyArea.innerHTML = '';
      return;
    }

    historyArea.innerHTML = `
      <div class="table-container">
        <div class="table-header">
          <h3><i class="ri-bar-chart-box-line"></i> Marks History</h3>
        </div>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Exam</th>
                <th>Total</th>
                ${records[0].records.map(r =>
                  `<th>${escapeHtml(getStudentName(r.studentId))}</th>`
                ).join('')}
              </tr>
            </thead>
            <tbody>
              ${records.map(rec => `
                <tr>
                  <td><strong>${escapeHtml(rec.examName)}</strong></td>
                  <td>${rec.totalMarks}</td>
                  ${rec.records.map(r => {
                    const pct = (r.marksObtained / rec.totalMarks) * 100;
                    const gradeClass = pct >= 80 ? 'grade-excellent' : pct >= 60 ? 'grade-good' : pct >= 40 ? 'grade-average' : 'grade-poor';
                    return `<td>
                      <div class="grade-cell">
                        <span>${r.marksObtained}</span>
                        <div class="grade-bar"><div class="grade-bar-fill ${gradeClass}" style="width:${pct}%"></div></div>
                      </div>
                    </td>`;
                  }).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } catch (err) {
    historyArea.innerHTML = '';
  }
}

async function submitMarks(courseId) {
  try {
    const course = teacherCourses.find(c => c.id === courseId);
    const examName = document.getElementById('marksExam').value.trim();
    const totalMarks = parseInt(document.getElementById('marksTotal').value);

    if (!examName) {
      showToast('Please enter an exam name.', 'error');
      return;
    }

    if (!totalMarks || totalMarks < 1) {
      showToast('Please enter valid total marks.', 'error');
      return;
    }

    const records = course.studentIds.map(sid => ({
      studentId: sid,
      marksObtained: parseInt(document.getElementById(`mark_${sid}`).value) || 0
    }));

    await apiPost('/marks', { courseId, examName, totalMarks, records });
    showToast('Marks saved successfully!', 'success');

    // Refresh history
    const historyArea = document.getElementById('marksHistory');
    loadMarksHistory(courseId, historyArea);
  } catch (err) {
    showToast(err.message, 'error');
  }
}
