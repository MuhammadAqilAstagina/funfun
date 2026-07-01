'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class ClaimHistory extends Model {
    static associate(models) {
      ClaimHistory.belongsTo(models.User, { foreignKey: 'user_id', as: 'user' });
      ClaimHistory.belongsTo(models.Reward, { foreignKey: 'reward_id', as: 'reward' });
    }
  }
  ClaimHistory.init({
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
    reward_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    claimed_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    }
  }, {
    sequelize,
    modelName: 'ClaimHistory',
  });
  return ClaimHistory;
};
