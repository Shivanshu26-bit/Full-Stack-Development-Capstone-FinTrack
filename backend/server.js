const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const financeRoutes = require('./routes/finance');
const { User, Budget } = require('./models');
const app = express();

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());
app.get('/', (req, res) => res.json({ message: 'FinTrack Backend is Running' }));
app.use('/api/auth', authRoutes);
app.use('/api/finance', financeRoutes);
app.use((req, res) => res.status(404).json({ message: 'API endpoint not found' }));

// Central error handler.
app.use((error, req, res, next) => {
    console.error(error.message);
    if (error.code === 11000) return res.status(409).json({ message: 'Duplicate record' });
    if (error.name === 'ValidationError' || error.name === 'CastError' || error.status === 400) {
        return res.status(400).json({ message: 'Invalid input' });
    }
    res.status(500).json({ message: 'Internal server error' });
});

const PORT = process.env.PORT || 5000;
async function start() {
    if (!process.env.MONGO_URI || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 || /^REPLACE|^PASTE|^your_secret/i.test(process.env.JWT_SECRET)) {
        throw new Error('Set MONGO_URI and a random JWT_SECRET of at least 32 characters in backend/.env');
    }
    await mongoose.connect(process.env.MONGO_URI);
    await Promise.all([User.init(), Budget.init()]);
    console.log('MongoDB Connected Successfully');
    app.listen(PORT, () => console.log(`FinTrack server running on port ${PORT}`));
}
start().catch(error => {
    console.error('Startup failed:', error.message);
    process.exit(1);
});
