const { Op } = require('sequelize');
const db = require('../models');

/**
 * Calculate cloth cost for an order item
 */
exports.calculateClothCost = (quantityUsed, pricePerUnit) => {
  return parseFloat(quantityUsed) * parseFloat(pricePerUnit);
};

/**
 * Calculate accessory cost from a template
 */
exports.calculateAccessoryCost = async (templateId, transaction) => {
  if (!templateId) return { cost: 0, breakdown: [] };

  const templateItems = await db.AccessoryTemplateItem.findAll({
    where: { templateId },
    include: [{ model: db.Accessory, as: 'accessory' }],
    transaction,
  });

  let cost = 0;
  const breakdown = [];

  for (const item of templateItems) {
    const itemCost = parseFloat(item.quantityRequired) * parseFloat(item.accessory.costPerUnit);
    cost += itemCost;
    breakdown.push({
      accessoryId: item.accessoryId,
      name: item.accessory.name,
      quantity: item.quantityRequired,
      costPerUnit: item.accessory.costPerUnit,
      totalCost: itemCost,
    });
  }

  return { cost, breakdown };
};

/**
 * Recalculate and update order totals after items change
 */
exports.recalculateOrderTotals = async (orderId, transaction) => {
  const items = await db.OrderItem.findAll({
    where: { orderId, deletedAt: null },
    transaction,
  });

  let totalSellingPrice = 0;
  let totalCost = 0;

  // Update each item's profit
  for (const item of items) {
    const itemCost =
      parseFloat(item.clothCost) +
      parseFloat(item.accessoryCost) +
      parseFloat(item.laborCost);
    const itemProfit = parseFloat(item.sellingPrice) - itemCost;

    await item.update({ totalCost: itemCost, profit: itemProfit }, { transaction });

    totalSellingPrice += parseFloat(item.sellingPrice);
    totalCost += itemCost;
  }

  const profit = totalSellingPrice - totalCost;
  const profitMargin =
    totalSellingPrice > 0 ? (profit / totalSellingPrice) * 100 : 0;

  await db.Order.update(
    {
      totalSellingPrice,
      totalCost,
      profit,
      profitMargin: parseFloat(profitMargin.toFixed(2)),
    },
    { where: { id: orderId }, transaction }
  );

  return { totalSellingPrice, totalCost, profit, profitMargin };
};

/**
 * Deduct accessory stock when template is applied
 */
exports.deductAccessoryStock = async (templateId, transaction) => {
  if (!templateId) return;

  const templateItems = await db.AccessoryTemplateItem.findAll({
    where: { templateId },
    include: [{ model: db.Accessory, as: 'accessory', lock: true }],
    transaction,
  });

  for (const item of templateItems) {
    const accessory = await db.Accessory.findOne({
      where: { id: item.accessoryId },
      lock: transaction.LOCK.UPDATE,
      transaction,
    });

    // Debug logging
    console.log('Accessory check:', {
      accessoryName: accessory?.name,
      quantityAvailable: accessory?.quantityAvailable,
      quantityRequired: item.quantityRequired,
      comparison: parseFloat(accessory?.quantityAvailable) < parseFloat(item.quantityRequired)
    });

    // Convert to numbers for proper comparison (DECIMAL fields are returned as strings)
    const availableQty = parseFloat(accessory?.quantityAvailable);
    const requiredQty = parseFloat(item.quantityRequired);

    if (!accessory || availableQty < requiredQty) {
      throw {
        statusCode: 400,
        message: `Insufficient accessory stock: ${accessory?.name || 'Unknown'}. Available: ${accessory?.quantityAvailable || 0}, Required: ${item.quantityRequired}`,
      };
    }

    await accessory.decrement('quantityAvailable', {
      by: parseFloat(item.quantityRequired),
      transaction,
    });
  }
};

/**
 * Restore accessory stock when item is cancelled
 */
exports.restoreAccessoryStock = async (templateId, transaction) => {
  if (!templateId) return;

  const templateItems = await db.AccessoryTemplateItem.findAll({
    where: { templateId },
    transaction,
  });

  for (const item of templateItems) {
    await db.Accessory.increment('quantityAvailable', {
      by: parseFloat(item.quantityRequired),
      where: { id: item.accessoryId },
      transaction,
    });
  }
};
