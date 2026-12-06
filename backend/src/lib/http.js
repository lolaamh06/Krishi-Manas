/** An error whose status and code are safe to show to the client. */
export class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const badRequest = (message) => new HttpError(400, 'validation_error', message);
export const unauthorized = () => new HttpError(401, 'unauthorized', 'Please sign in');
export const forbidden = (message = 'You do not have access to this') =>
  new HttpError(403, 'forbidden', message);
export const notFound = (message = 'Resource not found') =>
  new HttpError(404, 'not_found', message);
export const conflict = (code, message) => new HttpError(409, code, message);

/**
 * Describes one API route. `roles` is 'public' or the list of roles allowed (sign-in required).
 * The registry of these descriptions drives routing, documentation and the access-matrix test.
 * @param {{method: 'get'|'post'|'put'|'patch'|'delete', path: string, roles: 'public'|string[],
 *   body?: import('zod').ZodType, query?: import('zod').ZodType, middleware?: Function[],
 *   handler: (req: any, res: any) => any}} definition
 */
export function route(definition) {
  return Object.freeze(definition);
}

/** Reads a positive integer route parameter. */
export function idParam(req, name = 'id') {
  const value = Number(req.params[name]);
  if (!Number.isInteger(value) || value <= 0) throw notFound();
  return value;
}
