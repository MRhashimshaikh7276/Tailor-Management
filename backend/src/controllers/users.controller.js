const db = require('../models');
const { success, created, notFound, paginated } = require('../utils/apiResponse');
const { getPagination, getPaginationMeta } = require('../utils/pagination');

exports.getUsers = async (req, res, next) => {
  try {
    const { page, limit, offset } = getPagination(req.query);
    const where = {};
    if (req.query.role) where.role = req.query.role;
    const { count, rows } = await db.User.findAndCountAll({
      where, order: [['name', 'ASC']], limit, offset,
    });
    return paginated(res, rows, getPaginationMeta(count, page, limit));
  } catch (err) { next(err); }
};

exports.createUser = async (req, res, next) => {
  try {
    const user = await db.User.create({ ...req.body, passwordHash: req.body.password });
    return created(res, { id: user.id, name: user.name, email: user.email, role: user.role }, 'User created');
  } catch (err) { next(err); }
};

exports.updateUser = async (req, res, next) => {
  try {
    const user = await db.User.scope('withPassword').findByPk(req.params.id);
    if (!user) return notFound(res);
    const { password, ...data } = req.body;
    if (password) data.passwordHash = password;
    await user.update(data);
    return success(res, { id: user.id, name: user.name, email: user.email, role: user.role, isActive: user.isActive }, 'User updated');
  } catch (err) { next(err); }
};

exports.deleteUser = async (req, res, next) => {
  try {
    const user = await db.User.findByPk(req.params.id);
    if (!user) return notFound(res);
    await user.destroy();
    return success(res, null, 'User deleted');
  } catch (err) { next(err); }
};
