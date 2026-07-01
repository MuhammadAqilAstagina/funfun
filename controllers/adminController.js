'use strict';
const { User, SkillSubmission, PortfolioSubmission, Reward, ClaimHistory, sequelize } = require('../models');
const { Op } = require('sequelize');

// Dashboard statistics
const getDashboard = async (req, res) => {
  try {
    const totalMahasiswa = await User.count({ where: { role: 'mahasiswa' } });
    
    const totalSkillVerified = await SkillSubmission.count({ where: { status: 'approved' } });
    const totalPortfolioVerified = await PortfolioSubmission.count({ where: { status: 'approved' } });
    const totalVerifiedSubmissions = totalSkillVerified + totalPortfolioVerified;

    // Get most popular rewards by grouping ClaimHistory and counting claims
    const popularRewards = await ClaimHistory.findAll({
      attributes: [
        'reward_id',
        [sequelize.fn('COUNT', sequelize.col('reward_id')), 'claim_count']
      ],
      include: [
        {
          model: Reward,
          as: 'reward',
          attributes: ['id', 'title', 'point_cost']
        }
      ],
      group: ['reward_id', 'reward.id'],
      order: [[sequelize.literal('claim_count'), 'DESC']],
      limit: 5
    });

    return res.status(200).json({
      status: 'success',
      data: {
        total_mahasiswa: totalMahasiswa,
        total_verified_submissions: totalVerifiedSubmissions,
        popular_rewards: popularRewards
      }
    });
  } catch (error) {
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memuat dashboard admin.',
      error: error.message
    });
  }
};

// Get list of mahasiswa with optional query filter
const getMahasiswaList = async (req, res) => {
  try {
    const { search, min_points } = req.query;
    const whereClause = { role: 'mahasiswa' };

    if (min_points) {
      whereClause.total_points = {
        [Op.gte]: parseInt(min_points, 10)
      };
    }

    const includeClause = [];

    // If filter search is provided, we filter by SkillSubmission skill_name
    if (search) {
      includeClause.push({
        model: SkillSubmission,
        as: 'skillSubmissions',
        where: {
          skill_name: {
            [Op.like]: `%${search}%`
          }
        },
        required: true // Inner join to only return users with matching skills
      });
    } else {
      includeClause.push({
        model: SkillSubmission,
        as: 'skillSubmissions',
        required: false
      });
    }

    // Always include PortfolioSubmission for complete data representation
    includeClause.push({
      model: PortfolioSubmission,
      as: 'portfolioSubmissions',
      required: false
    });

    const mahasiswa = await User.findAll({
      where: whereClause,
      attributes: ['id', 'name', 'email', 'total_points', 'createdAt'],
      include: includeClause
    });

    return res.status(200).json({
      status: 'success',
      data: mahasiswa
    });
  } catch (error) {
    return res.status(500).json({
      status: 'error',
      message: 'Gagal mengambil daftar mahasiswa.',
      error: error.message
    });
  }
};

// Verify Skill Submission (Approve/Reject) using transaction
const verifySkill = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;
    const { status } = req.body; // 'approved' atau 'rejected'

    if (!['approved', 'rejected'].includes(status)) {
      await transaction.rollback();
      return res.status(400).json({
        status: 'error',
        message: 'Status verifikasi harus berupa "approved" atau "rejected".'
      });
    }

    const submission = await SkillSubmission.findByPk(id, { transaction });
    if (!submission) {
      await transaction.rollback();
      return res.status(404).json({
        status: 'error',
        message: 'Pengajuan skill tidak ditemukan.'
      });
    }

    if (submission.status !== 'pending') {
      await transaction.rollback();
      return res.status(400).json({
        status: 'error',
        message: 'Pengajuan ini sudah diverifikasi sebelumnya.'
      });
    }

    // Update status submission
    submission.status = status;
    await submission.save({ transaction });

    // Jika disetujui, tambahkan poin ke user
    if (status === 'approved') {
      const user = await User.findByPk(submission.user_id, { transaction });
      if (!user) {
        await transaction.rollback();
        return res.status(404).json({
          status: 'error',
          message: 'User pemilik pengajuan tidak ditemukan.'
        });
      }

      user.total_points += submission.points_awarded;
      await user.save({ transaction });
    }

    await transaction.commit();

    return res.status(200).json({
      status: 'success',
      message: `Pengajuan skill berhasil di-${status}.`,
      data: submission
    });
  } catch (error) {
    await transaction.rollback();
    return res.status(500).json({
      status: 'error',
      message: 'Gagal melakukan verifikasi skill.',
      error: error.message
    });
  }
};

// Verify Portfolio Submission (Approve/Reject) using transaction
const verifyPortfolio = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { id } = req.params;
    const { status } = req.body; // 'approved' atau 'rejected'

    if (!['approved', 'rejected'].includes(status)) {
      await transaction.rollback();
      return res.status(400).json({
        status: 'error',
        message: 'Status verifikasi harus berupa "approved" atau "rejected".'
      });
    }

    const submission = await PortfolioSubmission.findByPk(id, { transaction });
    if (!submission) {
      await transaction.rollback();
      return res.status(404).json({
        status: 'error',
        message: 'Pengajuan portofolio tidak ditemukan.'
      });
    }

    if (submission.status !== 'pending') {
      await transaction.rollback();
      return res.status(400).json({
        status: 'error',
        message: 'Pengajuan ini sudah diverifikasi sebelumnya.'
      });
    }

    // Update status submission
    submission.status = status;
    await submission.save({ transaction });

    // Jika disetujui, tambahkan poin ke user
    if (status === 'approved') {
      const user = await User.findByPk(submission.user_id, { transaction });
      if (!user) {
        await transaction.rollback();
        return res.status(404).json({
          status: 'error',
          message: 'User pemilik pengajuan tidak ditemukan.'
        });
      }

      user.total_points += submission.points_awarded;
      await user.save({ transaction });
    }

    await transaction.commit();

    return res.status(200).json({
      status: 'success',
      message: `Pengajuan portofolio berhasil di-${status}.`,
      data: submission
    });
  } catch (error) {
    await transaction.rollback();
    return res.status(500).json({
      status: 'error',
      message: 'Gagal melakukan verifikasi portofolio.',
      error: error.message
    });
  }
};

// Create new reward
const createReward = async (req, res) => {
  try {
    const { title, description, image_url, point_cost } = req.body;

    if (!title || point_cost === undefined) {
      return res.status(400).json({
        status: 'error',
        message: 'Judul reward dan point cost wajib diisi.'
      });
    }

    const newReward = await Reward.create({
      title,
      description,
      image_url,
      point_cost: parseInt(point_cost, 10)
    });

    return res.status(201).json({
      status: 'success',
      message: 'Reward berhasil ditambahkan ke katalog.',
      data: newReward
    });
  } catch (error) {
    return res.status(500).json({
      status: 'error',
      message: 'Gagal membuat reward baru.',
      error: error.message
    });
  }
};

module.exports = {
  getDashboard,
  getMahasiswaList,
  verifySkill,
  verifyPortfolio,
  createReward
};
