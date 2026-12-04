import { randomBytes, createHash, createHmac } from 'node:crypto';
export const THEMES = ['aurora','midnight','gold','rose'];
export const SLUG = /^[A-Za-z0-9_-]{12}$/;
export class InputError extends Error {}
const clean = (v, max, label) => {
  if (typeof v !== 'string') throw new InputError(`${label} kiriting.`);
  const s = v.normalize('NFC').trim();
  if (!s || [...s].length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(s)) throw new InputError(`${label}: 1–${max} belgi.`);
  return s;
};
export function validate(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new InputError('Noto‘g‘ri ma’lumot.');
  const sender = clean(input.sender,40,'Ismingiz');
  const recipient = clean(input.recipient,40,'Qabul qiluvchi ismi');
  const message = clean(input.message,500,'Tabrik matni');
  if (/[\r\n\t]/.test(sender + recipient)) throw new InputError('Ismlar bir qatorda yozilsin.');
  if (!THEMES.includes(input.theme)) throw new InputError('Dizaynni tanlang.');
  return {sender,recipient,message,theme:input.theme,showName: input.showName === true};
}
export const createSlug = () => randomBytes(9).toString('base64url');
export const createToken = () => randomBytes(32).toString('base64url');
export const hash = value => createHash('sha256').update(value).digest('hex');
export const rateKey = (ip,secret) => createHmac('sha256',secret).update(ip).digest('hex');
export function cardMeta(card) {
  const title = card.show_name_in_preview ? `${card.recipient}, Yangi yil muborak!` : 'Sizga maxsus Yangi yil tabrigi!';
  return { title, description: '2027-yil uchun bayramona tabrik. Havolani oching va quvonchni ulashing.' };
}
export function shareUrl(url) { return 'https://t.me/share/url?' + new URLSearchParams({url,text:'Sizga maxsus Yangi yil tabrigi!'}); }
