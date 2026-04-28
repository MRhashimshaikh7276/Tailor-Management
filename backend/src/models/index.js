const { Sequelize } = require('sequelize');
const config = require('../config/database');
const logger = require('../utils/logger');

const env = process.env.NODE_ENV || 'development';
const dbConfig = config[env];

const sequelize = new Sequelize(
  dbConfig.database,
  dbConfig.username,
  dbConfig.password,
  {
    host: dbConfig.host,
    port: dbConfig.port,
    dialect: dbConfig.dialect,
    logging: dbConfig.logging,
    pool: dbConfig.pool,
    define: dbConfig.define,
  }
);

const db = {};

// Load models
const UserModel = require('./User')(sequelize);
const ClothLotModel = require('./ClothLot')(sequelize);
const ClothInventoryModel = require('./ClothInventory')(sequelize);
const AccessoryModel = require('./Accessory')(sequelize);
const { AccessoryTemplate: ATModel, AccessoryTemplateItem: ATIModel } = require('./AccessoryTemplate');
const AccessoryTemplateModel = ATModel(sequelize);
const AccessoryTemplateItemModel = ATIModel(sequelize);
const CustomerModel = require('./Customer')(sequelize);
const OrderModel = require('./Order')(sequelize);
const OrderItemModel = require('./OrderItem')(sequelize);
const TailorAssignmentModel = require('./TailorAssignment')(sequelize);
const StockAdjustmentModel = require('./StockAdjustment')(sequelize);
const SupplierModel = require('./supplier')(sequelize);
const GeneralSettingsModel = require('./GeneralSettings').GeneralSettings(sequelize);
const TailorHistoryModel = require('./TailorHistory')(sequelize);
const TailorPaymentModel = require('./TailorPayment')(sequelize);
db.User = UserModel;
db.ClothLot = ClothLotModel;
db.ClothInventory = ClothInventoryModel;
db.Accessory = AccessoryModel;
db.AccessoryTemplate = AccessoryTemplateModel;
db.AccessoryTemplateItem = AccessoryTemplateItemModel;
db.Customer = CustomerModel;
db.Order = OrderModel;
db.OrderItem = OrderItemModel;
db.TailorAssignment = TailorAssignmentModel;
db.StockAdjustment = StockAdjustmentModel;
db.Supplier = SupplierModel;
db.GeneralSettings = GeneralSettingsModel;
db.TailorHistory = TailorHistoryModel;
db.TailorPayment = TailorPaymentModel;
// Run associations
Object.values(db).forEach((model) => {
  if (model.associate) {
    model.associate(db);
  }
});

db.sequelize = sequelize;
db.Sequelize = Sequelize;

// Test connection
sequelize
  .authenticate()
  .then(() => logger.info('✅ Database connected successfully'))
  .catch((err) => logger.error('❌ Database connection failed:', err));

module.exports = db;
