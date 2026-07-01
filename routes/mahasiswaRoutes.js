'use strict';
const express = require('express');
const router = express.Router();
const mahasiswaController = require('../controllers/mahasiswaController');
const { authenticateJWT, authorizeRole } = require('../middlewares/auth');

// Semua route mahasiswa wajib terautentikasi (JWT)
router.use(authenticateJWT);

// Rute umum yang dapat diakses oleh semua role terautentikasi (Admin & Mahasiswa)
router.get('/leaderboard', mahasiswaController.getLeaderboard);
router.get('/rewards', mahasiswaController.getRewards);

// Rute khusus yang HANYA dapat diakses oleh mahasiswa
router.get('/profile', authorizeRole('mahasiswa'), mahasiswaController.getProfile);
router.post('/submissions/skill', authorizeRole('mahasiswa'), mahasiswaController.submitSkill);
router.post('/submissions/portfolio', authorizeRole('mahasiswa'), mahasiswaController.submitPortfolio);
router.post('/rewards/claim/:id', authorizeRole('mahasiswa'), mahasiswaController.claimReward);

module.exports = router;
