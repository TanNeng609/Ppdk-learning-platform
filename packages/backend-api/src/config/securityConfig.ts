export const securityConfig = {
  jwtSecret: process.env.JWT_SECRET ?? 'dev-jwt-secret-change-in-prod',
  jwtExpiresIn: '8h',
  maxFailedPinAttempts: 5,
  pinLockoutDurationMs: 5 * 60 * 1000,
};
