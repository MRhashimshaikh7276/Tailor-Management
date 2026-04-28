'use strict';
const bcrypt = require('bcryptjs');

module.exports = {
  async up(queryInterface) {
    const now = new Date();

    // Seed users
    await queryInterface.bulkInsert('users', [
      {
        name: 'Admin User',
        email: 'admin@rcitms.com',
        password_hash: await bcrypt.hash('Admin@123', 12),
        role: 'admin',
        is_active: true,
        phone: '9999999999',
        created_at: now,
        updated_at: now,
      },
      {
        name: 'Manager User',
        email: 'manager@rcitms.com',
        password_hash: await bcrypt.hash('Manager@123', 12),
        role: 'manager',
        is_active: true,
        phone: '8888888888',
        created_at: now,
        updated_at: now,
      },
      {
        name: 'Raju Tailor',
        email: 'raju@rcitms.com',
        password_hash: await bcrypt.hash('Tailor@123', 12),
        role: 'tailor',
        is_active: true,
        phone: '7777777777',
        created_at: now,
        updated_at: now,
      },
      {
        name: 'Suresh Tailor',
        email: 'suresh@rcitms.com',
        password_hash: await bcrypt.hash('Tailor@123', 12),
        role: 'tailor',
        is_active: true,
        phone: '6666666666',
        created_at: now,
        updated_at: now,
      },
    ]);

    // Seed cloth lots
    await queryInterface.bulkInsert('cloth_lots', [
      {
        lot_number: 'LOT-2024-001',
        fabric_type: 'Cotton',
        color: 'White',
        purchase_price_per_unit: 120.00,
        unit: 'meter',
        supplier: 'Bombay Textiles',
        purchased_at: '2024-01-15',
        notes: 'Premium quality cotton',
        created_at: now,
        updated_at: now,
      },
      {
        lot_number: 'LOT-2024-002',
        fabric_type: 'Polyester',
        color: 'Navy Blue',
        purchase_price_per_unit: 85.00,
        unit: 'meter',
        supplier: 'Delhi Fabrics Co.',
        purchased_at: '2024-01-20',
        notes: 'Formal wear polyester',
        created_at: now,
        updated_at: now,
      },
      {
        lot_number: 'LOT-2024-003',
        fabric_type: 'Silk',
        color: 'Black',
        purchase_price_per_unit: 350.00,
        unit: 'meter',
        supplier: 'Surat Silk House',
        purchased_at: '2024-02-01',
        notes: 'Premium silk for special occasions',
        created_at: now,
        updated_at: now,
      },
    ]);

    // Seed cloth inventory
    await queryInterface.bulkInsert('cloth_inventory', [
      { lot_id: 1, cloth_type: 'shirt_piece', quantity_available: 50, quantity_reserved: 0, low_stock_threshold: 10, created_at: now, updated_at: now },
      { lot_id: 2, cloth_type: 'pant_piece', quantity_available: 30, quantity_reserved: 0, low_stock_threshold: 8, created_at: now, updated_at: now },
      { lot_id: 3, cloth_type: 'shirt_piece', quantity_available: 20, quantity_reserved: 0, low_stock_threshold: 5, created_at: now, updated_at: now },
    ]);

    // Seed accessories
    await queryInterface.bulkInsert('accessories', [
      { name: 'White Button (Small)', category: 'fastener', unit: 'piece', quantity_available: 500, cost_per_unit: 2.50, low_stock_threshold: 50, supplier: 'Button World', created_at: now, updated_at: now },
      { name: 'Collar Strap', category: 'trim', unit: 'piece', quantity_available: 200, cost_per_unit: 15.00, low_stock_threshold: 30, supplier: 'Trim Masters', created_at: now, updated_at: now },
      { name: 'Metal Zipper 8"', category: 'fastener', unit: 'piece', quantity_available: 150, cost_per_unit: 12.00, low_stock_threshold: 20, supplier: 'YKK Distributors', created_at: now, updated_at: now },
      { name: 'White Thread', category: 'thread', unit: 'spool', quantity_available: 80, cost_per_unit: 35.00, low_stock_threshold: 15, supplier: 'Thread Co.', created_at: now, updated_at: now },
      { name: 'Lining Fabric', category: 'lining', unit: 'meter', quantity_available: 60, cost_per_unit: 45.00, low_stock_threshold: 10, supplier: 'Fabric House', created_at: now, updated_at: now },
      { name: 'Hook & Eye Set', category: 'fastener', unit: 'set', quantity_available: 300, cost_per_unit: 5.00, low_stock_threshold: 40, supplier: 'Button World', created_at: now, updated_at: now },
    ]);

    // Seed accessory templates
    await queryInterface.bulkInsert('accessory_templates', [
      { name: 'Standard Shirt Template', garment_type: 'Shirt', description: 'Default accessories for a standard shirt', is_active: true, created_at: now, updated_at: now },
      { name: 'Standard Pant Template', garment_type: 'Pant', description: 'Default accessories for a standard pant', is_active: true, created_at: now, updated_at: now },
      { name: 'Formal Suit Shirt', garment_type: 'Shirt', description: 'Accessories for formal suit shirt', is_active: true, created_at: now, updated_at: now },
    ]);

    // Seed template items
    await queryInterface.bulkInsert('accessory_template_items', [
      // Shirt template items
      { template_id: 1, accessory_id: 1, quantity_required: 8, created_at: now, updated_at: now },
      { template_id: 1, accessory_id: 2, quantity_required: 1, created_at: now, updated_at: now },
      { template_id: 1, accessory_id: 4, quantity_required: 1, created_at: now, updated_at: now },
      // Pant template items
      { template_id: 2, accessory_id: 3, quantity_required: 1, created_at: now, updated_at: now },
      { template_id: 2, accessory_id: 4, quantity_required: 1, created_at: now, updated_at: now },
      { template_id: 2, accessory_id: 6, quantity_required: 2, created_at: now, updated_at: now },
      // Formal shirt items
      { template_id: 3, accessory_id: 1, quantity_required: 10, created_at: now, updated_at: now },
      { template_id: 3, accessory_id: 2, quantity_required: 1, created_at: now, updated_at: now },
      { template_id: 3, accessory_id: 5, quantity_required: 0.5, created_at: now, updated_at: now },
      { template_id: 3, accessory_id: 4, quantity_required: 2, created_at: now, updated_at: now },
    ]);

    // Seed customers
    await queryInterface.bulkInsert('customers', [
      { name: 'Amit Sharma', phone: '9876543210', email: 'amit@example.com', address: 'Gandhi Nagar, Nagpur', measurements: JSON.stringify({ chest: 40, waist: 34, hips: 38, inseam: 30, shoulder: 17, sleeve: 25, neck: 15 }), created_at: now, updated_at: now },
      { name: 'Vijay Patel', phone: '9876543211', email: null, address: 'Sitabuldi, Nagpur', measurements: JSON.stringify({ chest: 42, waist: 36, hips: 40, inseam: 32, shoulder: 18, sleeve: 26, neck: 16 }), created_at: now, updated_at: now },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('accessory_template_items', null, {});
    await queryInterface.bulkDelete('accessory_templates', null, {});
    await queryInterface.bulkDelete('accessories', null, {});
    await queryInterface.bulkDelete('cloth_inventory', null, {});
    await queryInterface.bulkDelete('cloth_lots', null, {});
    await queryInterface.bulkDelete('customers', null, {});
    await queryInterface.bulkDelete('users', null, {});
  },
};
