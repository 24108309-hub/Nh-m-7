const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'toystore_nhom7_secret_key_2026';

function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: 'Vui lòng đăng nhập để tiếp tục.' });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    return next();
  } catch (err) {
    return res.status(401).json({ message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.' });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.vai_tro !== 'admin') {
    return res.status(403).json({ message: 'Bạn không có quyền quản trị để thực hiện thao tác này.' });
  }
  return next();
}

module.exports = {
  JWT_SECRET,
  authenticateToken,
  requireAdmin,
};
