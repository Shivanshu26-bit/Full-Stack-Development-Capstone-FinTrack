const mongoose = require('mongoose');
const { Schema } = mongoose;

// Each user has a unique email. Password hashes are hidden by default.
const userSchema = new Schema({
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false }
}, { timestamps: true });

// The user field links a financial record to its owner.
const owner = () => ({ type: Schema.Types.ObjectId, ref: 'User', required: true });
const transactionSchema = new Schema({
    user: owner(),
    type: { type: String, enum: ['income', 'expense'], required: true },
    amount: { type: Number, required: true, min: 0.01 },
    category: { type: String, required: true },
    description: { type: String, default: '' },
    date: { type: String, required: true }
}, { timestamps: true });
transactionSchema.index({ user: 1, date: -1 });

const budgetSchema = new Schema({
    user: owner(),
    month: { type: String, required: true },
    limit: { type: Number, required: true, min: 0.01 }
}, { timestamps: true });
// One budget per user per month.
budgetSchema.index({ user: 1, month: 1 }, { unique: true });

const goalSchema = new Schema({
    user: owner(),
    name: { type: String, required: true },
    target: { type: Number, required: true, min: 0.01 },
    saved: { type: Number, default: 0, min: 0 }
}, { timestamps: true });

module.exports = {
    User: mongoose.model('User', userSchema),
    Transaction: mongoose.model('Transaction', transactionSchema),
    Budget: mongoose.model('Budget', budgetSchema),
    Goal: mongoose.model('Goal', goalSchema)
};
