const { Op } = require('sequelize');
const db = require('../models');
const { getPagination, getPaginationMeta } = require('../utils/pagination');

exports.getLots = async (query) => {
  const { page, limit, offset } = getPagination(query);
  const where = {};
  if (query.search) {
    where[Op.or] = [
      { lotNumber: { [Op.like]: `%${query.search}%` } },
      { fabricType: { [Op.like]: `%${query.search}%` } },
      { color: { [Op.like]: `%${query.search}%` } },
    ];
  }

  const { count, rows } = await db.ClothLot.findAndCountAll({
    where,
    include: [{ model: db.ClothInventory, as: 'inventory' }],
    order: [['createdAt', 'DESC']],
    limit, offset, distinct: true,
  });

  return { lots: rows, pagination: getPaginationMeta(count, page, limit) };
};

exports.createLot = async (lotData, inventoryData) => {
  const t = await db.sequelize.transaction();
  try {
    const lot = await db.ClothLot.create(lotData, { transaction: t });
    const inventory = await db.ClothInventory.create(
      { ...inventoryData, lotId: lot.id },
      { transaction: t }
    );
    await t.commit();
    return { lot, inventory };
  } catch (err) {
    await t.rollback();
    throw err;
  }
};

exports.getInventory = async (query) => {
  const { page, limit, offset } = getPagination(query);
  const where = {};
  if (query.clothType) where.clothType = query.clothType;
  if (query.lowStock === 'true') {
    where[Op.and] = [
      db.sequelize.literal('quantity_available <= low_stock_threshold'),
    ];
  }

  const { count, rows } = await db.ClothInventory.findAndCountAll({
    where,
    include: [{ model: db.ClothLot, as: 'lot' }],
    order: [['createdAt', 'DESC']],
    limit, offset, distinct: true,
  });

  return { inventory: rows, pagination: getPaginationMeta(count, page, limit) };
};

exports.adjustStock = async (inventoryId, adjustData, userId) => {
  const t = await db.sequelize.transaction();
  try {
    const inventory = await db.ClothInventory.findOne({
      where: { id: inventoryId },
      lock: t.LOCK.UPDATE,
      transaction: t,
    });

    if (!inventory) throw { statusCode: 404, message: 'Inventory not found' };

    const quantityBefore = parseFloat(inventory.quantityAvailable);
    let quantityAfter;

    if (adjustData.type === 'add') {
      quantityAfter = quantityBefore + parseFloat(adjustData.quantity);
    } else if (adjustData.type === 'subtract') {
      quantityAfter = quantityBefore - parseFloat(adjustData.quantity);
      if (quantityAfter < 0) throw { statusCode: 400, message: 'Stock cannot go below zero' };
    } else {
      // correction
      quantityAfter = parseFloat(adjustData.quantity);
    }

    await inventory.update({ quantityAvailable: quantityAfter }, { transaction: t });

    const adjustment = await db.StockAdjustment.create({
      inventoryId,
      adjustedBy: userId,
      type: adjustData.type,
      quantity: adjustData.quantity,
      quantityBefore,
      quantityAfter,
      reason: adjustData.reason,
    }, { transaction: t });

    await t.commit();
    return { inventory, adjustment };
  } catch (err) {
    await t.rollback();
    throw err;
  }
};

exports.getLowStockAlerts = async () => {
  const clothLow = await db.ClothInventory.findAll({
    where: db.sequelize.literal('quantity_available <= low_stock_threshold'),
    include: [{ model: db.ClothLot, as: 'lot' }],
  });

  const accessoryLow = await db.Accessory.findAll({
    where: db.sequelize.literal('quantity_available <= low_stock_threshold'),
  });

  return { cloth: clothLow, accessories: accessoryLow };
};
