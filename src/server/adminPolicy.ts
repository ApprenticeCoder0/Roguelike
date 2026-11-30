export interface VerifiedTokenClaims {
  uid?: string;
  email?: string;
  email_verified?: boolean;
}

const DEFAULT_ADMIN_ALLOWLIST = ['tuliofelix1234@gmail.com'];

export function getAdminAllowlist(rawEnvValue?: string): string[] {
  const configured = (rawEnvValue || '')
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
  return configured.length > 0 ? configured : DEFAULT_ADMIN_ALLOWLIST;
}

export function evaluateAdminClaims(
  claims: VerifiedTokenClaims | null | undefined,
  allowlist: string[]
): {
  authorized: boolean;
  email: string | null;
  emailVerified: boolean;
  reason?: string;
} {
  if (!claims || typeof claims.email !== 'string' || !claims.email.trim()) {
    return {
      authorized: false,
      email: null,
      emailVerified: false,
      reason: 'Conta sem endereço de e-mail autenticado.',
    };
  }

  const normalizedEmail = claims.email.trim().toLowerCase();
  const emailVerified = claims.email_verified === true;
  if (!emailVerified) {
    return {
      authorized: false,
      email: normalizedEmail,
      emailVerified: false,
      reason: 'O e-mail da conta precisa estar verificado para autorização administrativa.',
    };
  }

  const isAllowed = allowlist.includes(normalizedEmail);
  if (!isAllowed) {
    return {
      authorized: false,
      email: normalizedEmail,
      emailVerified: true,
      reason: 'Conta não autorizada na lista administrativa para evoluir Sky para Deus dos Guardiões.',
    };
  }

  return {
    authorized: true,
    email: normalizedEmail,
    emailVerified: true,
  };
}
