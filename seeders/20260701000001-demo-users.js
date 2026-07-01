'use strict';
const bcrypt = require('bcryptjs');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const salt = await bcrypt.genSalt(10);
    const hashedAdminPassword = await bcrypt.hash('admin123', salt);
    const hashedUserPassword = await bcrypt.hash('user123', salt);

    await queryInterface.bulkInsert('Users', [
      {
        id: '11111111-1111-1111-1111-111111111111',
        name: 'Admin Utama',
        email: 'admin@example.com',
        password: hashedAdminPassword,
        role: 'admin',
        total_points: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: '22222222-2222-2222-2222-222222222222',
        name: 'Aqil Astagina',
        email: 'aqil@example.com',
        password: hashedUserPassword,
        role: 'mahasiswa',
        total_points: 150, // Point awal agar bisa claim reward
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: '33333333-3333-3333-3333-333333333333',
        name: 'Budi Santoso',
        email: 'budi@example.com',
        password: hashedUserPassword,
        role: 'mahasiswa',
        total_points: 20, // Point awal kecil
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ], {});
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('Users', null, {});
  }
};
