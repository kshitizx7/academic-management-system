const express = require('express');
const fs = require('fs');
const path = require('path');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
const coursesPath = path.join(__dirname, '..', 'data', 'courses.json');

function getCourses() {
  return JSON.parse(fs.readFileSync(coursesPath, 'utf-8'));
}

function saveCourses(courses) {
  fs.writeFileSync(coursesPath, JSON.stringify(courses, null, 2));
}

function generateId() {
  return 'course' + Date.now();
}

// GET /api/courses — filtered by role
router.get('/', authenticate, (req, res) => {
  const courses = getCourses();

  if (req.user.role === 'admin') {
    return res.json(courses);
  }

  if (req.user.role === 'teacher') {
    const myCourses = courses.filter(c => c.teacherId === req.user.id);
    return res.json(myCourses);
  }

  if (req.user.role === 'student') {
    const myCourses = courses.filter(c => c.studentIds.includes(req.user.id));
    return res.json(myCourses);
  }

  res.status(403).json({ error: 'Forbidden.' });
});

// GET /api/courses/:id
router.get('/:id', authenticate, (req, res) => {
  const courses = getCourses();
  const course = courses.find(c => c.id === req.params.id);

  if (!course) {
    return res.status(404).json({ error: 'Course not found.' });
  }

  // Students can only see courses they're enrolled in
  if (req.user.role === 'student' && !course.studentIds.includes(req.user.id)) {
    return res.status(403).json({ error: 'Forbidden.' });
  }

  // Teachers can only see their assigned courses
  if (req.user.role === 'teacher' && course.teacherId !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden.' });
  }

  res.json(course);
});

// POST /api/courses — Admin only
router.post('/', authenticate, authorize('admin'), (req, res) => {
  const { name, code, teacherId, studentIds, credits, semester } = req.body;

  if (!name || !code) {
    return res.status(400).json({ error: 'Course name and code are required.' });
  }

  const courses = getCourses();

  if (courses.find(c => c.code === code)) {
    return res.status(409).json({ error: 'Course code already exists.' });
  }

  const newCourse = {
    id: generateId(),
    name,
    code,
    teacherId: teacherId || '',
    studentIds: studentIds || [],
    credits: credits || 3,
    semester: semester || ''
  };

  courses.push(newCourse);
  saveCourses(courses);

  res.status(201).json(newCourse);
});

// PUT /api/courses/:id — Admin only
router.put('/:id', authenticate, authorize('admin'), (req, res) => {
  const courses = getCourses();
  const index = courses.findIndex(c => c.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ error: 'Course not found.' });
  }

  const { name, code, teacherId, studentIds, credits, semester } = req.body;

  if (name) courses[index].name = name;
  if (code) {
    const existing = courses.find(c => c.code === code && c.id !== req.params.id);
    if (existing) return res.status(409).json({ error: 'Course code already exists.' });
    courses[index].code = code;
  }
  if (teacherId !== undefined) courses[index].teacherId = teacherId;
  if (studentIds !== undefined) courses[index].studentIds = studentIds;
  if (credits !== undefined) courses[index].credits = credits;
  if (semester !== undefined) courses[index].semester = semester;

  saveCourses(courses);
  res.json(courses[index]);
});

// DELETE /api/courses/:id — Admin only
router.delete('/:id', authenticate, authorize('admin'), (req, res) => {
  const courses = getCourses();
  const index = courses.findIndex(c => c.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ error: 'Course not found.' });
  }

  const removed = courses.splice(index, 1)[0];
  saveCourses(courses);

  // Clean up attendance and marks for this course
  const attendancePath = path.join(__dirname, '..', 'data', 'attendance.json');
  const marksPath = path.join(__dirname, '..', 'data', 'marks.json');

  const attendance = JSON.parse(fs.readFileSync(attendancePath, 'utf-8'));
  const filteredAttendance = attendance.filter(a => a.courseId !== req.params.id);
  fs.writeFileSync(attendancePath, JSON.stringify(filteredAttendance, null, 2));

  const marks = JSON.parse(fs.readFileSync(marksPath, 'utf-8'));
  const filteredMarks = marks.filter(m => m.courseId !== req.params.id);
  fs.writeFileSync(marksPath, JSON.stringify(filteredMarks, null, 2));

  res.json({ message: `Course "${removed.name}" deleted successfully.` });
});

module.exports = router;
