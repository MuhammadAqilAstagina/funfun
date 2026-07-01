'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.bulkInsert('Rewards', [
      {
        id: '44444444-4444-4444-4444-444444444444',
        title: 'Jaket Varsity Kampus',
        description: 'Jaket varsity official dengan kualitas premium dan logo universitas bordir.',
        image_url: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=500',
        point_cost: 100,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: '55555555-5555-5555-5555-555555555555',
        title: 'E-Wallet Voucher Rp 50.000',
        description: 'Voucher saldo digital GoPay / OVO / ShopeePay senilai Rp 50.000.',
        image_url: 'https://images.unsplash.com/photo-1621416894569-0f39ed31d247?w=500',
        point_cost: 50,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: '66666666-6666-6666-6666-666666666666',
        title: 'Sertifikat Kompetensi Cetak',
        description: 'Sertifikat cetak resmi bertanda tangan dekan dengan kertas linen premium.',
        image_url: 'https://images.unsplash.com/photo-1589330694653-ded6df53f7ee?w=500',
        point_cost: 30,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ], {});
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('Rewards', null, {});
  }
};
