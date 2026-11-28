const express = require('express');
const mongoose = require('mongoose');
const { Transaction, Budget, Goal } = require('../models');
const { requireAuth, asyncRoute } = require('../middleware/auth');
const router = express.Router();
router.use(requireAuth);

// Validation helpers: reject invalid input before accessing the database.
function validMoney(value, minimum = 0.01) {
    return typeof value === 'number' && Number.isFinite(value) && value >= minimum && value <= 1e9 &&
        Math.abs(value * 100 - Math.round(value * 100)) < 0.0001;
}
function validDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
function validMonth(value) {
    return typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}
function transactionData(body) {
    const { type, amount, category, description = '', date } = body || {};
    if (!['income', 'expense'].includes(type) || !validMoney(amount) ||
        typeof category !== 'string' || !category.trim() || category.length > 50 ||
        typeof description !== 'string' || description.length > 250 || !validDate(date)) return null;
    return { type, amount, category: category.trim(), description: description.trim(), date };
}
function goalData(body) {
    const { name, target, saved = 0 } = body || {};
    if (typeof name !== 'string' || !name.trim() || name.length > 100 ||
        !validMoney(target) || !validMoney(saved, 0) || saved > target) return null;
    return { name: name.trim(), target, saved };
}

// Transaction CRUD. Every query is restricted to the authenticated owner.
router.post('/transactions', asyncRoute(async (req, res) => {
    const data = transactionData(req.body);
    if (!data) return res.status(400).json({ message: 'Invalid transaction details' });
    res.status(201).json(await Transaction.create({ ...data, user: req.userId }));
}));
router.get('/transactions', asyncRoute(async (req, res) => {
    res.json(await Transaction.find({ user: req.userId }).sort({ date: -1, createdAt: -1 }));
}));
router.put('/transactions/:id', asyncRoute(async (req, res) => {
    const data = transactionData(req.body);
    if (!data || !mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid transaction details' });
    const transaction = await Transaction.findOneAndUpdate({ _id: req.params.id, user: req.userId }, data, { returnDocument: 'after', runValidators: true });
    if (!transaction) return res.status(404).json({ message: 'Transaction not found' });
    res.json(transaction);
}));
router.delete('/transactions/:id', asyncRoute(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid transaction ID' });
    const transaction = await Transaction.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!transaction) return res.status(404).json({ message: 'Transaction not found' });
    res.json({ message: 'Transaction deleted successfully' });
}));

// Monthly budget: upsert creates a budget if one does not exist.
router.get('/budget/:month', asyncRoute(async (req, res) => {
    const month = req.params.month;
    if (!validMonth(month)) return res.status(400).json({ message: 'Invalid month' });
    const budget = await Budget.findOne({ user: req.userId, month });
    res.json(budget || { month, limit: 0 });
}));
router.put('/budget/:month', asyncRoute(async (req, res) => {
    const month = req.params.month;
    const { limit } = req.body || {};
    if (!validMonth(month) || !validMoney(limit)) return res.status(400).json({ message: 'Invalid budget details' });
    const budget = await Budget.findOneAndUpdate({ user: req.userId, month }, { $set: { limit } }, { returnDocument: 'after', upsert: true, runValidators: true });
    res.json(budget);
}));

// Savings goal CRUD.
router.post('/goals', asyncRoute(async (req, res) => {
    const data = goalData(req.body);
    if (!data) return res.status(400).json({ message: 'Invalid goal details' });
    res.status(201).json(await Goal.create({ ...data, user: req.userId }));
}));
router.get('/goals', asyncRoute(async (req, res) => {
    res.json(await Goal.find({ user: req.userId }).sort({ createdAt: -1 }));
}));
router.put('/goals/:id', asyncRoute(async (req, res) => {
    const data = goalData(req.body);
    if (!data || !mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid goal details' });
    const goal = await Goal.findOneAndUpdate({ _id: req.params.id, user: req.userId }, data, { returnDocument: 'after', runValidators: true });
    if (!goal) return res.status(404).json({ message: 'Goal not found' });
    res.json(goal);
}));
router.delete('/goals/:id', asyncRoute(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid goal ID' });
    const goal = await Goal.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!goal) return res.status(404).json({ message: 'Goal not found' });
    res.json({ message: 'Goal deleted successfully' });
}));
module.exports = router;
