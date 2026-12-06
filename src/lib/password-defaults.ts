/**
 * The default password a self-service "forgot password" reset falls back
 * to. There is no email-sending infrastructure in this project, so instead
 * of a tokenized reset link, a member proves ownership with their
 * registered email and the account's password is reset to this known
 * default — they then log in with it and change it from their profile.
 *
 * Security tradeoff (explicit, by request): anyone who knows a member's
 * registered email can reset their password to this well-known value. This
 * is acceptable for local/demo use only — see README "Known limitations".
 */
export const DEFAULT_RESET_PASSWORD = "12345678";
