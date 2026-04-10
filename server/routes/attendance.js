const express = require('express');
const fs = require('fs');
const path = require('path');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
const attendancePath = path.join(__dirname, '..', 'data', 'attendance.json');
const coursesPath = path.join(__dirname, '..', 'data', 'courses.json');

function getAttendance() {
  return JSON.parse(fs.readFileSync(attendancePath, 'utf-8'));
}

function saveAttendance(records) {
  fs.writeFileSync(attendancePath, JSON.stringify(records, null, 2));
}

function getCourses() {
  return JSON.parse(fs.readFileSync(coursesPath, 'utf-8'));
}

// GET /api/attendance/:courseId — Teacher (full list) or Student (self only)
router.get('/:courseId', authenticate, (req, res) => {
  const { courseId } = req.params;
  const courses = getCourses();
  const course = courses.find(c => c.id === courseId);

  if (!course) {
    return res.status(404).json({ error: 'Course not found.' });
  }

  const allAttendance = getAttendance();
  const courseAttendance = allAttendance.filter(a => a.courseId === courseId);

  if (req.user.role === 'teacher') {
    if (course.teacherId !== req.user.id) {
      return res.status(403).json({ error: 'Not assigned to this course.' });
    }
    return res.json(courseAttendance);
  }

  if (req.user.role === 'student') {
    if (!course.studentIds.includes(req.user.id)) {
      return res.status(403).json({ error: 'Not enrolled in this course.' });
    }
    // Filter only this student's records
    const myAttendance = courseAttendance.map(record => ({
      ...record,
      records: record.records.filter(r => r.studentId === req.user.id)
    }));
    return res.json(myAttendance);
  }

  if (req.user.role === 'admin') {
    return res.json(courseAttendance);
  }

  res.status(403).json({ error: 'Forbidden.' });
});

// POST /api/attendance — Teacher only
// Body: { courseId, date, records: [{ studentId, status }] }
router.post('/', authenticate, authorize('teacher'), (req, res) => {
  const { courseId, date, records } = req.body;

  if (!courseId || !date || !records || !Array.isArray(records)) {
    return res.status(400).json({ error: 'courseId, date, and records array are required.' });
  }

  const courses = getCourses();
  const course = courses.find(c => c.id === courseId);

  if (!course) {
    return res.status(404).json({ error: 'Course not found.' });
  }

  if (course.teacherId !== req.user.id) {
    return res.status(403).json({ error: 'Not assigned to this course.' });
  }

  const allAttendance = getAttendance();

  // Check if attendance for this course+date already exists → update
  const existingIndex = allAttendance.findIndex(
    a => a.courseId === courseId && a.date === date
  );

  const attendanceRecord = {
    id: existingIndex >= 0 ? allAttendance[existingIndex].id : 'att' + Date.now(),
    courseId,
    date,
    records, // [{ studentId, status: 'present'|'absent'|'late' }]
    markedBy: req.user.id,
    markedAt: new Date().toISOString()
  };

  if (existingIndex >= 0) {
    allAttendance[existingIndex] = attendanceRecord;
  } else {
    allAttendance.push(attendanceRecord);
  }

  saveAttendance(allAttendance);
  res.status(201).json(attendanceRecord);
});

module.exports = router;
