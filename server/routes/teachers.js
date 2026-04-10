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
  return 'teacher' + Date.now();
}

// GET /api/teachers — Admin: all teachers; Teacher: self info
router.get('/', authenticate, (req, res) => {
  const users = getUsers();

  if (req.user.role === 'admin' || req.user.role === 'teacher') {
    const teachers = users
      .filter(u => u.role === 'teacher')
      .map(({ password, ...rest }) => rest);
    return res.json(teachers);
  }

  res.status(403).json({ error: 'Forbidden.' });
});

// POST /api/teachers — Admin only
router.post('/', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { username, password, name, email, department } = req.body;

    if (!username || !password || !name) {
      return res.status(400).json({ error: 'Username, password, and name are required.' });
    }

    const users = getUsers();

    if (users.find(u => u.username === username)) {
      return res.status(409).json({ error: 'Username already exists.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newTeacher = {
      id: generateId(),
      username,
      password: hashedPassword,
      name,
      role: 'teacher',
      email: email || '',
      department: department || ''
    };

    users.push(newTeacher);
    saveUsers(users);

    const { password: _, ...data } = newTeacher;
    res.status(201).json(data);
  } catch (err) {
    console.error('Create teacher error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// PUT /api/teachers/:id — Admin only
router.put('/:id', authenticate, authorize('admin'), async (req, res) => {
  try {
    const users = getUsers();
    const index = users.findIndex(u => u.id === req.params.id && u.role === 'teacher');

    if (index === -1) {
      return res.status(404).json({ error: 'Teacher not found.' });
    }

    const { name, email, department, username, password } = req.body;

    if (name) users[index].name = name;
    if (email !== undefined) users[index].email = email;
    if (department !== undefined) users[index].department = department;
    if (username) {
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
    console.error('Update teacher error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// DELETE /api/teachers/:id — Admin only
router.delete('/:id', authenticate, authorize('admin'), (req, res) => {
  const users = getUsers();
  const index = users.findIndex(u => u.id === req.params.id && u.role === 'teacher');

  if (index === -1) {
    return res.status(404).json({ error: 'Teacher not found.' });
  }

  const removed = users.splice(index, 1)[0];
  saveUsers(users);

  // Remove teacher assignment from courses
  const coursesPath = path.join(__dirname, '..', 'data', 'courses.json');
  const courses = JSON.parse(fs.readFileSync(coursesPath, 'utf-8'));
  let coursesChanged = false;
  for (const course of courses) {
    if (course.teacherId === req.params.id) {
      course.teacherId = '';
      coursesChanged = true;
    }
  }
  if (coursesChanged) {
    fs.writeFileSync(coursesPath, JSON.stringify(courses, null, 2));
  }

  res.json({ message: `Teacher "${removed.name}" deleted successfully.` });
});

module.exports = router;
