const db = require('../models');
const { success, created, paginated, notFound, badRequest } = require('../utils/apiResponse');
const { getPagination, getPaginationMeta } = require('../utils/pagination');
const { Op } = require('sequelize');

// Get all suppliers with pagination, search, and status filter
exports.getAllSuppliers = async (req, res, next) => {
  try {
    const { page, limit, offset } = getPagination(req.query);
    const where = {};

    // Search by name, phone, or email  
    if (req.query.search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${req.query.search}%` } },
        { phone: { [Op.like]: `%${req.query.search}%` } },
        { email: { [Op.like]: `%${req.query.search}%` } },
      ];
    }

    // Filter by status
    if (req.query.status) {
      where.status = req.query.status;
    }

    const { count, rows } = await db.Supplier.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      limit,
      offset,
      distinct: true,
    });

    return paginated(res, { suppliers: rows }, getPaginationMeta(count, page, limit));
  } catch (error) {
    next(error);
  }
};

// Create a new supplier
exports.createSupplier = async (req, res, next) => {
  try {
    const { name, phone, email, address, gstNumber, status } = req.body;



    const supplier = await db.Supplier.create({
      name,
      phone,
      email,
      address,
      gstNumber,
      status: status || 'active',
    });

    return created(res, { supplier }, 'Supplier created successfully');
  } catch (error) {
    next(error);
  }
};

// Get supplier by ID
exports.getSupplierById = async (req, res, next) => {
  try {
    const supplier = await db.Supplier.findByPk(req.params.id);

    if (!supplier) {
      return notFound(res, 'Supplier not found');
    }

    return success(res, supplier);
  } catch (error) {
    next(error);
  }
};

// Update supplier
exports.updateSupplier = async (req, res, next) => {
  try {
    const supplier = await db.Supplier.findByPk(req.params.id);

    if (!supplier) {
      return notFound(res, 'Supplier not found');
    }

    const { name, phone, email, address, gstNumber, status } = req.body;

    // Server-side validation
    if (!name || name.trim() === '') {
      return badRequest(res, 'Supplier name is required');
    }
    if (!phone || phone.trim() === '') {
      return badRequest(res, 'Phone number is required');
    }

    await supplier.update({
      name,
      phone,
      email,
      address,
      gstNumber,
      status,
    });

    return success(res, { supplier }, 'Supplier updated successfully');
  } catch (error) {
    next(error);
  }
};

// Delete supplier
exports.deleteSupplier = async (req, res, next) => {
  try {
    const supplier = await db.Supplier.findByPk(req.params.id);

    if (!supplier) {
      return notFound(res, 'Supplier not found');
    }

    await supplier.destroy();

    return success(res, {}, 'Supplier deleted successfully');
  } catch (error) {
    next(error);
  }
};