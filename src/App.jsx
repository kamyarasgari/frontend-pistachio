import { useCallback, useEffect, useMemo, useState } from "react";
import { API, checkPlannedApiAvailable, fetchJSON, receiptUrl } from "./api.js";
import ExpensePieChart from "./components/ExpensePieChart.jsx";
import PersianDateInput from "./components/PersianDateInput.jsx";
import { formatJalaliDisplay, todayIso } from "./utils/jalali.js";
import { formatAmountInput, formatToman, parseAmountForApi } from "./utils/money.js";
import "./App.css";

export default function App() {
  const [tab, setTab] = useState("expenses");
  const [categories, setCategories] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState(null);
  const [plannedList, setPlannedList] = useState([]);
  const [plannedSummary, setPlannedSummary] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const loadCategories = useCallback(async () => {
    const data = await fetchJSON("/categories");
    setCategories(data);
  }, []);

  const loadExpenses = useCallback(async (filters = {}) => {
    const p = new URLSearchParams();
    if (filters.category_id) p.set("category_id", String(filters.category_id));
    if (filters.date_from) p.set("date_from", filters.date_from);
    if (filters.date_to) p.set("date_to", filters.date_to);
    const q = p.toString();
    const data = await fetchJSON(`/expenses${q ? `?${q}` : ""}`);
    setExpenses(data);
  }, []);

  const loadSummary = useCallback(async (filters = {}) => {
    const p = new URLSearchParams();
    if (filters.category_id) p.set("category_id", String(filters.category_id));
    if (filters.date_from) p.set("date_from", filters.date_from);
    if (filters.date_to) p.set("date_to", filters.date_to);
    const q = p.toString();
    const data = await fetchJSON(`/report/summary${q ? `?${q}` : ""}`);
    setSummary(data);
  }, []);

  const loadPlanned = useCallback(async () => {
    const ok = await checkPlannedApiAvailable();
    if (!ok) {
      throw new Error(
        "سرور API قدیمی است یا خاموش است. پنجره Pistachio-API را ببندید و start.bat را دوباره اجرا کنید.",
      );
    }
    const [list, sum] = await Promise.all([
      fetchJSON("/planned-expenses"),
      fetchJSON("/report/planned-summary"),
    ]);
    setPlannedList(list);
    setPlannedSummary(sum);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        setError("");
        await loadCategories();
      } catch (e) {
        setError(e.message || String(e));
      }
    })();
  }, [loadCategories]);

  useEffect(() => {
    if (tab !== "expenses") return;
    (async () => {
      try {
        setError("");
        await loadExpenses();
      } catch (e) {
        setError(e.message || String(e));
      }
    })();
  }, [tab, loadExpenses]);

  useEffect(() => {
    if (tab !== "report") return;
    (async () => {
      try {
        setError("");
        await loadSummary();
        try {
          await loadPlanned();
        } catch (e) {
          setPlannedList([]);
          setPlannedSummary({ rows: [], grand_total: 0 });
          setError(e.message || String(e));
        }
      } catch (e) {
        setError(e.message || String(e));
      }
    })();
  }, [tab, loadSummary, loadPlanned]);

  return (
    <div className="shell">
      <header className="header">
        <div>
          <h1 className="title">هزینه‌های باغ پسته</h1>
          <p className="subtitle">ثبت هزینه، دسته‌بندی، رسید و گزارش بر اساس تاریخ شمسی — تمام مبالغ به تومان است.</p>
        </div>
        <nav className="tabs">
          <button type="button" className={tab === "expenses" ? "tab active" : "tab"} onClick={() => setTab("expenses")}>
            هزینه‌ها
          </button>
          <button type="button" className={tab === "report" ? "tab active" : "tab"} onClick={() => setTab("report")}>
            گزارش
          </button>
          <button type="button" className={tab === "categories" ? "tab active" : "tab"} onClick={() => setTab("categories")}>
            دسته‌ها
          </button>
        </nav>
      </header>

      {error ? <div className="banner error">{error}</div> : null}

      {tab === "categories" ? (
        <CategoriesPanel categories={categories} onRefresh={loadCategories} setError={setError} />
      ) : null}

      {tab === "expenses" ? (
        <ExpensesPanel
          categories={categories}
          expenses={expenses}
          onRefresh={loadExpenses}
          setError={setError}
          loading={loading}
          setLoading={setLoading}
        />
      ) : null}

      {tab === "report" ? (
        <ReportPanel
          categories={categories}
          summary={summary}
          plannedList={plannedList}
          plannedSummary={plannedSummary}
          onLoad={loadSummary}
          onRefreshPlanned={loadPlanned}
          setError={setError}
        />
      ) : null}

      <footer className="footer">نسخه نمونه — دیتابیس SQLite (SQL)</footer>
    </div>
  );
}

function CategoriesPanel({ categories, onRefresh, setError }) {
  const [name, setName] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      setError("");
      await fetchJSON("/categories", { method: "POST", body: JSON.stringify({ name: name.trim() }) });
      setName("");
      await onRefresh();
    } catch (err) {
      setError(err.message || String(err));
    }
  }

  return (
    <main className="grid">
      <section className="card">
        <h2>دسته جدید</h2>
        <p className="hint">مثال: آبیاری قطره‌ای، نهال، گواهی بهداشت، کارگر و …</p>
        <form className="form" onSubmit={handleSubmit}>
          <label>
            نام دسته
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="آبیاری قطره‌ای" />
          </label>
          <button type="submit" className="primary">
            ذخیره
          </button>
        </form>
      </section>
      <section className="card">
        <h2>لیست دسته‌ها</h2>
        <ul className="list">
          {categories.map((c) => (
            <li key={c.id}>
              <span className="badge">{c.id}</span> {c.name}
            </li>
          ))}
          {categories.length === 0 ? <li className="muted">هنوز دسته‌ای ثبت نشده.</li> : null}
        </ul>
      </section>
    </main>
  );
}

function ExpensesPanel({ categories, expenses, onRefresh, setError, loading, setLoading }) {
  const [categoryId, setCategoryId] = useState("");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [expenseDate, setExpenseDate] = useState(todayIso());
  const [notes, setNotes] = useState("");
  const [receipt, setReceipt] = useState(null);

  const [fCat, setFCat] = useState("");
  const [fFrom, setFFrom] = useState("");
  const [fTo, setFTo] = useState("");

  const catMap = useMemo(() => {
    const m = new Map();
    categories.forEach((c) => m.set(c.id, c.name));
    return m;
  }, [categories]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!categoryId || !title.trim() || !amount || !expenseDate) return;
    try {
      setError("");
      setLoading(true);
      if (receipt) {
        const fd = new FormData();
        fd.append("category_id", String(categoryId));
        fd.append("title", title.trim());
        fd.append("amount", parseAmountForApi(amount));
        fd.append("expense_date", expenseDate);
        if (notes.trim()) fd.append("notes", notes.trim());
        fd.append("receipt", receipt);
        const res = await fetch(`${API}/expenses/with-receipt`, { method: "POST", body: fd });
        if (!res.ok) {
          let detail = res.statusText;
          try {
            const j = await res.json();
            if (j.detail) detail = typeof j.detail === "string" ? j.detail : JSON.stringify(j.detail);
          } catch {
            /* ignore */
          }
          throw new Error(detail);
        }
      } else {
        await fetchJSON("/expenses", {
          method: "POST",
          body: JSON.stringify({
            category_id: Number(categoryId),
            title: title.trim(),
            amount: parseAmountForApi(amount),
            expense_date: expenseDate,
            notes: notes.trim() || null,
          }),
        });
      }
      setTitle("");
      setAmount("");
      setNotes("");
      setReceipt(null);
      await onRefresh({
        category_id: fCat || undefined,
        date_from: fFrom || undefined,
        date_to: fTo || undefined,
      });
    } catch (err) {
      setError(err.message || String(err));
    } finally {
      setLoading(false);
    }
  }

  async function applyFilters() {
    try {
      setError("");
      await onRefresh({
        category_id: fCat || undefined,
        date_from: fFrom || undefined,
        date_to: fTo || undefined,
      });
    } catch (err) {
      setError(err.message || String(err));
    }
  }

  async function removeExpense(id) {
    if (!window.confirm("این هزینه حذف شود؟")) return;
    try {
      setError("");
      await fetchJSON(`/expenses/${id}`, { method: "DELETE" });
      await onRefresh({
        category_id: fCat || undefined,
        date_from: fFrom || undefined,
        date_to: fTo || undefined,
      });
    } catch (err) {
      setError(err.message || String(err));
    }
  }

  return (
    <main className="grid">
      <section className="card">
        <h2>ثبت هزینه</h2>
        <form className="form" onSubmit={handleSubmit}>
          <label>
            دسته
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required>
              <option value="">انتخاب کنید</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            عنوان (مثلاً خرید لوله)
            <input value={title} onChange={(e) => setTitle(e.target.value)} required />
          </label>
          <div className="row2">
            <label>
              مبلغ (تومان)
              <input
                value={amount}
                onChange={(e) => setAmount(formatAmountInput(e.target.value))}
                inputMode="numeric"
                placeholder="۱۵٬۰۰۰٬۰۰۰"
                required
              />
              <span className="field-hint">مبالغ به تومان وارد شود.</span>
            </label>
            <label>
              تاریخ (شمسی)
              <PersianDateInput valueIso={expenseDate} onChangeIso={setExpenseDate} required />
            </label>
          </div>
          <label>
            یادداشت (اختیاری)
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
          </label>
          <label>
            رسید (اختیاری)
            <input type="file" onChange={(e) => setReceipt(e.target.files?.[0] || null)} />
          </label>
          <button type="submit" className="primary" disabled={loading}>
            {loading ? "در حال ذخیره…" : "ذخیره هزینه"}
          </button>
        </form>
      </section>

      <section className="card">
        <h2>لیست و فیلتر</h2>
        <div className="filters">
          <label>
            دسته
            <select value={fCat} onChange={(e) => setFCat(e.target.value)}>
              <option value="">همه</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            از تاریخ (شمسی)
            <PersianDateInput valueIso={fFrom} onChangeIso={setFFrom} />
          </label>
          <label>
            تا تاریخ (شمسی)
            <PersianDateInput valueIso={fTo} onChangeIso={setFTo} />
          </label>
          <button type="button" className="secondary" onClick={applyFilters}>
            اعمال فیلتر
          </button>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>تاریخ</th>
                <th>دسته</th>
                <th>عنوان</th>
                <th>مبلغ (تومان)</th>
                <th>رسید</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {expenses.map((x) => (
                <tr key={x.id}>
                  <td className="num date-cell">{formatJalaliDisplay(x.expense_date)}</td>
                  <td>{catMap.get(x.category_id) ?? x.category_id}</td>
                  <td>{x.title}</td>
                  <td className="num">{formatToman(x.amount)}</td>
                  <td>
                    {x.receipt_path ? (
                      <a href={receiptUrl(x.receipt_path)} target="_blank" rel="noreferrer">
                        مشاهده
                      </a>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                  <td>
                    <button type="button" className="link danger" onClick={() => removeExpense(x.id)}>
                      حذف
                    </button>
                  </td>
                </tr>
              ))}
              {expenses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="muted center">
                    ردیفی نیست.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

function ReportPanel({ categories, summary, plannedList, plannedSummary, onLoad, onRefreshPlanned, setError }) {
  const [categoryId, setCategoryId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  async function apply() {
    try {
      setError("");
      await onLoad({
        category_id: categoryId || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      });
    } catch (e) {
      setError(e.message || String(e));
    }
  }

  const singleTotal = useMemo(() => {
    if (!summary || !categoryId) return null;
    const row = summary.rows.find((r) => String(r.category_id) === String(categoryId));
    return row ? row.total : 0;
  }, [summary, categoryId]);

  return (
    <main className="report-page">
      <section className="card">
        <h2>گزارش هزینه‌های ثبت‌شده</h2>
        <p className="hint">با فیلتر تاریخ شمسی، جدول و نمودار دایره‌ای ترکیب هزینه‌ها را ببینید.</p>
        <div className="filters">
          <label>
            دسته (اختیاری)
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">همه دسته‌ها</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            از تاریخ (شمسی)
            <PersianDateInput valueIso={dateFrom} onChangeIso={setDateFrom} />
          </label>
          <label>
            تا تاریخ (شمسی)
            <PersianDateInput valueIso={dateTo} onChangeIso={setDateTo} />
          </label>
          <button type="button" className="primary" onClick={apply}>
            به‌روزرسانی گزارش
          </button>
        </div>

        {summary ? (
          <div className="report">
            <div className="kpi">
              <div>
                <div className="kpi-label">جمع کل (بازه انتخابی)</div>
                <div className="kpi-value">{formatToman(summary.grand_total)}</div>
              </div>
              {categoryId ? (
                <div>
                  <div className="kpi-label">جمع دسته انتخاب‌شده</div>
                  <div className="kpi-value accent">{formatToman(singleTotal)}</div>
                </div>
              ) : null}
            </div>

            <div className="charts-row">
              <ExpensePieChart
                title="نمودار ترکیب هزینه‌های ثبت‌شده"
                rows={summary.rows}
                emptyMessage="در این بازه هزینه‌ای ثبت نشده."
              />
            </div>

            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>دسته</th>
                    <th>تعداد ردیف</th>
                    <th>جمع (تومان)</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.rows.map((r) => (
                    <tr key={r.category_id}>
                      <td>{r.category_name}</td>
                      <td className="num">{r.count}</td>
                      <td className="num">{formatToman(r.total)}</td>
                    </tr>
                  ))}
                  {summary.rows.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="muted center">
                        داده‌ای برای این فیلتر نیست.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <p className="muted">در حال بارگذاری…</p>
        )}
      </section>

      <FutureExpensesSection
        categories={categories}
        plannedList={plannedList}
        plannedSummary={plannedSummary}
        onRefresh={onRefreshPlanned}
        setError={setError}
      />
    </main>
  );
}

function FutureExpensesSection({ categories, plannedList, plannedSummary, onRefresh, setError }) {
  const [categoryId, setCategoryId] = useState("");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState(todayIso());
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const catMap = useMemo(() => {
    const m = new Map();
    categories.forEach((c) => m.set(c.id, c.name));
    return m;
  }, [categories]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!categoryId || !title.trim() || !parseAmountForApi(amount) || !dueDate) {
      setError("دسته، عنوان، مبلغ و تاریخ سررسید را کامل وارد کنید.");
      return;
    }
    try {
      setError("");
      setSaving(true);
      await fetchJSON("/planned-expenses", {
        method: "POST",
        body: JSON.stringify({
          category_id: Number(categoryId),
          title: title.trim(),
          amount: parseAmountForApi(amount),
          due_date: dueDate,
          notes: notes.trim() || null,
        }),
      });
      setTitle("");
      setAmount("");
      setNotes("");
      await onRefresh();
    } catch (err) {
      setError(err.message || String(err));
    } finally {
      setSaving(false);
    }
  }

  async function removePlanned(id) {
    if (!window.confirm("این هزینه آینده حذف شود؟")) return;
    try {
      setError("");
      await fetchJSON(`/planned-expenses/${id}`, { method: "DELETE" });
      await onRefresh();
    } catch (err) {
      setError(err.message || String(err));
    }
  }

  const upcomingTotal = plannedSummary?.grand_total ?? 0;

  return (
    <section className="card future-section">
      <h2>هزینه‌های آینده</h2>
      <p className="hint">
        چشم‌انداز پرداخت‌های پیش‌رو، سررسیدها و برآورد بر اساس دسته — مبالغ به تومان.
        جمع برنامه‌ریزی‌شده: <strong>{formatToman(upcomingTotal)}</strong>
      </p>

      <div className="future-grid">
        <form className="form" onSubmit={handleSubmit}>
          <h3 className="subheading">ثبت هزینه آینده</h3>
          <label>
            دسته
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required>
              <option value="">انتخاب کنید</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            عنوان
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثلاً قسط لوله‌کشی" required />
          </label>
          <div className="row2">
            <label>
              مبلغ (تومان)
              <input
                value={amount}
                onChange={(e) => setAmount(formatAmountInput(e.target.value))}
                inputMode="numeric"
                required
              />
            </label>
            <label>
              تاریخ سررسید (شمسی)
              <PersianDateInput valueIso={dueDate} onChangeIso={setDueDate} required />
            </label>
          </div>
          <label>
            یادداشت (اختیاری)
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="توضیح سررسید یا شرایط پرداخت" />
          </label>
          <button type="submit" className="primary" disabled={saving}>
            {saving ? "در حال ذخیره…" : "افزودن به برنامه"}
          </button>
        </form>

        <div className="future-charts">
          <ExpensePieChart
            title="نمودار ترکیب هزینه‌های آینده"
            rows={plannedSummary?.rows ?? []}
            emptyMessage="هنوز هزینه آینده‌ای ثبت نشده."
          />
        </div>
      </div>

      <h3 className="subheading">سررسیدهای پیش‌رو</h3>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>سررسید</th>
              <th>دسته</th>
              <th>عنوان</th>
              <th>مبلغ (تومان)</th>
              <th>یادداشت</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {plannedList.map((p) => (
              <tr key={p.id}>
                <td className="num date-cell">{formatJalaliDisplay(p.due_date)}</td>
                <td>{catMap.get(p.category_id) ?? p.category_id}</td>
                <td>{p.title}</td>
                <td className="num">{formatToman(p.amount)}</td>
                <td className="notes-cell">{p.notes || <span className="muted">—</span>}</td>
                <td>
                  <button type="button" className="link danger" onClick={() => removePlanned(p.id)}>
                    حذف
                  </button>
                </td>
              </tr>
            ))}
            {plannedList.length === 0 ? (
              <tr>
                <td colSpan={6} className="muted center">
                  هزینه آینده‌ای ثبت نشده — از فرم بالا اضافه کنید.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
