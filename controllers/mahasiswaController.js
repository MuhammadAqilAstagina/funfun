'use strict';
const { User, SkillSubmission, PortfolioSubmission, Reward, ClaimHistory, sequelize } = require('../models');

// Get profile, total points, and submission history of own account
const getProfile = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: ['id', 'name', 'email', 'total_points', 'role', 'createdAt'],
      include: [
        {
          model: SkillSubmission,
          as: 'skillSubmissions',
          order: [['createdAt', 'DESC']]
        },
        {
          model: PortfolioSubmission,
          as: 'portfolioSubmissions',
          order: [['createdAt', 'DESC']]
        }
      ]
    });

    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'Profil user tidak ditemukan.'
      });
    }

    return res.status(200).json({
      status: 'success',
      data: user
    });
  } catch (error) {
    return res.status(500).json({
      status: 'error',
      message: 'Gagal mengambil profil user.',
      error: error.message
    });
  }
};

// Submit a new skill for verification
const submitSkill = async (req, res) => {
  try {
    const { skill_name, proof_link } = req.body;

    if (!skill_name || !proof_link) {
      return res.status(400).json({
        status: 'error',
        message: 'Nama skill dan tautan bukti wajib diisi.'
      });
    }

    const submission = await SkillSubmission.create({
      user_id: req.user.id,
      skill_name,
      proof_link,
      status: 'pending',
      points_awarded: 50 // default points
    });

    return res.status(201).json({
      status: 'success',
      message: 'Pengajuan verifikasi skill berhasil dikirim.',
      data: submission
    });
  } catch (error) {
    return res.status(500).json({
      status: 'error',
      message: 'Gagal mengirim pengajuan skill.',
      error: error.message
    });
  }
};

// Submit a new portfolio for verification
const submitPortfolio = async (req, res) => {
  try {
    const { project_name, description, proof_link } = req.body;

    if (!project_name || !proof_link) {
      return res.status(400).json({
        status: 'error',
        message: 'Nama proyek dan tautan bukti wajib diisi.'
      });
    }

    const submission = await PortfolioSubmission.create({
      user_id: req.user.id,
      project_name,
      description,
      proof_link,
      status: 'pending',
      points_awarded: 100 // default points
    });

    return res.status(201).json({
      status: 'success',
      message: 'Pengajuan verifikasi portofolio berhasil dikirim.',
      data: submission
    });
  } catch (error) {
    return res.status(500).json({
      status: 'error',
      message: 'Gagal mengirim pengajuan portofolio.',
      error: error.message
    });
  }
};

// Get leaderboard sorted by total_points DESC
const getLeaderboard = async (req, res) => {
  try {
    const leaderboard = await User.findAll({
      where: { role: 'mahasiswa' },
      attributes: ['id', 'name', 'email', 'total_points'],
      order: [['total_points', 'DESC']]
    });

    return res.status(200).json({
      status: 'success',
      data: leaderboard
    });
  } catch (error) {
    return res.status(500).json({
      status: 'error',
      message: 'Gagal mengambil data papan peringkat (leaderboard).',
      error: error.message
    });
  }
};

// Get all rewards catalog
const getRewards = async (req, res) => {
  try {
    const rewards = await Reward.findAll({
      order: [['point_cost', 'ASC']]
    });

    return res.status(200).json({
      status: 'success',
      data: rewards
    });
  } catch (error) {
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memuat katalog reward.',
      error: error.message
    });
  }
};

// Claim a reward using transaction
const claimReward = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params; // ID reward

    const reward = await Reward.findByPk(id, { transaction });
    if (!reward) {
      await transaction.rollback();
      return res.status(404).json({
        status: 'error',
        message: 'Reward tidak ditemukan.'
      });
    }

    const user = await User.findByPk(req.user.id, { transaction });
    if (!user) {
      await transaction.rollback();
      return res.status(404).json({
        status: 'error',
        message: 'User tidak ditemukan.'
      });
    }

    // Check if points are enough
    if (user.total_points < reward.point_cost) {
      await transaction.rollback();
      return res.status(400).json({
        status: 'error',
        message: `Poin tidak mencukupi untuk mengklaim reward ini. (Dibutuhkan: ${reward.point_cost} poin, Poin Anda: ${user.total_points} poin)`
      });
    }

    // Deduct user points
    user.total_points -= reward.point_cost;
    await user.save({ transaction });

    // Create claim history record
    const claim = await ClaimHistory.create({
      user_id: user.id,
      reward_id: reward.id,
      claimed_at: new Date()
    }, { transaction });

    await transaction.commit();

    return res.status(201).json({
      status: 'success',
      message: 'Reward berhasil diklaim.',
      data: {
        claim_id: claim.id,
        reward_title: reward.title,
        point_cost: reward.point_cost,
        remaining_points: user.total_points
      }
    });
  } catch (error) {
    await transaction.rollback();
    return res.status(500).json({
      status: 'error',
      message: 'Gagal melakukan klaim reward.',
      error: error.message
    });
  }
};

module.exports = {
  getProfile,
  submitSkill,
  submitPortfolio,
  getLeaderboard,
  getRewards,
  claimReward
};
