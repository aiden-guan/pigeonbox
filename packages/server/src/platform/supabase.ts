/** The gateway translates secret API keys. Legacy service-role keys are JWTs. */
export function supabaseServiceHeaders(key: string): Record<string, string> {
  return key.startsWith('sb_secret_') ? { apikey: key } : { apikey: key, Authorization: `Bearer ${key}` };
}
