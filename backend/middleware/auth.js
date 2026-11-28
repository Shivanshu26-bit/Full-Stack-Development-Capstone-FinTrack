const jwt = require('jsonwebtoken');

// Verify the signed token before allowing access to private records.
function requireAuth(req, res, next) {
    const authorization = req.headers.authorization;
    if (!authorization || !authorization.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Please login first' });
    }
    try {
        const decoded = jwt.verify(authorization.split(' ')[1], process.env.JWT_SECRET, { algorithms: ['HS256'] });
        if (typeof decoded.userId !== 'string' || !/^[a-f0-9]{24}$/i.test(decoded.userId)) {
            return res.status(401).json({ message: 'Invalid token' });
        }
        req.userId = decoded.userId;
        next();
    } catch (error) {
        return res.status(401).json({ message: 'Invalid or expired token' });
    }
}

// Forward asynchronous errors to the central error handler.
const asyncRoute = handler => (req, res, next) => {
    Promise.resolve().then(() => handler(req, res, next)).catch(next);
};

module.exports = { requireAuth, asyncRoute };
