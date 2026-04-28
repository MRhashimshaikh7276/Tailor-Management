/**
 * Standard API response helpers
 */

exports.success = (res, data, message = 'Success', statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

exports.created = (res, data, message = 'Created successfully') => {
  return res.status(201).json({
    success: true,
    message,
    data,
  });
};

exports.paginated = (res, data, pagination, message = 'Success') => {
  return res.status(200).json({
    success: true,
    message,
    data,
    pagination,
  });
};

exports.error = (res, message = 'Internal server error', statusCode = 500, errors = null) => {
  const response = { success: false, message };
  if (errors) response.errors = errors;
  return res.status(statusCode).json(response);
};

exports.notFound = (res, message = 'Resource not found') => {
  return res.status(404).json({ success: false, message });
};

exports.unauthorized = (res, message = 'Unauthorized') => {
  return res.status(401).json({ success: false, message });
};

exports.forbidden = (res, message = 'Forbidden') => {
  return res.status(403).json({ success: false, message });
};

exports.validationError = (res, errors) => {
  return res.status(422).json({
    success: false,
    message: 'Validation failed',
    errors,
  });
};

exports.badRequest = (res, message = 'Bad request') => {
  return res.status(400).json({ success: false, message });
};
