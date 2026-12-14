/**
 * Express middleware validating request body, query, and params via Zod schemas.
 * Parsed results are stored on req.validated so Express 5 read-only getters (req.query) are respected.
 */
function validate(schemas = {}) {
  return (req, _res, next) => {
    try {
      const validated = {};

      if (schemas.params) {
        const parsedParams = schemas.params.parse(req.params);
        req.params = parsedParams;
        validated.params = parsedParams;
      }

      if (schemas.query) {
        validated.query = schemas.query.parse(req.query);
      }

      if (schemas.body) {
        const parsedBody = schemas.body.parse(req.body);
        req.body = parsedBody;
        validated.body = parsedBody;
      }

      req.validated = { ...(req.validated || {}), ...validated };
      next();
    } catch (err) {
      next(err);
    }
  };
}

module.exports = {
  validate,
};
