const { Op, fn, col, literal } = require('sequelize');
const db = require('../models');
const { format } = require('date-fns');

// Get all tailors for filter dropdown
exports.getAllTailors = async () => {
  const tailors = await db.User.findAll({
    where: { role: 'tailor', isActive: true },
    attributes: ['id', 'name', 'phone'],
    order: [['name', 'ASC']],
  });
  return tailors;
};

// Get all cloth lots for filter dropdown
exports.getAllLots = async () => {
  const lots = await db.ClothLot.findAll({
    attributes: ['id', 'lotNumber', 'fabricType', 'color', 'purchasedAt'],
    order: [['purchasedAt', 'DESC']],
  });
  return lots;
};

exports.getDashboard = async () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);

  const [
    activeOrders,
    todayDeliveries,
    monthlyRevenue,
    monthlyProfit,
    pendingItems,
    totalCustomers,
    lowStockCount,
    recentOrders,
  ] = await Promise.all([
    db.Order.count({ where: { status: { [Op.notIn]: ['delivered', 'cancelled'] } } }),
    db.Order.count({ where: { dueDate: { [Op.between]: [today, tomorrow] } } }),
    db.Order.sum('totalSellingPrice', {
      where: { status: 'delivered', deliveredAt: { [Op.between]: [monthStart, monthEnd] } },
    }),
    db.Order.sum('profit', {
      where: { status: 'delivered', deliveredAt: { [Op.between]: [monthStart, monthEnd] } },
    }),
    db.OrderItem.count({ where: { status: { [Op.notIn]: ['done', 'cancelled'] } } }),
    db.Customer.count(),
    db.ClothInventory.count({
      where: literal('quantity_available <= low_stock_threshold'),
    }),
    db.Order.findAll({
      limit: 5,
      order: [['createdAt', 'DESC']],
      include: [{ model: db.Customer, as: 'customer', attributes: ['name', 'phone'] }],
      attributes: ['id', 'orderNumber', 'status', 'totalSellingPrice', 'dueDate', 'createdAt'],
    }),
  ]);

  // Order status distribution
  const ordersByStatus = await db.Order.findAll({
    attributes: ['status', [fn('COUNT', col('id')), 'count']],
    group: ['status'],
    raw: true,
  });

  return {
    activeOrders,
    todayDeliveries,
    monthlyRevenue: monthlyRevenue || 0,
    monthlyProfit: monthlyProfit || 0,
    pendingItems,
    totalCustomers,
    lowStockCount,
    recentOrders,
    ordersByStatus,
  };
};

exports.getProfitLoss = async (startDate, endDate) => {
  const start = new Date(startDate);
  start.setHours(0, 0, 0, 0);
  
  const end = new Date(endDate);
  end.setHours(23, 59, 59, 999);

  const daily = await db.Order.findAll({
    where: {
      status: 'delivered',
      deliveredAt: { [Op.between]: [start, end] },
    },
    attributes: [
      [fn('DATE', col('delivered_at')), 'date'],
      [fn('COUNT', col('id')), 'orderCount'],
      [fn('SUM', col('total_selling_price')), 'revenue'],
      [fn('SUM', col('total_cost')), 'cost'],
      [fn('SUM', col('profit')), 'profit'],
    ],
    group: [fn('DATE', col('delivered_at'))],
    order: [[literal('date'), 'ASC']],
    raw: true,
  });

  const totals = await db.Order.findOne({
    where: {
      status: 'delivered',
      deliveredAt: { [Op.between]: [start, end] },
    },
    attributes: [
      [fn('COUNT', col('id')), 'totalOrders'],
      [fn('SUM', col('total_selling_price')), 'totalRevenue'],
      [fn('SUM', col('total_cost')), 'totalCost'],
      [fn('SUM', col('profit')), 'totalProfit'],
    ],
    raw: true,
  });

  // If no delivered orders, try with createdAt for demo purposes
  if (!totals.totalOrders) {
    const altDaily = await db.Order.findAll({
      where: {
        createdAt: { [Op.between]: [start, end] },
      },
      attributes: [
        [fn('DATE', col('created_at')), 'date'],
        [fn('COUNT', col('id')), 'orderCount'],
        [fn('SUM', col('total_selling_price')), 'revenue'],
        [fn('SUM', col('total_cost')), 'cost'],
        [fn('SUM', col('profit')), 'profit'],
      ],
      group: [fn('DATE', col('created_at'))],
      order: [[literal('date'), 'ASC']],
      raw: true,
    });

    const altTotals = await db.Order.findOne({
      where: {
        createdAt: { [Op.between]: [start, end] },
      },
      attributes: [
        [fn('COUNT', col('id')), 'totalOrders'],
        [fn('SUM', col('total_selling_price')), 'totalRevenue'],
        [fn('SUM', col('total_cost')), 'totalCost'],
        [fn('SUM', col('profit')), 'totalProfit'],
      ],
      raw: true,
    });

    return { daily: altDaily, totals: altTotals };
  }

  return { daily, totals };
};

exports.getTailorPerformance = async (startDate, endDate, tailorId, year, month) => {
  const where = {};
  
  // Handle year and month filter
  if (year && month) {
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0, 23, 59, 59);
    where.assignedAt = { [Op.between]: [start, end] };
  } else if (startDate && endDate) {
    where.assignedAt = { [Op.between]: [new Date(startDate), new Date(endDate)] };
  }
  if (tailorId) {
    where.tailorId = tailorId;
  }

  const performance = await db.TailorAssignment.findAll({
    where,
    attributes: [
      'tailorId',
      [fn('COUNT', col('TailorAssignment.id')), 'totalAssignments'],
      [fn('SUM', col('is_completed')), 'completedCount'],
      [fn('SUM', col('labor_cost')), 'totalEarned'],
      [fn('AVG', literal('TIMESTAMPDIFF(HOUR, assigned_at, completed_at)')), 'avgCompletionHours'],
    ],
    include: [{ model: db.User, as: 'tailor', attributes: ['id', 'name', 'phone'] }],
    group: ['tailorId', 'tailor.id', 'tailor.name', 'tailor.phone'],
    raw: true,
    nest: true,
  });

  return performance;
};

exports.getInventoryReport = async (startDate, endDate, lotId) => {
  // Cloth inventory where clause
  const clothWhere = {};
  if (startDate && endDate) {
    clothWhere.createdAt = { [Op.between]: [new Date(startDate), new Date(endDate)] };
  }
  if (lotId) {
    clothWhere.lotId = lotId;
  }

  // Accessory where clause (no lotId)
  const accessoryWhere = {};
  if (startDate && endDate) {
    accessoryWhere.createdAt = { [Op.between]: [new Date(startDate), new Date(endDate)] };
  }

  const cloth = await db.ClothInventory.findAll({
    where: clothWhere,
    include: [{ model: db.ClothLot, as: 'lot' }],
    order: [['quantityAvailable', 'ASC']],
  });

  // Get all lots for dropdown
  const allLots = await db.ClothLot.findAll({
    attributes: ['id', 'lotNumber', 'fabricType', 'color', 'purchasedAt'],
    order: [['purchasedAt', 'DESC']],
  });

  const accessories = await db.Accessory.findAll({
    where: accessoryWhere,
    order: [['quantityAvailable', 'ASC']],
  });

  const clothValue = cloth.reduce((acc, inv) => {
    return acc + parseFloat(inv.quantityAvailable) * parseFloat(inv.lot?.purchasePricePerUnit || 0);
  }, 0);

  const accessoryValue = accessories.reduce((acc, acc2) => {
    return acc + parseFloat(acc2.quantityAvailable) * parseFloat(acc2.costPerUnit);
  }, 0);

  return { cloth, accessories, clothValue, accessoryValue, totalValue: clothValue + accessoryValue, allLots };
};

// Get orders by lot with date range filter
exports.getOrdersByLot = async (lotId, startDate, endDate) => {
  if (!lotId) {
    throw new Error('lotId is required');
  }

  // Get the lot details
  const lot = await db.ClothLot.findByPk(lotId);
  if (!lot) {
    throw new Error('Lot not found');
  }

  // Get all inventory items for this lot
  const inventoryItems = await db.ClothInventory.findAll({
    where: { lotId },
    attributes: ['id'],
  });
  const inventoryIds = inventoryItems.map(inv => inv.id);

  // Get all order items that use cloth from this lot
  const orderItems = await db.OrderItem.findAll({
    where: {
      inventoryId: { [Op.in]: inventoryIds },
    },
    attributes: ['orderId'],
    group: ['orderId'],
    raw: true,
  });
  const orderIds = orderItems.map(oi => oi.orderId);

  // Build date filter for date range
  let dateFilter = {};
  if (startDate && endDate) {
    dateFilter = {
      createdAt: { [Op.between]: [new Date(startDate), new Date(endDate + ' 23:59:59')] }
    };
  } else if (startDate) {
    dateFilter = {
      createdAt: { [Op.gte]: new Date(startDate) }
    };
  } else if (endDate) {
    dateFilter = {
      createdAt: { [Op.lte]: new Date(endDate + ' 23:59:59') }
    };
  }

  // Get total orders count (with date filter if applied)
  const countWhere = {
    id: { [Op.in]: orderIds },
    ...dateFilter,
  };
  const totalOrders = await db.Order.count({ where: countWhere });

  // Get monthly breakdown of orders (with date filter)
  const monthlyData = await db.Order.findAll({
    where: {
      id: { [Op.in]: orderIds },
      ...dateFilter,
    },
    attributes: [
      [fn('DATE_FORMAT', col('created_at'), '%Y-%m'), 'month'],
      [fn('COUNT', col('id')), 'orderCount'],
      [fn('SUM', col('total_selling_price')), 'revenue'],
      [fn('SUM', col('profit')), 'profit'],
    ],
    group: [fn('DATE_FORMAT', col('created_at'), '%Y-%m')],
    order: [[literal('month'), 'ASC']],
    raw: true,
  });

  // Get order details (with date filter if applied)
  const orders = await db.Order.findAll({
    where: {
      id: { [Op.in]: orderIds },
      ...dateFilter,
    },
    include: [
      { model: db.Customer, as: 'customer', attributes: ['id', 'name', 'phone'] },
    ],
    order: [['createdAt', 'DESC']],
    limit: 50,
  });

  // Calculate totals (with date filter if applied)
  const totals = await db.Order.findOne({
    where: countWhere,
    attributes: [
      [fn('COUNT', col('id')), 'totalOrders'],
      [fn('SUM', col('total_selling_price')), 'totalRevenue'],
      [fn('SUM', col('profit')), 'totalProfit'],
    ],
    raw: true,
  });

  return {
    lot,
    totalOrders: totalOrders || 0,
    monthlyData,
    orders,
    totals: {
      totalOrders: parseInt(totals?.totalOrders) || 0,
      totalRevenue: parseFloat(totals?.totalRevenue) || 0,
      totalProfit: parseFloat(totals?.totalProfit) || 0,
    },
  };
};

// Get monthly profit report 
exports.getMonthlyProfit = async (year, month) => {
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0, 23, 59, 59);

  // Get all orders in this month (any status)
  const orders = await db.Order.findAll({
    where: {
      createdAt: { [Op.between]: [startDate, endDate] },
    },
    attributes: ['id', 'orderNumber', 'totalCost', 'totalSellingPrice', 'profit', 'status', 'createdAt'],
    include: [
      { model: db.Customer, as: 'customer', attributes: ['id', 'name', 'phone'] },
    ],
    order: [['createdAt', 'DESC']],
    raw: false,
  });

  // Get order IDs for this month
  const orderIds = orders.map(o => o.id);

  // Get all order items for these orders
  const orderItems = await db.OrderItem.findAll({
    where: {
      orderId: { [Op.in]: orderIds },
    },
    include: [
      {
        model: db.ClothInventory,
        as: 'inventory',
        attributes: ['id', 'clothType', 'lotId'],
        include: [
          { model: db.ClothLot, as: 'lot', attributes: ['id', 'lotNumber', 'fabricType', 'color', 'purchasePricePerUnit'] },
        ],
      },
    ],
  });

  // Group by lot
  const lotMap = {};
  for (const item of orderItems) {
    const lotId = item.inventory?.lot?.id;
    if (lotId) {
      if (!lotMap[lotId]) {
        lotMap[lotId] = {
          lot: {
            id: item.inventory.lot.id,
            lotNumber: item.inventory.lot.lotNumber,
            fabricType: item.inventory.lot.fabricType,
            color: item.inventory.lot.color,
            purchasePricePerUnit: item.inventory.lot.purchasePricePerUnit,
          },
          totalQuantity: 0,
          totalCost: 0,
          totalRevenue: 0,
          totalProfit: 0,
          orderCount: new Set(),
        };
      }
      lotMap[lotId].totalQuantity += parseFloat(item.clothQuantityUsed || 0);
      lotMap[lotId].totalCost += parseFloat(item.clothCost || 0);
      lotMap[lotId].totalRevenue += parseFloat(item.sellingPrice || 0);
      lotMap[lotId].totalProfit += parseFloat(item.profit || 0);
      lotMap[lotId].orderCount.add(item.orderId);
    }
  }

  const lotBreakdown = Object.values(lotMap).map(l => ({
    lot: l.lot,
    totalQuantity: l.totalQuantity,
    totalCost: l.totalCost,
    totalRevenue: l.totalRevenue,
    totalProfit: l.totalProfit,
    orderCount: l.orderCount.size,
  }));

  // Calculate totals
  const totals = orders.reduce((acc, order) => {
    acc.totalCost += parseFloat(order.totalCost || 0);
    acc.totalRevenue += parseFloat(order.totalSellingPrice || 0);
    acc.totalProfit += parseFloat(order.profit || 0);
    return acc;
  }, { totalCost: 0, totalRevenue: 0, totalProfit: 0 });

  const monthName = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][month - 1];

  return {
    year: parseInt(year),
    month: parseInt(month),
    monthName,
    totalOrders: orders.length,
    totals,
    orders: orders.map(o => ({
      id: o.id,
      orderNumber: o.orderNumber,
      customer: o.customer,
      totalCost: o.totalCost,
      totalSellingPrice: o.totalSellingPrice,
      profit: o.profit,
      status: o.status,
      createdAt: o.createdAt,
    })),
    lotBreakdown,
  };
};

// Get profit by date range (supports custom date range and periods)
exports.getProfitByDateRange = async (startDate, endDate) => {
  const start = new Date(startDate);
  start.setHours(0, 0, 0, 0);
  
  const end = new Date(endDate);
  end.setHours(23, 59, 59, 999);

  console.log('Profit Report - Date Range:', { start: start.toISOString(), end: end.toISOString() });

  // Show all orders (any status) within the date range
  const orders = await db.Order.findAll({
    where: {
      createdAt: { [Op.between]: [start, end] },
    },
    attributes: ['id', 'orderNumber', 'totalCost', 'totalSellingPrice', 'profit', 'status', 'createdAt', 'deliveredAt'],
    include: [
      { model: db.Customer, as: 'customer', attributes: ['id', 'name', 'phone'] },
    ],
    order: [['createdAt', 'DESC']],
    raw: false,
  });

  console.log('Profit Report - Orders found:', orders.length);

  const orderIds = orders.map(o => o.id);

  const orderItems = await db.OrderItem.findAll({
    where: {
      orderId: { [Op.in]: orderIds },
    },
    include: [
      {
        model: db.ClothInventory,
        as: 'inventory',
        attributes: ['id', 'clothType', 'lotId'],
        include: [
          { model: db.ClothLot, as: 'lot', attributes: ['id', 'lotNumber', 'fabricType', 'color', 'purchasePricePerUnit'] },
        ],
      },
    ],
  });

  console.log('Profit Report - Order items found:', orderItems.length);
  if (orderItems.length > 0) {
    console.log('Profit Report - Sample order item:', JSON.stringify(orderItems[0].toJSON(), null, 2));
  }

  const lotMap = {};
  for (const item of orderItems) {
    const lotId = item.inventory?.lot?.id;
    if (lotId) {
      if (!lotMap[lotId]) {
        lotMap[lotId] = {
          lot: {
            id: item.inventory.lot.id,
            lotNumber: item.inventory.lot.lotNumber,
            fabricType: item.inventory.lot.fabricType,
            color: item.inventory.lot.color,
            purchasePricePerUnit: item.inventory.lot.purchasePricePerUnit,
          },
          totalQuantity: 0,
          totalCost: 0,
          totalRevenue: 0,
          totalProfit: 0,
          orderCount: new Set(),
        };
      }
      lotMap[lotId].totalQuantity += parseFloat(item.clothQuantityUsed || 0);
      lotMap[lotId].totalCost += parseFloat(item.clothCost || 0);
      lotMap[lotId].totalRevenue += parseFloat(item.sellingPrice || 0);
      lotMap[lotId].totalProfit += parseFloat(item.profit || 0);
      lotMap[lotId].orderCount.add(item.orderId);
    }
  }

  const lotBreakdown = Object.values(lotMap).map(l => ({
    lot: l.lot,
    totalQuantity: l.totalQuantity,
    totalCost: l.totalCost,
    totalRevenue: l.totalRevenue,
    totalProfit: l.totalProfit,
    orderCount: l.orderCount.size,
  }));

  const totals = orders.reduce((acc, order) => {
    acc.totalCost += parseFloat(order.totalCost || 0);
    acc.totalRevenue += parseFloat(order.totalSellingPrice || 0);
    acc.totalProfit += parseFloat(order.profit || 0);
    return acc;
  }, { totalCost: 0, totalRevenue: 0, totalProfit: 0 });

  const startMonth = startDate.getMonth();
  const startYear = startDate.getFullYear();
  const endMonth = endDate.getMonth();
  const endYear = endDate.getFullYear();
  let periodLabel = '';
  
  if (startYear === endYear && startMonth === endMonth) {
    periodLabel = `${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][startMonth]} ${startYear}`;
  } else {
    periodLabel = `${format(startDate, 'dd MMM yyyy')} - ${format(endDate, 'dd MMM yyyy')}`;
  }

  return {
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
    periodLabel,
    totalOrders: orders.length,
    totals,
    orders: orders.map(o => ({
      id: o.id,
      orderNumber: o.orderNumber,
      customer: o.customer,
      totalCost: o.totalCost,
      totalSellingPrice: o.totalSellingPrice,
      profit: o.profit,
      status: o.status,
      createdAt: o.createdAt,
    })),
    lotBreakdown,
  };
};
