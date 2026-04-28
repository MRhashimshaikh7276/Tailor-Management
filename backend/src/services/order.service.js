const { Op } = require('sequelize');
const db = require('../models');
const costService = require('./cost.service');
const whatsappService = require('./whatsapp.service');
const { getPagination, getPaginationMeta } = require('../utils/pagination');

exports.createOrder = async (orderData, items, userId) => {
  const t = await db.sequelize.transaction();
  try {
    // Generate order number if not provided
    if (!orderData.orderNumber) {
      const prefix = 'ORD';
      const timestamp = Date.now().toString().slice(-6);
      const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
      orderData.orderNumber = `${prefix}-${timestamp}-${random}`;
    }

    // Create order
    const order = await db.Order.create(
      { ...orderData, createdBy: userId },
      { transaction: t }
    );

    for (const item of items) {
      // Lock inventory row
      const inventory = await db.ClothInventory.findOne({
        where: { id: item.inventoryId },
        include: [{ model: db.ClothLot, as: 'lot' }],
        lock: t.LOCK.UPDATE,
        transaction: t,
      });

      if (!inventory) throw { statusCode: 404, message: `Inventory #${item.inventoryId} not found` };

      const effectiveStock = parseFloat(inventory.quantityAvailable) - parseFloat(inventory.quantityReserved);
      if (effectiveStock < item.clothQuantityUsed) {
        throw {
          statusCode: 400,
          message: `Insufficient cloth stock. Available: ${effectiveStock.toFixed(2)}, Required: ${item.clothQuantityUsed}`,
        };
      }

      // Deduct cloth stock
      await inventory.decrement('quantityAvailable', {
        by: parseFloat(item.clothQuantityUsed),
        transaction: t,
      });

      // Calculate cloth cost
      const clothCost = costService.calculateClothCost(
        item.clothQuantityUsed,
        inventory.lot.purchasePricePerUnit
      );

      // Calculate and deduct accessory cost
      const { cost: accessoryCost } = await costService.calculateAccessoryCost(
        item.templateId,
        t
      );
      await costService.deductAccessoryStock(item.templateId, t);

      const totalCost = clothCost + accessoryCost;
      const profit = parseFloat(item.sellingPrice) - totalCost;

      // Create order item
      await db.OrderItem.create(
        {
          orderId: order.id,
          inventoryId: item.inventoryId,
          templateId: item.templateId || null,
          garmentType: item.garmentType,
          clothQuantityUsed: item.clothQuantityUsed,
          clothCost,
          accessoryCost,
          laborCost: 0,
          totalCost,
          sellingPrice: item.sellingPrice,
          profit,
          description: item.description || null,
          measurements: item.measurements || null,
        },
        { transaction: t }
      );
    }

    // Recalculate order totals
    await costService.recalculateOrderTotals(order.id, t);

    await t.commit();

    // Fetch order with customer data for WhatsApp notification
    const orderWithCustomer = await db.Order.findOne({
      where: { id: order.id },
      include: [{ model: db.Customer, as: 'customer' }],
    });

    // Send WhatsApp notification to customer (non-blocking)
    // Don't await - let it run in background
    whatsappService.sendOrderConfirmation(orderWithCustomer).catch(err => {
      console.error('Failed to send WhatsApp notification:', err);
    });

    return db.Order.findOne({
      where: { id: order.id },
      include: [
        { model: db.Customer, as: 'customer' },
        {
          model: db.OrderItem,
          as: 'items',
          include: [
            { model: db.ClothInventory, as: 'inventory', include: [{ model: db.ClothLot, as: 'lot' }] },
            { model: db.AccessoryTemplate, as: 'template' },
          ],
        },
      ],
    });
  } catch (err) {
    await t.rollback();
    throw err;
  }
};

exports.getOrders = async (query) => {
  const { page, limit, offset } = getPagination(query);
  const where = {};

  // allow comma-separated status values (e.g. "pending,stitching")
  if (query.status) {
    const parts = String(query.status).split(',').map(s => s.trim()).filter(Boolean);
    if (parts.length > 1) {
      where.status = { [Op.in]: parts };
    } else {
      where.status = parts[0];
    }
  }
  if (query.customerId) where.customerId = query.customerId;
  if (query.startDate && query.endDate) {
    where.createdAt = { [Op.between]: [new Date(query.startDate), new Date(query.endDate)] };
  }
    if (query.search) {
      where.orderNumber = { [Op.like]: `%${query.search}%` };
    }
    if (query.dueDateFrom && query.dueDateTo) {
      where.dueDate = { [Op.between]: [query.dueDateFrom, query.dueDateTo] };
    } else if (query.dueDateFrom) {
      where.dueDate = { [Op.gte]: query.dueDateFrom };
    } else if (query.dueDateTo) {
      where.dueDate = { [Op.lte]: query.dueDateTo };
    }

  const { count, rows } = await db.Order.findAndCountAll({
    where,
    include: [
      { model: db.Customer, as: 'customer', attributes: ['id', 'name', 'phone'] },
      {
        model: db.OrderItem, as: 'items',
        attributes: ['id', 'garmentType', 'status', 'sellingPrice', 'totalCost', 'profit'],
      },
    ],
    order: [['createdAt', 'DESC']],
    limit,
    offset,
    distinct: true,
  });

  return { orders: rows, pagination: getPaginationMeta(count, page, limit) };
};

exports.getOrderById = async (id) => {
  const order = await db.Order.findOne({
    where: { id },
    include: [
      { model: db.Customer, as: 'customer' },
      {
        model: db.OrderItem,
        as: 'items',
        include: [
          { model: db.ClothInventory, as: 'inventory', include: [{ model: db.ClothLot, as: 'lot' }] },
          { model: db.AccessoryTemplate, as: 'template', include: [{ model: db.AccessoryTemplateItem, as: 'items', include: [{ model: db.Accessory, as: 'accessory' }] }] },
          {
            model: db.TailorAssignment, as: 'assignments',
            include: [{ model: db.User, as: 'tailor', attributes: ['id', 'name', 'phone'] }],
          },
        ],
      },
      { model: db.User, as: 'creator', attributes: ['id', 'name'] },
    ],
  });

  if (!order) throw { statusCode: 404, message: 'Order not found' };
  return order;
};

exports.updateOrderStatus = async (id, status, userId) => {
  const order = await db.Order.findByPk(id);
  if (!order) throw { statusCode: 404, message: 'Order not found' };

  const updates = { status };
  if (status === 'delivered') updates.deliveredAt = new Date();

  await order.update(updates);
  return order;
};

exports.addItemToOrder = async (orderId, itemData) => {
  const t = await db.sequelize.transaction();
  try {
    const order = await db.Order.findByPk(orderId, { transaction: t });
    if (!order) throw { statusCode: 404, message: 'Order not found' };
    if (['delivered', 'cancelled'].includes(order.status)) {
      throw { statusCode: 400, message: 'Cannot add items to a delivered or cancelled order' };
    }

    const inventory = await db.ClothInventory.findOne({
      where: { id: itemData.inventoryId },
      include: [{ model: db.ClothLot, as: 'lot' }],
      lock: t.LOCK.UPDATE,
      transaction: t,
    });

    if (!inventory) throw { statusCode: 404, message: 'Inventory not found' };
    const effectiveStock = parseFloat(inventory.quantityAvailable) - parseFloat(inventory.quantityReserved);
    if (effectiveStock < itemData.clothQuantityUsed) {
      throw { statusCode: 400, message: `Insufficient stock. Available: ${effectiveStock}` };
    }

    await inventory.decrement('quantityAvailable', { by: parseFloat(itemData.clothQuantityUsed), transaction: t });

    const clothCost = costService.calculateClothCost(itemData.clothQuantityUsed, inventory.lot.purchasePricePerUnit);
    const { cost: accessoryCost } = await costService.calculateAccessoryCost(itemData.templateId, t);
    await costService.deductAccessoryStock(itemData.templateId, t);

    const totalCost = clothCost + accessoryCost;
    const profit = parseFloat(itemData.sellingPrice) - totalCost;

    const item = await db.OrderItem.create({
      orderId,
      inventoryId: itemData.inventoryId,
      templateId: itemData.templateId || null,
      garmentType: itemData.garmentType,
      clothQuantityUsed: itemData.clothQuantityUsed,
      clothCost,
      accessoryCost,
      laborCost: 0,
      totalCost,
      sellingPrice: itemData.sellingPrice,
      profit,
      description: itemData.description || null,
      measurements: itemData.measurements || null,
    }, { transaction: t });

    await costService.recalculateOrderTotals(orderId, t);
    await t.commit();
    return item;
  } catch (err) {
    await t.rollback();
    throw err;
  }
};
