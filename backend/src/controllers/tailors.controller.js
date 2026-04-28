const db = require('../models');
const costService = require('../services/cost.service');
const { success, created, notFound, paginated } = require('../utils/apiResponse');
const { getPagination, getPaginationMeta } = require('../utils/pagination');

exports.getTailors = async (req, res, next) => {
  try {
    const tailors = await db.User.findAll({
      where: { role: 'tailor', isActive: true },
      attributes: ['id', 'name', 'phone', 'email'],
    });
    return success(res, tailors);
  } catch (err) { next(err); }
};

exports.assignTailor = async (req, res, next) => {
  try {
    const { orderItemId, tailorId, laborCost, notes } = req.body;
    const t = await db.sequelize.transaction();

    try {
      const item = await db.OrderItem.findByPk(orderItemId, { transaction: t });
      if (!item) throw { statusCode: 404, message: 'Order item not found' };

      const tailor = await db.User.findOne({ where: { id: tailorId, role: 'tailor' }, transaction: t });
      if (!tailor) throw { statusCode: 404, message: 'Tailor not found' };

      // Check for existing active assignment
      const existing = await db.TailorAssignment.findOne({
        where: { orderItemId, isCompleted: false },
        transaction: t,
      });
      if (existing) throw { statusCode: 400, message: 'Item already has an active tailor assignment' };

      const assignment = await db.TailorAssignment.create({
        orderItemId, tailorId, laborCost, notes,
        assignedAt: new Date(),
      }, { transaction: t });

      // Update item status and labor cost
      await item.update({ status: 'in_progress', laborCost }, { transaction: t });
      await costService.recalculateOrderTotals(item.orderId, t);

      await t.commit();
      return created(res, assignment, 'Tailor assigned successfully');
    } catch (err) {
      await t.rollback();
      throw err;
    }
  } catch (err) { next(err); }
};

exports.completeAssignment = async (req, res, next) => {
  try {
    const assignment = await db.TailorAssignment.findByPk(req.params.id);
    if (!assignment) return notFound(res, 'Assignment not found');
    if (assignment.isCompleted) {
      return res.status(400).json({ success: false, message: 'Already marked as completed' });
    }

    // Tailors can only complete their own assignments
    if (req.user.role === 'tailor' && assignment.tailorId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    await assignment.update({ isCompleted: true, completedAt: new Date() });

    const item = await db.OrderItem.findByPk(assignment.orderItemId);
    await item.update({ status: 'done' });

    return success(res, assignment, 'Assignment marked as completed');
  } catch (err) { next(err); }
};

exports.getWorkload = async (req, res, next) => {
  try {
    const tailors = await db.User.findAll({
      where: { role: 'tailor', isActive: true },
      attributes: ['id', 'name', 'phone'],
    });

    const workload = await Promise.all(
      tailors.map(async (tailor) => {
        const [active, completed, totalEarned] = await Promise.all([
          db.TailorAssignment.count({ where: { tailorId: tailor.id, isCompleted: false } }),
          db.TailorAssignment.count({ where: { tailorId: tailor.id, isCompleted: true } }),
          db.TailorAssignment.sum('laborCost', { where: { tailorId: tailor.id } }),
        ]);
        return { tailor: { id: tailor.id, name: tailor.name, phone: tailor.phone }, active, completed, totalEarned: totalEarned || 0 };
      })
    );

    return success(res, workload);
  } catch (err) {
    console.error("🔥 REAL DB ERROR:");
    console.error(err.message);
    console.error(err.original);
    console.error(err.sql);
    next(err);
  }
};

exports.getMyAssignments = async (req, res, next) => {
  try {
    const { page, limit, offset } = getPagination(req.query);
    const tailorId = req.user.role === 'tailor' ? req.user.id : req.query.tailorId;
    const where = tailorId ? { tailorId } : {};
    if (req.query.completed !== undefined) where.isCompleted = req.query.completed === 'true';

    const { count, rows } = await db.TailorAssignment.findAndCountAll({
      where,
      include: [
        {
          model: db.OrderItem, as: 'orderItem',
          attributes: ['id', 'garmentType', 'clothQuantityUsed', 'clothCost', 'laborCost', 'totalCost', 'sellingPrice', 'status', 'description'],
          include: [
            { 
              model: db.Order, as: 'order', 
              attributes: ['id', 'orderNumber', 'status', 'dueDate', 'createdAt'],
              include: [
                { 
                  model: db.Customer, as: 'customer',
                  attributes: ['id', 'name', 'phone', 'address', 'email', 'measurements']
                }
              ]
            },
            {
              model: db.ClothInventory, as: 'inventory',
              attributes: ['id', 'clothType'],
              include: [{ model: db.ClothLot, as: 'lot', attributes: ['id', 'lotNumber', 'fabricType', 'color', 'unit', 'purchasePricePerUnit'] }]
            }
          ],
        },
        {
          model: db.User, as: 'tailor',
          attributes: ['id', 'name', 'phone', 'email'],
        },
      ],
      order: [['assignedAt', 'DESC']],
      limit, offset, distinct: true,
    });

    return paginated(res, rows, getPaginationMeta(count, page, limit));
  } catch (err) {
    console.error("🔥 REAL DB ERROR:");
    console.error(err.message);
    console.error(err.original);
    console.error(err.sql);
    next(err);
  }
};

exports.getTailorById = async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const tailor = await db.User.findOne({
      where: { id, role: 'tailor' },
      attributes: ['id', 'name', 'phone', 'email', 'isActive', 'settlementFrequency'],
    });
    
    if (!tailor) return notFound(res, 'Tailor not found');
    
    // Get all assignments for this tailor
    const assignments = await db.TailorAssignment.findAll({
      where: { tailorId: id },
      include: [
        {
          model: db.OrderItem, as: 'orderItem',
          include: [
            { 
              model: db.Order, as: 'order', 
              include: [
                { model: db.Customer, as: 'customer', attributes: ['name', 'phone'] }
              ],
              attributes: ['id', 'orderNumber', 'status']
            }
          ],
        },
      ],
      order: [['assignedAt', 'DESC']],
    });
    
    // Calculate stats
    const activeCount = assignments.filter(a => !a.isCompleted).length;
    const completedCount = assignments.filter(a => a.isCompleted).length;
    const totalEarned = assignments.reduce((sum, a) => sum + Number(a.laborCost || 0), 0);
    
    return success(res, {
      tailor,
      assignments,
      stats: {
        active: activeCount,
        completed: completedCount,
        totalEarned
      }
    });
  } catch (err) {
    console.error("🔥 REAL DB ERROR:");
    console.error(err.message);
    console.error(err.original);
    console.error(err.sql);
    next(err);
  }
};

// Get assignment by ID
exports.getAssignmentById = async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const assignment = await db.TailorAssignment.findByPk(id, {
      include: [
        {
          model: db.OrderItem, as: 'orderItem',
          attributes: ['id', 'garmentType', 'clothQuantityUsed', 'clothCost', 'laborCost', 'totalCost', 'sellingPrice', 'status', 'description', 'measurements'],
          include: [
            { 
              model: db.Order, as: 'order', 
              attributes: ['id', 'orderNumber', 'status', 'dueDate', 'createdAt'],
              include: [
                { 
                  model: db.Customer, as: 'customer',
                  attributes: ['id', 'name', 'phone', 'address', 'email', 'measurements']
                }
              ]
            },
            {
              model: db.ClothInventory, as: 'inventory',
              attributes: ['id', 'clothType'],
              include: [{ model: db.ClothLot, as: 'lot', attributes: ['id', 'lotNumber', 'fabricType', 'color', 'unit', 'purchasePricePerUnit'] }]
            }
          ],
        },
        {
          model: db.User, as: 'tailor',
          attributes: ['id', 'name', 'phone', 'email'],
        },
      ],
    });
    
    if (!assignment) return notFound(res, 'Assignment not found');
    
    return success(res, assignment);
  } catch (err) {
    console.error("🔥 REAL DB ERROR:");
    console.error(err.message);
    console.error(err.original);
    console.error(err.sql);
    next(err);
  }
};

exports.updateTailor = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, phone, email } = req.body;

    const tailor = await db.User.findOne({ where: { id, role: 'tailor' } });
    if (!tailor) return notFound(res, 'Tailor not found');

    const updateData = {};
    if (name) updateData.name = name;
    if (phone) updateData.phone = phone;
    if (email) updateData.email = email;

    await tailor.update(updateData);
    return success(res, tailor, 'Tailor updated successfully');
  } catch (err) { next(err); }
};
