const orderService = require('../services/order.service');
const db = require('../models');
const { success, created, paginated, notFound } = require('../utils/apiResponse');
const { getPagination, getPaginationMeta } = require('../utils/pagination');

exports.createOrder = async (req, res, next) => {
  try {
    const { items, ...orderData } = req.body;
    const order = await orderService.createOrder(orderData, items, req.user.id);
    return created(res, order, 'Order created successfully');
  } catch (err) { next(err); }
};

exports.getOrders = async (req, res, next) => {
  try {
    const result = await orderService.getOrders(req.query);
    return paginated(res, result.orders, result.pagination);
  } catch (err) { next(err); }
};

exports.getOrderById = async (req, res, next) => {
  try {
    const order = await orderService.getOrderById(req.params.id);
    return success(res, order);
  } catch (err) { next(err); }
};

exports.updateOrder = async (req, res, next) => {
  try {
    const order = await db.Order.findByPk(req.params.id);
    if (!order) return notFound(res, 'Order not found');
    await order.update(req.body);
    return success(res, order, 'Order updated');
  } catch (err) { next(err); }
};

exports.updateOrderStatus = async (req, res, next) => {
  try {
    const order = await orderService.updateOrderStatus(req.params.id, req.body.status, req.user.id);
    return success(res, order, 'Order status updated');
  } catch (err) { next(err); }
};

exports.addItemToOrder = async (req, res, next) => {
  try {
    const item = await orderService.addItemToOrder(req.params.id, req.body);
    return created(res, item, 'Item added to order');
  } catch (err) { next(err); }
};

// Customers
exports.getCustomers = async (req, res, next) => {
  try {
    const { page, limit, offset } = getPagination(req.query);
    const where = {};
    if (req.query.search) {
      const { Op } = require('sequelize');
      where[Op.or] = [
        { name: { [Op.like]: `%${req.query.search}%` } },
        { phone: { [Op.like]: `%${req.query.search}%` } },
      ];
    }
    const { count, rows } = await db.Customer.findAndCountAll({
      where, order: [['name', 'ASC']], limit, offset, distinct: true,
    });
    return paginated(res, rows, getPaginationMeta(count, page, limit));
  } catch (err) { next(err); }
};

exports.createCustomer = async (req, res, next) => {
  try {
    const customer = await db.Customer.create(req.body);
    return created(res, customer, 'Customer created');
  } catch (err) { next(err); }
};

exports.updateCustomer = async (req, res, next) => {
  try {
    const customer = await db.Customer.findByPk(req.params.id);
    if (!customer) return notFound(res, 'Customer not found');
    await customer.update(req.body);
    return success(res, customer, 'Customer updated');
  } catch (err) { next(err); }
};

exports.getCustomerById = async (req, res, next) => {
  try {
    const customer = await db.Customer.findOne({
      where: { id: req.params.id },
      include: [{ model: db.Order, as: 'orders', limit: 10, order: [['createdAt', 'DESC']] }],
    });
    if (!customer) return notFound(res);
    return success(res, customer);
  } catch (err) { next(err); }
};


// Get orders by inventory ID (for InventoryDetails page)
exports.getOrdersByInventoryId = async (req, res, next) => {
  try {
    const { inventoryId } = req.params;

    // Find all order items with this inventory
    const orderItems = await db.OrderItem.findAll({
      where: { inventoryId },
      include: [
        {
          model: db.Order,
          as: 'order',
          include: [
            { model: db.Customer, as: 'customer', attributes: ['id', 'name', 'phone'] }
          ]
        }
      ],
      order: [[{ model: db.Order, as: 'order' }, 'createdAt', 'DESC']]
    });

    // Group by order and aggregate cloth quantity
    const orderMap = new Map();

    for (const item of orderItems) {
      const orderId = item.order.id;
      if (!orderMap.has(orderId)) {
        orderMap.set(orderId, {
          orderId: item.order.id,
          orderNumber: item.order.orderNumber,
          status: item.order.status,
          customer: item.order.customer,
          totalClothUsed: 0,
          items: []
        });
      }
      const orderData = orderMap.get(orderId);
      orderData.totalClothUsed += parseFloat(item.clothQuantityUsed || 0);
      orderData.items.push({
        garmentType: item.garmentType,
        clothQuantityUsed: item.clothQuantityUsed,
        status: item.status
      });
    }

    const orders = Array.from(orderMap.values());
    return success(res, { orders, totalOrders: orders.length });
  } catch (err) { next(err); }
};
