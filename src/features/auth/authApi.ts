import { api } from '../../lib/api';
import type { Tokens, User } from '../../lib/session';

const COUNTRY_CODE = '+91';

export type LoginResult = Tokens & { user: User };

/** Confirms the account exists and is active; with `isOtp` the backend also sends an OTP. */
export const checkAccount = (phone: string, isOtp: boolean) =>
  api.publicPost('/core/signin/check', {
    phone_number: phone,
    country_code: COUNTRY_CODE,
    is_otp: isOtp,
  });

export const loginWithPassword = (phone: string, password: string) =>
  api.publicPost<LoginResult>('/core/signin/password', { phone_number: phone, password });

export const loginWithOtp = (phone: string, otp: string) =>
  api.publicPost<LoginResult>('/core/signin/otp', {
    phone_number: phone,
    country_code: COUNTRY_CODE,
    otp,
  });

export const resendOtp = (phone: string) =>
  api.publicPost('/core/resend/otp', { phone_number: phone });
