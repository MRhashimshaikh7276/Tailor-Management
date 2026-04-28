const inventoryService = require('../services/inventory.service');
const db = require('../models');
const { success, created, paginated, notFound, badRequest } = require('../utils/apiResponse');
const { getPagination, getPaginationMeta } = require('../utils/pagination');

exports.getLots = async (req, res, next) => {
  try {
    const result = await inventoryService.getLots(req.query);
    return paginated(res, result.lots, result.pagination, 'Lots fetched');
  } catch (err) { next(err); }
};

exports.createLot = async (req, res, next) => {
  try {
    const { lot: lotData, inventory: inventoryData } = req.body;

    // Server-side validation for supplier phone (similar to SupplierModal)
    if (lotData.supplier && !lotData.supplierPhone) {
      return badRequest(res, 'Supplier phone number is required when supplier is selected');
    }

    // Validate phone number format if provided
    if (lotData.supplierPhone) {
      const phoneRegex = /^[0-9]{10}$/;
      const cleanedPhone = lotData.supplierPhone.replace(/\s/g, '');
      if (!phoneRegex.test(cleanedPhone)) {
        return badRequest(res, 'Please enter a valid 10-digit phone number');
      }
    }

    const result = await inventoryService.createLot(lotData, inventoryData);
    return created(res, result, 'Lot created successfully');
  } catch (err) { next(err); }
};

exports.getLotById = async (req, res, next) => {
  try {
    const lot = await db.ClothLot.findOne({
      where: { id: req.params.id },
      include: [{ model: db.ClothInventory, as: 'inventory' }],
    });
    if (!lot) return notFound(res, 'Lot not found');
    return success(res, lot);
  } catch (err) { next(err); }
};

exports.updateLot = async (req, res, next) => {
  try {
    const lot = await db.ClothLot.findByPk(req.params.id);
    if (!lot) return notFound(res, 'Lot not found');

    // Server-side validation for supplier phone (similar to SupplierModal)
    if (req.body.supplier && !req.body.supplierPhone) {
      return badRequest(res, 'Supplier phone number is required when supplier is selected');
    }

    // Validate phone number format if provided
    if (req.body.supplierPhone) {
      const phoneRegex = /^[0-9]{10}$/;
      const cleanedPhone = req.body.supplierPhone.replace(/\s/g, '');
      if (!phoneRegex.test(cleanedPhone)) {
        return badRequest(res, 'Please enter a valid 10-digit phone number');
      }
    }

    await lot.update(req.body);
    return success(res, lot, 'Lot updated');
  } catch (err) { next(err); }
};

exports.getInventory = async (req, res, next) => {
  try {
    const result = await inventoryService.getInventory(req.query);
    return paginated(res, result.inventory, result.pagination);
  } catch (err) { next(err); }
};

exports.adjustStock = async (req, res, next) => {
  try {
    const result = await inventoryService.adjustStock(req.params.id, req.body, req.user.id);
    return success(res, result, 'Stock adjusted successfully');
  } catch (err) { next(err); }
};

exports.getLowStockAlerts = async (req, res, next) => {
  try {
    const alerts = await inventoryService.getLowStockAlerts();
    return success(res, alerts, 'Low stock alerts fetched');
  } catch (err) { next(err); }
};

exports.getAdjustmentHistory = async (req, res, next) => {
  try {
    const { page, limit, offset } = getPagination(req.query);
    const { count, rows } = await db.StockAdjustment.findAndCountAll({
      where: { inventoryId: req.params.id },
      include: [{ model: db.User, as: 'adjustedByUser', attributes: ['id', 'name'] }],
      order: [['createdAt', 'DESC']],
      limit, offset,
    });
    return paginated(res, rows, getPaginationMeta(count, page, limit));
  } catch (err) { next(err); }
};

exports.getInventoryById = async (req, res, next) => {
  try {
    const inventory = await db.ClothInventory.findByPk(req.params.id, {
      include: [{ model: db.ClothLot, as: 'lot' }],
    });
    if (!inventory) return notFound(res, 'Inventory not found');
    return success(res, inventory);
  } catch (err) { next(err); }
};
