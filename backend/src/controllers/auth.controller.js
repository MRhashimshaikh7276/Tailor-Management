const authService = require('../services/auth.service');
const { success, error } = require('../utils/apiResponse');

exports.login = async (req, res, next) => {
  try {
    const result = await authService.login(req.body.email, req.body.password);
    return success(res, result, 'Login successful');
  } catch (err) { next(err); }
};

exports.refresh = async (req, res, next) => {
  try {
    const tokens = await authService.refresh(req.body.refreshToken);
    return success(res, tokens, 'Token refreshed');
  } catch (err) { next(err); }
};

exports.logout = async (req, res, next) => {
  try {
    await authService.logout(req.user.id);
    return success(res, null, 'Logged out successfully');
  } catch (err) { next(err); }
};

exports.me = async (req, res) => {
  return success(res, req.user, 'Profile fetched');
};

exports.changePassword = async (req, res, next) => {
  try {
    await authService.changePassword(req.user.id, req.body.oldPassword, req.body.newPassword);
    return success(res, null, 'Password changed successfully');
  } catch (err) { next(err); }
};
