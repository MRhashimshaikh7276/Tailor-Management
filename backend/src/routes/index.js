const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');

// Controllers
const authCtrl = require('../controllers/auth.controller');
const inventoryCtrl = require('../controllers/inventory.controller');
const ordersCtrl = require('../controllers/orders.controller');
const tailorsCtrl = require('../controllers/tailors.controller');
const tailorHistoryCtrl = require('../controllers/tailorHistory.controller');
const reportsCtrl = require('../controllers/reports.controller');
const accessoriesCtrl = require('../controllers/accessories.controller');
const usersCtrl = require('../controllers/users.controller');
const suppliersCtrl = require('../controllers/supplier.controller');
const settingsCtrl = require('../controllers/GeneralSettings.controller');  
// ─── AUTH ────────────────────────────────────────────────────
router.post('/auth/login', authCtrl.login);
router.post('/auth/refresh', authCtrl.refresh);
router.post('/auth/logout', authenticate, authCtrl.logout);
router.get('/auth/me', authenticate, authCtrl.me);
router.put('/auth/change-password', authenticate, authCtrl.changePassword);

// ─── USERS ───────────────────────────────────────────────────
router.get('/users', authenticate, authorize('admin'), usersCtrl.getUsers);
router.post('/users', authenticate, authorize('admin'), usersCtrl.createUser);
router.put('/users/:id', authenticate, authorize('admin'), usersCtrl.updateUser);
router.delete('/users/:id', authenticate, authorize('admin'), usersCtrl.deleteUser);

// ─── INVENTORY - LOTS ────────────────────────────────────────
router.get('/inventory/lots', authenticate, authorize('admin', 'manager', 'staff'), inventoryCtrl.getLots);
router.post('/inventory/lots', authenticate, authorize('admin', 'manager'), inventoryCtrl.createLot);
router.get('/inventory/lots/:id', authenticate, inventoryCtrl.getLotById);
router.put('/inventory/lots/:id', authenticate, authorize('admin', 'manager'), inventoryCtrl.updateLot);


// ─── INVENTORY ───────────────────────────────────────────────
router.get('/inventory', authenticate, inventoryCtrl.getInventory);
router.get('/inventory/low-stock', authenticate, inventoryCtrl.getLowStockAlerts);
router.get('/inventory/:id', authenticate, inventoryCtrl.getInventoryById);
router.post('/inventory/:id/adjust', authenticate, authorize('admin', 'manager', 'staff'), inventoryCtrl.adjustStock);
router.get('/inventory/:id/history', authenticate, authorize('admin', 'manager'), inventoryCtrl.getAdjustmentHistory);

// ─── ACCESSORIES ─────────────────────────────────────────────
router.get('/accessories', authenticate, accessoriesCtrl.getAccessories);
router.get('/accessories/templates', authenticate, accessoriesCtrl.getTemplates);
router.post('/accessories/templates', authenticate, authorize('admin', 'manager'), accessoriesCtrl.createTemplate);
router.put('/accessories/templates/:id', authenticate, authorize('admin', 'manager'), accessoriesCtrl.updateTemplate);
router.get('/accessories/:id', authenticate, accessoriesCtrl.getAccessoryById);
router.post('/accessories', authenticate, authorize('admin', 'manager'), accessoriesCtrl.createAccessory);
router.put('/accessories/:id', authenticate, authorize('admin', 'manager'), accessoriesCtrl.updateAccessory);
router.post('/accessories/:id/restock', authenticate, authorize('admin', 'manager', 'staff'), accessoriesCtrl.restockAccessory);

// ─── CUSTOMERS ───────────────────────────────────────────────
router.get('/customers', authenticate, ordersCtrl.getCustomers);
router.post('/customers', authenticate, ordersCtrl.createCustomer);
router.get('/customers/:id', authenticate, ordersCtrl.getCustomerById);
router.put('/customers/:id', authenticate, ordersCtrl.updateCustomer);

// ─── ORDERS ──────────────────────────────────────────────────
router.get('/orders', authenticate, ordersCtrl.getOrders);
router.get('/orders/inventory/:inventoryId', authenticate, ordersCtrl.getOrdersByInventoryId);
router.post('/orders', authenticate, authorize('admin', 'manager', 'staff'), ordersCtrl.createOrder);
router.get('/orders/:id', authenticate, ordersCtrl.getOrderById);
router.patch('/orders/:id', authenticate, authorize('admin', 'manager', 'staff'), ordersCtrl.updateOrder);
router.patch('/orders/:id/status', authenticate, authorize('admin', 'manager', 'staff'), ordersCtrl.updateOrderStatus);
router.post('/orders/:id/items', authenticate, authorize('admin', 'manager', 'staff'), ordersCtrl.addItemToOrder);

// ─── TAILORS ─────────────────────────────────────────────────
router.get('/tailors', authenticate, tailorsCtrl.getTailors);
// workload report is used by administrators/managers and also
// by staff when they open the Tailors tab in the UI.  expand the
// authorization so staff users don’t receive a 403.
router.get('/tailors/workload', authenticate, authorize('admin', 'manager', 'staff'), tailorsCtrl.getWorkload);
router.get('/tailors/assignments', authenticate, tailorsCtrl.getMyAssignments);
router.get('/tailors/assignments/:id', authenticate, tailorsCtrl.getAssignmentById);
router.get('/tailors/:id', authenticate, tailorsCtrl.getTailorById);
router.post('/tailors/assign', authenticate, authorize('admin', 'manager', 'staff'), tailorsCtrl.assignTailor);
router.patch('/tailors/assignments/:id/complete', authenticate, tailorsCtrl.completeAssignment);
router.patch('/tailors/:id', authenticate, authorize('admin', 'manager'), tailorsCtrl.updateTailor);

// ─── REPORTS ─────────────────────────────────────────────────
router.get('/reports/dashboard', authenticate, reportsCtrl.getDashboard);
router.get('/reports/profit-loss', authenticate, authorize('admin', 'manager'), reportsCtrl.getProfitLoss);
router.get('/reports/tailor-performance', authenticate, authorize('admin', 'manager'), reportsCtrl.getTailorPerformance);
router.get('/reports/inventory', authenticate, authorize('admin', 'manager'), reportsCtrl.getInventoryReport);
router.get('/reports/filter-options', authenticate, authorize('admin', 'manager'), reportsCtrl.getFilterOptions);
router.get('/reports/orders-by-lot', authenticate, authorize('admin', 'manager'), reportsCtrl.getOrdersByLot);
router.get('/reports/monthly-profit', authenticate, authorize('admin', 'manager'), reportsCtrl.getMonthlyProfit);

// ─── SUPPLIERS ───────────────────────────────────────────────
router.get('/suppliers', authenticate, suppliersCtrl.getAllSuppliers);
router.post('/suppliers', authenticate, authorize('admin', 'manager'), suppliersCtrl.createSupplier);
router.get('/suppliers/:id', authenticate, suppliersCtrl.getSupplierById);
router.put('/suppliers/:id', authenticate, authorize('admin', 'manager'), suppliersCtrl.updateSupplier);
router.delete('/suppliers/:id', authenticate, authorize('admin', 'manager'), suppliersCtrl.deleteSupplier); 

// ─── SETTINGS ───────────────────────────────────────────────
router.get('/settings/public', settingsCtrl.getSettings);
router.get('/settings', authenticate, authorize('admin'), settingsCtrl.getSettings);
router.put('/settings', authenticate, authorize('admin'), settingsCtrl.updateSettings);

// ─── TAILOR HISTORY ──────────────────────────────────────────
router.get('/tailor-history', authenticate, tailorHistoryCtrl.getAllTailorHistory);
router.get('/tailor-history/:tailorId', authenticate, tailorHistoryCtrl.getTailorHistory);
router.post('/tailor-history/advance', authenticate, authorize('admin', 'manager', 'staff'), tailorHistoryCtrl.giveAdvance);
router.get('/tailor-history/advance/:tailorId', authenticate, tailorHistoryCtrl.getAdvanceHistory);
router.post('/tailor-history/payment', authenticate, authorize('admin', 'manager', 'staff'), tailorHistoryCtrl.recordPayment);
router.get('/tailor-history/weekly/:tailorId', authenticate, tailorHistoryCtrl.getWeeklySettlement);
router.post('/tailor-history/settle', authenticate, authorize('admin', 'manager'), tailorHistoryCtrl.settleWeekly);
router.post('/tailor-history/deduct-advance', authenticate, authorize('admin', 'manager'), tailorHistoryCtrl.settleWeekly);

module.exports = router;
