const { validationError } = require('../utils/apiResponse');

/**
 * Joi validation middleware factory
 * @param {object} schema - Joi schema
 * @param {string} target - 'body' | 'query' | 'params'
 */
exports.validate = (schema, target = 'body') => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[target], {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const errors = error.details.map((d) => ({
        field: d.path.join('.'),
        message: d.message,
      }));
      return validationError(res, errors);
    }

    req[target] = value;
    next();
  };
};
