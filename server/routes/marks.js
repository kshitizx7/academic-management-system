const express = require('express');
const fs = require('fs');
const path = require('path');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
const marksPath = path.join(__dirname, '..', 'data', 'marks.json');
const coursesPath = path.join(__dirname, '..', 'data', 'courses.json');

function getMarks() {
  return JSON.parse(fs.readFileSync(marksPath, 'utf-8'));
}

function saveMarks(marks) {
  fs.writeFileSync(marksPath, JSON.stringify(marks, null, 2));
}

function getCourses() {
  return JSON.parse(fs.readFileSync(coursesPath, 'utf-8'));
}

// GET /api/marks/:courseId — Teacher (full list) or Student (self only)
router.get('/:courseId', authenticate, (req, res) => {
  const { courseId } = req.params;
  const courses = getCourses();
  const course = courses.find(c => c.id === courseId);

  if (!course) {
    return res.status(404).json({ error: 'Course not found.' });
  }

  const allMarks = getMarks();
  const courseMarks = allMarks.filter(m => m.courseId === courseId);

  if (req.user.role === 'teacher') {
    if (course.teacherId !== req.user.id) {
      return res.status(403).json({ error: 'Not assigned to this course.' });
    }
    return res.json(courseMarks);
  }

  if (req.user.role === 'student') {
    if (!course.studentIds.includes(req.user.id)) {
      return res.status(403).json({ error: 'Not enrolled in this course.' });
    }
    const myMarks = courseMarks.map(record => ({
      ...record,
      records: record.records.filter(r => r.studentId === req.user.id)
    }));
    return res.json(myMarks);
  }

  if (req.user.role === 'admin') {
    return res.json(courseMarks);
  }

  res.status(403).json({ error: 'Forbidden.' });
});

// POST /api/marks — Teacher only
// Body: { courseId, examName, totalMarks, records: [{ studentId, marksObtained }] }
router.post('/', authenticate, authorize('teacher'), (req, res) => {
  const { courseId, examName, totalMarks, records } = req.body;

  if (!courseId || !examName || !totalMarks || !records || !Array.isArray(records)) {
    return res.status(400).json({
      error: 'courseId, examName, totalMarks, and records array are required.'
    });
  }

  const courses = getCourses();
  const course = courses.find(c => c.id === courseId);

  if (!course) {
    return res.status(404).json({ error: 'Course not found.' });
  }

  if (course.teacherId !== req.user.id) {
    return res.status(403).json({ error: 'Not assigned to this course.' });
  }

  const allMarks = getMarks();

  // Check if marks for this course+exam already exist → update
  const existingIndex = allMarks.findIndex(
    m => m.courseId === courseId && m.examName === examName
  );

  const markRecord = {
    id: existingIndex >= 0 ? allMarks[existingIndex].id : 'mark' + Date.now(),
    courseId,
    examName,
    totalMarks: Number(totalMarks),
    records, // [{ studentId, marksObtained }]
    uploadedBy: req.user.id,
    uploadedAt: new Date().toISOString()
  };

  if (existingIndex >= 0) {
    allMarks[existingIndex] = markRecord;
  } else {
    allMarks.push(markRecord);
  }

  saveMarks(allMarks);
  res.status(201).json(markRecord);
});

module.exports = router;
