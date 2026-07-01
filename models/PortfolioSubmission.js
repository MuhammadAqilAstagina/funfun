'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class PortfolioSubmission extends Model {
    static associate(models) {
      PortfolioSubmission.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
    }
  }
  PortfolioSubmission.init({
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
    project_name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    description: {
      type: DataTypes.TEXT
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
      defaultValue: 100,
      allowNull: false
    }
  }, {
    sequelize,
    modelName: 'PortfolioSubmission',
  });
  return PortfolioSubmission;
};
