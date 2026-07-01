'use strict';
const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticateJWT } = require('../middlewares/auth');

router.post('/login', authController.login);
router.post('/logout', authenticateJWT, authController.logout);

module.exports = router;
