const express = require('express');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
const usersPath = path.join(__dirname, '..', 'data', 'users.json');

function getUsers() {
  return JSON.parse(fs.readFileSync(usersPath, 'utf-8'));
}

function saveUsers(users) {
  fs.writeFileSync(usersPath, JSON.stringify(users, null, 2));
}

function generateId() {
  return 'student' + Date.now();
}

// GET /api/students — Admin: all students, Student: self
router.get('/', authenticate, (req, res) => {
  const users = getUsers();

  if (req.user.role === 'admin') {
    const students = users
      .filter(u => u.role === 'student')
      .map(({ password, ...rest }) => rest);
    return res.json(students);
  }

  if (req.user.role === 'student') {
    const self = users.find(u => u.id === req.user.id);
    if (!self) return res.status(404).json({ error: 'Student not found.' });
    const { password, ...data } = self;
    return res.json(data);
  }

  // Teachers can also list students (needed for attendance/marks)
  if (req.user.role === 'teacher') {
    const students = users
      .filter(u => u.role === 'student')
      .map(({ password, ...rest }) => rest);
    return res.json(students);
  }

  res.status(403).json({ error: 'Forbidden.' });
});

// POST /api/students — Admin only
router.post('/', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { username, password, name, email, enrollmentYear } = req.body;

    if (!username || !password || !name) {
      return res.status(400).json({ error: 'Username, password, and name are required.' });
    }

    const users = getUsers();

    if (users.find(u => u.username === username)) {
      return res.status(409).json({ error: 'Username already exists.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newStudent = {
      id: generateId(),
      username,
      password: hashedPassword,
      name,
      role: 'student',
      email: email || '',
      enrollmentYear: enrollmentYear || new Date().getFullYear()
    };

    users.push(newStudent);
    saveUsers(users);

    const { password: _, ...data } = newStudent;
    res.status(201).json(data);
  } catch (err) {
    console.error('Create student error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// PUT /api/students/:id — Admin only
router.put('/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const users = getUsers();
    const index = users.findIndex(u => u.id === req.params.id && u.role === 'student');

    if (index === -1) {
      return res.status(404).json({ error: 'Student not found.' });
    }

    const { name, email, enrollmentYear, username, password } = req.body;

    if (name) users[index].name = name;
    if (email !== undefined) users[index].email = email;
    if (enrollmentYear) users[index].enrollmentYear = enrollmentYear;
    if (username) {
      // Check uniqueness
      const existing = users.find(u => u.username === username && u.id !== req.params.id);
      if (existing) return res.status(409).json({ error: 'Username already exists.' });
      users[index].username = username;
    }
    if (password) {
      users[index].password = await bcrypt.hash(password, 10);
    }

    saveUsers(users);

    const { password: _, ...data } = users[index];
    res.json(data);
  } catch (err) {
    console.error('Update student error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// DELETE /api/students/:id — Admin only
router.delete('/:id', authenticate, authorize('admin'), (req, res) => {
  const users = getUsers();
  const index = users.findIndex(u => u.id === req.params.id && u.role === 'student');

  if (index === -1) {
    return res.status(404).json({ error: 'Student not found.' });
  }

  const removed = users.splice(index, 1)[0];
  saveUsers(users);

  // Also remove from course enrollments
  const coursesPath = path.join(__dirname, '..', 'data', 'courses.json');
  const courses = JSON.parse(fs.readFileSync(coursesPath, 'utf-8'));
  let coursesChanged = false;
  for (const course of courses) {
    const si = course.studentIds.indexOf(req.params.id);
    if (si !== -1) {
      course.studentIds.splice(si, 1);
      coursesChanged = true;
    }
  }
  if (coursesChanged) {
    fs.writeFileSync(coursesPath, JSON.stringify(courses, null, 2));
  }

  res.json({ message: `Student "${removed.name}" deleted successfully.` });
});

module.exports = router;
