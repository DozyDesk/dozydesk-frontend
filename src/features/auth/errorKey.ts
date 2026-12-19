import { ApiError } from '../../lib/api';

/** Picks a translated, plain-language message for a failed login step. */
export function errorKey(error: unknown, step: 'phone' | 'password' | 'otp') {
  if (!(error instanceof ApiError)) return 'errorGeneric';
  if (error.status === 0) return 'errorNetwork';
  // signin/check reports both cases as 400, told apart only by the message.
  if (error.status === 404 || /not found/i.test(error.message)) return 'errorNoAccount';
  if (error.status === 403 || /not activated/i.test(error.message)) return 'errorInactive';
  if (error.status === 401 && step === 'password') return 'errorWrongPassword';
  if (error.status === 401 && step === 'otp') return 'errorWrongOtp';
  return 'errorGeneric';
}
