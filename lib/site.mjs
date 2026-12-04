export function siteUrl() {
  const raw = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : (process.env.VERCEL==='1'?'https://tabrikuz-2027.vercel.app':'http://localhost:3000'));
  const u = new URL(raw);
  if (!['http:','https:'].includes(u.protocol) || u.username || u.password) throw new Error('SITE_URL is invalid');
  return u.origin;
}
