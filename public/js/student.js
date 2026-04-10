/**
 * Student Module — View enrolled courses, attendance, and grades.
 */

let studentCourses = [];

/**
 * Load student section
 */
async function loadStudentSection(sectionId, container) {
  switch (sectionId) {
    case 'overview':
      await loadStudentOverview(container);
      break;
    case 'my-courses':
      await loadStudentCourses(container);
      break;
    case 'my-attendance':
      await loadStudentAttendance(container);
      break;
    case 'my-grades':
      await loadStudentGrades(container);
      break;
  }
}

/* ═══════════════════════════════
   STUDENT OVERVIEW
   ═══════════════════════════════ */
async function loadStudentOverview(container) {
  try {
    studentCourses = await apiGet('/courses');

    // Gather attendance and marks stats
    let totalPresent = 0;
    let totalClasses = 0;
    let totalMarks = 0;
    let totalMaxMarks = 0;
    let examCount = 0;

    const attendancePromises = studentCourses.map(c => apiGet(`/attendance/${c.id}`).catch(() => []));
    const marksPromises = studentCourses.map(c => apiGet(`/marks/${c.id}`).catch(() => []));

    const allAttendance = await Promise.all(attendancePromises);
    const allMarks = await Promise.all(marksPromises);

    allAttendance.forEach(records => {
      records.forEach(rec => {
        rec.records.forEach(r => {
          totalClasses++;
          if (r.status === 'present' || r.status === 'late') totalPresent++;
        });
      });
    });

    allMarks.forEach(records => {
      records.forEach(rec => {
        rec.records.forEach(r => {
          totalMarks += r.marksObtained || 0;
          totalMaxMarks += rec.totalMarks || 0;
          examCount++;
        });
      });
    });

    const attendancePct = totalClasses > 0 ? Math.round((totalPresent / totalClasses) * 100) : 0;
    const avgGrade = totalMaxMarks > 0 ? Math.round((totalMarks / totalMaxMarks) * 100) : 0;

    container.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon"><i class="ri-book-open-line"></i></div>
          <div class="stat-value">${studentCourses.length}</div>
          <div class="stat-label">Enrolled Courses</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon"><i class="ri-calendar-check-line"></i></div>
          <div class="stat-value">${attendancePct}%</div>
          <div class="stat-label">Attendance Rate</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon"><i class="ri-bar-chart-box-line"></i></div>
          <div class="stat-value">${avgGrade}%</div>
          <div class="stat-label">Average Grade</div>
        </div>
        <div class="stat-card">
          <div class="stat-icon"><i class="ri-trophy-line"></i></div>
          <div class="stat-value">${examCount}</div>
          <div class="stat-label">Exams Taken</div>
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
                <th>Credits</th>
                <th>Semester</th>
              </tr>
            </thead>
            <tbody>
              ${studentCourses.map(c => `
                <tr>
                  <td><strong>${escapeHtml(c.code)}</strong></td>
                  <td>${escapeHtml(c.name)}</td>
                  <td>${c.credits || '—'}</td>
                  <td>${escapeHtml(c.semester || '—')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        ${studentCourses.length === 0 ? '<div class="empty-state"><div class="empty-icon"><i class="ri-book-open-line"></i></div><p>You are not enrolled in any courses yet.</p></div>' : ''}
      </div>
    `;
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon"><i class="ri-error-warning-line"></i></div><p>${err.message}</p></div>`;
  }
}

/* ═══════════════════════════════
   STUDENT COURSES
   ═══════════════════════════════ */
async function loadStudentCourses(container) {
  try {
    studentCourses = await apiGet('/courses');

    container.innerHTML = `
      <div class="table-container">
        <div class="table-header">
          <h3><i class="ri-book-open-line"></i> My Courses (${studentCourses.length})</h3>
        </div>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Course Name</th>
                <th>Credits</th>
                <th>Semester</th>
              </tr>
            </thead>
            <tbody>
              ${studentCourses.map(c => `
                <tr>
                  <td><strong>${escapeHtml(c.code)}</strong></td>
                  <td>${escapeHtml(c.name)}</td>
                  <td>${c.credits || '—'}</td>
                  <td>${escapeHtml(c.semester || '—')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        ${studentCourses.length === 0 ? '<div class="empty-state"><div class="empty-icon"><i class="ri-book-open-line"></i></div><p>No courses found.</p></div>' : ''}
      </div>
    `;
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon"><i class="ri-error-warning-line"></i></div><p>${err.message}</p></div>`;
  }
}

/* ═══════════════════════════════
   STUDENT ATTENDANCE
   ═══════════════════════════════ */
async function loadStudentAttendance(container) {
  try {
    studentCourses = await apiGet('/courses');

    if (studentCourses.length === 0) {
      container.innerHTML = '<div class="empty-state"><div class="empty-icon"><i class="ri-calendar-check-line"></i></div><p>No courses enrolled yet.</p></div>';
      return;
    }

    let html = '';

    for (const course of studentCourses) {
      try {
        const records = await apiGet(`/attendance/${course.id}`);

        let present = 0, absent = 0, late = 0;
        const rows = [];

        records.forEach(rec => {
          rec.records.forEach(r => {
            if (r.status === 'present') present++;
            else if (r.status === 'absent') absent++;
            else if (r.status === 'late') late++;

            rows.push({ date: rec.date, status: r.status });
          });
        });

        const total = present + absent + late;
        const pct = total > 0 ? Math.round(((present + late) / total) * 100) : 0;

        html += `
          <div class="table-container" style="margin-bottom: 24px;">
            <div class="table-header">
              <h3>${escapeHtml(course.code)} — ${escapeHtml(course.name)}</h3>
              <div>
                <span class="badge badge-present" style="margin-right:4px;">${present} Present</span>
                <span class="badge badge-late" style="margin-right:4px;">${late} Late</span>
                <span class="badge badge-absent">${absent} Absent</span>
                <span style="margin-left:12px;font-weight:700;color:${pct >= 75 ? 'var(--success)' : 'var(--danger)'};">${pct}%</span>
              </div>
            </div>
            ${rows.length > 0 ? `
              <div class="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${rows.sort((a, b) => b.date.localeCompare(a.date)).map(r => `
                      <tr>
                        <td>${r.date}</td>
                        <td><span class="badge badge-${r.status}">${r.status}</span></td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            ` : '<div class="empty-state"><p>No attendance records yet.</p></div>'}
          </div>
        `;
      } catch (err) {
        html += `
          <div class="table-container" style="margin-bottom: 24px;">
            <div class="table-header">
              <h3>${escapeHtml(course.code)} — ${escapeHtml(course.name)}</h3>
            </div>
            <div class="empty-state"><p>No attendance records yet.</p></div>
          </div>
        `;
      }
    }

    container.innerHTML = html;
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon"><i class="ri-error-warning-line"></i></div><p>${err.message}</p></div>`;
  }
}

/* ═══════════════════════════════
   STUDENT GRADES
   ═══════════════════════════════ */
async function loadStudentGrades(container) {
  try {
    studentCourses = await apiGet('/courses');

    if (studentCourses.length === 0) {
      container.innerHTML = '<div class="empty-state"><div class="empty-icon"><i class="ri-bar-chart-box-line"></i></div><p>No courses enrolled yet.</p></div>';
      return;
    }

    let html = '';

    for (const course of studentCourses) {
      try {
        const records = await apiGet(`/marks/${course.id}`);

        html += `
          <div class="table-container" style="margin-bottom: 24px;">
            <div class="table-header">
              <h3>${escapeHtml(course.code)} — ${escapeHtml(course.name)}</h3>
            </div>
            ${records.length > 0 ? `
              <div class="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Exam</th>
                      <th>Marks Obtained</th>
                      <th>Total Marks</th>
                      <th>Percentage</th>
                      <th>Grade</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${records.map(rec => {
                      return rec.records.map(r => {
                        const pct = rec.totalMarks > 0 ? Math.round((r.marksObtained / rec.totalMarks) * 100) : 0;
                        let grade = 'F';
                        let gradeClass = 'grade-poor';
                        if (pct >= 90) { grade = 'A+'; gradeClass = 'grade-excellent'; }
                        else if (pct >= 80) { grade = 'A'; gradeClass = 'grade-excellent'; }
                        else if (pct >= 70) { grade = 'B'; gradeClass = 'grade-good'; }
                        else if (pct >= 60) { grade = 'C'; gradeClass = 'grade-good'; }
                        else if (pct >= 50) { grade = 'D'; gradeClass = 'grade-average'; }
                        else if (pct >= 40) { grade = 'E'; gradeClass = 'grade-average'; }

                        return `<tr>
                          <td><strong>${escapeHtml(rec.examName)}</strong></td>
                          <td>${r.marksObtained}</td>
                          <td>${rec.totalMarks}</td>
                          <td>
                            <div class="grade-cell">
                              <span>${pct}%</span>
                              <div class="grade-bar"><div class="grade-bar-fill ${gradeClass}" style="width:${pct}%"></div></div>
                            </div>
                          </td>
                          <td><strong style="color:var(--${gradeClass === 'grade-excellent' ? 'success' : gradeClass === 'grade-good' ? 'info' : gradeClass === 'grade-average' ? 'warning' : 'danger'})">${grade}</strong></td>
                        </tr>`;
                      }).join('');
                    }).join('')}
                  </tbody>
                </table>
              </div>
            ` : '<div class="empty-state"><p>No grades posted yet.</p></div>'}
          </div>
        `;
      } catch (err) {
        html += `
          <div class="table-container" style="margin-bottom: 24px;">
            <div class="table-header">
              <h3>${escapeHtml(course.code)} — ${escapeHtml(course.name)}</h3>
            </div>
            <div class="empty-state"><p>No grades posted yet.</p></div>
          </div>
        `;
      }
    }

    container.innerHTML = html;
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon"><i class="ri-error-warning-line"></i></div><p>${err.message}</p></div>`;
  }
}
