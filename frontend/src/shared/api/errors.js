const KNOWN = new Set([
  'network',
  'timeout',
  'invalid_credentials',
  'too_many_attempts',
  'rate_limited',
  'account_pending',
  'account_unavailable',
  'phone_taken',
  'email_taken',
  'validation_error',
  'forbidden',
  'not_found',
  'case_resolved',
  'already_acknowledged',
  'file_too_large',
]);

/** Turns any thrown API error into a translated, friendly sentence. Never shows server internals. */
export function errorText(t, error) {
  const code = error?.code;
  if (code === 'validation_error' && error.message) return error.message;
  return t(`error.${KNOWN.has(code) ? code : 'generic'}`);
}

export const isOffline = (error) => error?.code === 'network' || error?.code === 'timeout';
