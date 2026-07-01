'use strict';
const jwt = require('jsonwebtoken');
const { User } = require('../models');

// Middleware untuk memverifikasi JWT Token
const authenticateJWT = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        status: 'error',
        message: 'Token tidak disediakan atau format salah.'
      });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findByPk(decoded.id);
    if (!user) {
      return res.status(401).json({
        status: 'error',
        message: 'User tidak ditemukan atau token tidak valid.'
      });
    }

    req.user = user; // Simpan data user ke request object
    next();
  } catch (error) {
    return res.status(401).json({
      status: 'error',
      message: 'Token tidak valid atau kedaluwarsa.',
      error: error.message
    });
  }
};

// Middleware untuk otorisasi hak akses role
const authorizeRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        status: 'error',
        message: 'Anda tidak memiliki hak akses untuk tindakan ini.'
      });
    }
    next();
  };
};

module.exports = { authenticateJWT, authorizeRole };
