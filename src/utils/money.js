/** فقط رقم (فارسی یا انگلیسی) */
export function digitsOnly(value) {
  return fromPersianDigits(value).replace(/\D/g, "");
}

function fromPersianDigits(value) {
  const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
  return String(value).replace(/[۰-۹]/g, (ch) => String(PERSIAN_DIGITS.indexOf(ch)));
}

/** نمایش با جداکننده هزارگان فارسی */
export function formatAmountInput(value) {
  const d = digitsOnly(value);
  if (!d) return "";
  return Number(d).toLocaleString("fa-IR");
}

/** ارسال به API */
export function parseAmountForApi(value) {
  const d = digitsOnly(value);
  return d || "";
}

/** جدول و گزارش — با ذکر تومان */
export function formatToman(n) {
  const num = Number(n);
  if (Number.isNaN(num)) return String(n);
  return `${num.toLocaleString("fa-IR")} تومان`;
}

/** فقط عدد با جداکننده (بدون کلمه تومان) */
export function formatTomanNumber(n) {
  const num = Number(n);
  if (Number.isNaN(num)) return String(n);
  return num.toLocaleString("fa-IR");
}
