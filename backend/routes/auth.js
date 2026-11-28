const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { requireAuth, asyncRoute } = require('../middleware/auth');
const router = express.Router();

function generateToken(userId) {
    return jwt.sign({ userId: String(userId) }, process.env.JWT_SECRET, { expiresIn: '1d', algorithm: 'HS256' });
}
function publicUser(user) {
    return { id: user._id, name: user.name, email: user.email };
}

router.post('/signup', asyncRoute(async (req, res) => {
    const { name, email, password } = req.body || {};
    if (typeof name !== 'string' || !name.trim() || name.length > 100 ||
        typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
        typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
        return res.status(400).json({ message: 'Enter valid details and a password of at least 8 characters' });
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (await User.findOne({ email: normalizedEmail })) {
        return res.status(409).json({ message: 'Email already registered' });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name: name.trim(), email: normalizedEmail, passwordHash });
    res.status(201).json({ message: 'Registration successful', token: generateToken(user._id), user: publicUser(user) });
}));

router.post('/login', asyncRoute(async (req, res) => {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string' || Buffer.byteLength(password, 'utf8') > 72) {
        return res.status(400).json({ message: 'Enter a valid email and password' });
    }
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
        return res.status(401).json({ message: 'Invalid email or password' });
    }
    res.json({ message: 'Login successful', token: generateToken(user._id), user: publicUser(user) });
}));

router.get('/me', requireAuth, asyncRoute(async (req, res) => {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(publicUser(user));
}));
module.exports = router;
