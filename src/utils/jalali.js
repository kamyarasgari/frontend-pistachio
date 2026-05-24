import { isValidJalaaliDate, toGregorian, toJalaali } from "jalaali-js";

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

export function toPersianDigits(value) {
  return String(value).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

export function fromPersianDigits(value) {
  return String(value).replace(/[۰-۹]/g, (ch) => String(PERSIAN_DIGITS.indexOf(ch)));
}

/** نمایش: ۱۴۰۴/۰۲/۱۵ */
export function formatJalaliDisplay(iso) {
  if (!iso) return "";
  const [gy, gm, gd] = iso.split("-").map(Number);
  if (!gy || !gm || !gd) return iso;
  const { jy, jm, jd } = toJalaali(gy, gm, gd);
  const s = `${jy}/${String(jm).padStart(2, "0")}/${String(jd).padStart(2, "0")}`;
  return toPersianDigits(s);
}

export function jalaliToIso(jy, jm, jd) {
  const { gy, gm, gd } = toGregorian(jy, jm, jd);
  return `${gy}-${String(gm).padStart(2, "0")}-${String(gd).padStart(2, "0")}`;
}

export function parseJalaliInput(text) {
  const raw = fromPersianDigits(text).trim();
  if (!raw) return null;
  const parts = raw.split(/[/\-.]/).filter(Boolean);
  if (parts.length !== 3) return null;
  const jy = Number(parts[0]);
  const jm = Number(parts[1]);
  const jd = Number(parts[2]);
  if (!isValidJalaaliDate(jy, jm, jd)) return null;
  return jalaliToIso(jy, jm, jd);
}

export function todayIso() {
  const d = new Date();
  return jalaliToIsoFromGregorian(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

function jalaliToIsoFromGregorian(gy, gm, gd) {
  const { jy, jm, jd } = toJalaali(gy, gm, gd);
  return jalaliToIso(jy, jm, jd);
}

export function todayJalaliInput() {
  return formatJalaliDisplay(todayIso());
}
