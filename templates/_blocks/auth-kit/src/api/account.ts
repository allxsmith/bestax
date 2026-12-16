import { get, post } from './client.ts';

// The signed-in account's own settings.

export interface TwoFactorState {
  enabled: boolean;
  phoneHint: string | null;
  recoveryCodesLeft: number;
}

export const accountApi = {
  twoFactor: () => get<TwoFactorState>('/api/account/two-factor'),

  // A new authenticator secret, not yet in force: a code from it turns
  // two-factor on, with a backup phone if one is given.
  startTwoFactor: () =>
    post<{ secret: string; uri: string }>('/api/account/two-factor/start'),

  confirmTwoFactor: (code: string, phone: string) =>
    post<{ recoveryCodes: string[] }>('/api/account/two-factor/confirm', {
      code,
      phone,
    }),

  newRecoveryCodes: (code: string) =>
    post<{ recoveryCodes: string[] }>(
      '/api/account/two-factor/recovery-codes',
      { code }
    ),

  disableTwoFactor: (code: string) =>
    post('/api/account/two-factor/disable', { code }),
};
