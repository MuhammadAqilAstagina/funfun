'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class SkillSubmission extends Model {
    static associate(models) {
      SkillSubmission.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
    }
  }
  SkillSubmission.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
      allowNull: false
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    skill_name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    proof_link: {
      type: DataTypes.STRING,
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('pending', 'approved', 'rejected'),
      defaultValue: 'pending',
      allowNull: false
    },
    points_awarded: {
      type: DataTypes.INTEGER,
      defaultValue: 50,
      allowNull: false
    }
  }, {
    sequelize,
    modelName: 'SkillSubmission',
  });
  return SkillSubmission;
};
