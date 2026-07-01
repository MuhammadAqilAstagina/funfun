'use strict';
const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticateJWT, authorizeRole } = require('../middlewares/auth');

// Gunakan middleware verifikasi JWT dan otorisasi role 'admin' untuk semua route admin
router.use(authenticateJWT);
router.use(authorizeRole('admin'));

router.get('/dashboard', adminController.getDashboard);
router.get('/mahasiswa', adminController.getMahasiswaList);
router.put('/verification/skill/:id', adminController.verifySkill);
router.put('/verification/portfolio/:id', adminController.verifyPortfolio);
router.post('/rewards', adminController.createReward);

module.exports = router;
