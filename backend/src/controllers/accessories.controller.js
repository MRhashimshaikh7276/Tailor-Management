const db = require('../models');
const { success, created, notFound, paginated } = require('../utils/apiResponse');
const { getPagination, getPaginationMeta } = require('../utils/pagination');

exports.getAccessories = async (req, res, next) => {
  try {
    const { page, limit, offset } = getPagination(req.query);
    const { count, rows } = await db.Accessory.findAndCountAll({
      order: [['name', 'ASC']], limit, offset,
    });
    return paginated(res, rows, getPaginationMeta(count, page, limit));
  } catch (err) { next(err); }
};

exports.createAccessory = async (req, res, next) => {
  try {
    const accessory = await db.Accessory.create(req.body);
    return created(res, accessory, 'Accessory created');
  } catch (err) { next(err); }
};

exports.updateAccessory = async (req, res, next) => {
  try {
    const acc = await db.Accessory.findByPk(req.params.id);
    if (!acc) return notFound(res);
    await acc.update(req.body);
    return success(res, acc, 'Accessory updated');
  } catch (err) { next(err); }
};

exports.restockAccessory = async (req, res, next) => {
  try {
    const acc = await db.Accessory.findByPk(req.params.id);
    if (!acc) return notFound(res);
    await acc.increment('quantityAvailable', { by: parseFloat(req.body.quantity) });
    await acc.reload();
    return success(res, acc, 'Accessory restocked');
  } catch (err) { next(err); }
};

exports.getAccessoryById = async (req, res, next) => {
  try {
    const acc = await db.Accessory.findByPk(req.params.id);
    if (!acc) return notFound(res);
    return success(res, acc);
  } catch (err) { next(err); }
};

exports.getTemplates = async (req, res, next) => {
  try {
    const templates = await db.AccessoryTemplate.findAll({
      where: { isActive: true },
      include: [{
        model: db.AccessoryTemplateItem, as: 'items',
        include: [{ model: db.Accessory, as: 'accessory' }],
      }],
      order: [['name', 'ASC']],
    });
    return success(res, templates);
  } catch (err) {
    console.error("🔥 REAL DB ERROR:");
    console.error(err.message);
    console.error(err.original);
    console.error(err.sql);
    next(err);
  }
};

exports.createTemplate = async (req, res, next) => {
  try {
    const { items, ...templateData } = req.body;
    const t = await db.sequelize.transaction();
    try {
      const template = await db.AccessoryTemplate.create(templateData, { transaction: t });
      if (items && items.length) {
        await db.AccessoryTemplateItem.bulkCreate(
          items.map((i) => ({ ...i, templateId: template.id })),
          { transaction: t }
        );
      }
      await t.commit();
      const full = await db.AccessoryTemplate.findOne({
        where: { id: template.id },
        include: [{ model: db.AccessoryTemplateItem, as: 'items', include: [{ model: db.Accessory, as: 'accessory' }] }],
      });
      return created(res, full, 'Template created');
    } catch (err) { await t.rollback(); throw err; }
  } catch (err) { next(err); }
};

exports.updateTemplate = async (req, res, next) => {
  try {
    const { items, ...templateData } = req.body;
    const t = await db.sequelize.transaction();
    try {
      const template = await db.AccessoryTemplate.findByPk(req.params.id, { transaction: t });
      if (!template) { await t.rollback(); return notFound(res); }
      await template.update(templateData, { transaction: t });
      if (items) {
        await db.AccessoryTemplateItem.destroy({ where: { templateId: template.id }, transaction: t });
        await db.AccessoryTemplateItem.bulkCreate(
          items.map((i) => ({ ...i, templateId: template.id })),
          { transaction: t }
        );
      }
      await t.commit();
      return success(res, template, 'Template updated');
    } catch (err) { await t.rollback(); throw err; }
  } catch (err) { next(err); }
};
