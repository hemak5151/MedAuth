const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'medauth_v3_jwt_secret_env_2024';

const verifyToken = (req, res, next) => {
  const token = (req.headers['authorization'] || '').split(' ')[1];
  if (!token) return res.status(401).json({ success: false, message: 'No token provided.' });
  try {
    req.doctor = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(403).json({ success: false, message: 'Token invalid or expired.' });
  }
};

module.exports = { verifyToken, JWT_SECRET };
