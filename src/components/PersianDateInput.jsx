import { useEffect, useState } from "react";
import { formatJalaliDisplay, parseJalaliInput } from "../utils/jalali.js";

/**
 * ورودی متنی تاریخ شمسی — ظاهر همان input قبلی
 * valueIso: تاریخ میلادی برای API (YYYY-MM-DD) یا خالی
 */
export default function PersianDateInput({ valueIso = "", onChangeIso, required, placeholder }) {
  const [text, setText] = useState(() => (valueIso ? formatJalaliDisplay(valueIso) : ""));

  useEffect(() => {
    const next = valueIso ? formatJalaliDisplay(valueIso) : "";
    setText(next);
  }, [valueIso]);

  function handleChange(e) {
    const v = e.target.value;
    setText(v);
    if (!v.trim()) {
      onChangeIso("");
      return;
    }
    const iso = parseJalaliInput(v);
    if (iso) onChangeIso(iso);
  }

  function handleBlur() {
    if (!text.trim()) return;
    const iso = parseJalaliInput(text);
    if (iso) setText(formatJalaliDisplay(iso));
  }

  return (
    <input
      type="text"
      className="date-jalali"
      value={text}
      onChange={handleChange}
      onBlur={handleBlur}
      required={required}
      placeholder={placeholder || "۱۴۰۴/۰۲/۱۵"}
      inputMode="numeric"
      dir="ltr"
      autoComplete="off"
    />
  );
}
