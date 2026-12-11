import React, { useEffect, useMemo, useState } from "react";
import {
  Wallet,
  PlusCircle,
  ArrowUpRight,
  ArrowDownLeft,
  PiggyBank,
  HandCoins,
  Trash2,
  Sparkles,
  Calendar,
  TrendingUp,
} from "lucide-react";

const STORAGE_KEY = "juliesmart_finance_v1";

const DEFAULT_DATA = {
  monthlyBudget: 3500000,
  savingsTarget: 10000000,
  savingsCurrent: 2250000,
  transactions: [
    {
      id: 1,
      type: "income",
      title: "Gaji / Pendapatan Utama",
      category: "Pendapatan",
      amount: 5500000,
      date: new Date().toISOString().slice(0, 10),
    },
    {
      id: 2,
      type: "expense",
      title: "Kopi & Makan Harian",
      category: "Makan & Minum",
      amount: 65000,
      date: new Date().toISOString().slice(0, 10),
    },
    {
      id: 3,
      type: "expense",
      title: "Transport & Kebutuhan",
      category: "Operasional",
      amount: 120000,
      date: new Date().toISOString().slice(0, 10),
    },
  ],
  debts: [
    {
      id: 1,
      kind: "receivable",
      person: "Catatan Piutang Awal",
      amount: 300000,
      settled: false,
    },
  ],
};

const formatIDR = (num) => {
  const val = Number(num) || 0;
  return `Rp${val.toLocaleString("id-ID")}`;
};

const formatCompactIDR = (num) => {
  const val = Number(num) || 0;
  if (Math.abs(val) >= 1_000_000_000) {
    return `Rp${(val / 1_000_000_000).toFixed(1)}M`;
  }
  if (Math.abs(val) >= 1_000_000) {
    return `Rp${(val / 1_000_000).toFixed(1)}jt`;
  }
  if (Math.abs(val) >= 1_000) {
    return `Rp${(val / 1_000).toFixed(0)}rb`;
  }
  return `Rp${val.toLocaleString("id-ID")}`;
};

export default function App() {
  const [state, setState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...DEFAULT_DATA,
          ...parsed,
          transactions: Array.isArray(parsed.transactions)
            ? parsed.transactions
            : DEFAULT_DATA.transactions,
          debts: Array.isArray(parsed.debts) ? parsed.debts : DEFAULT_DATA.debts,
        };
      }
    } catch (err) {
      console.error("Gagal membaca penyimpanan lokal:", err);
    }
    return DEFAULT_DATA;
  });

  const [activeTab, setActiveTab] = useState("home");
  const [txType, setTxType] = useState("expense");
  const [txTitle, setTxTitle] = useState("");
  const [txCategory, setTxCategory] = useState("Makan & Minum");
  const [txAmount, setTxAmount] = useState("");
  const [txDate, setTxDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );

  const [debtKind, setDebtKind] = useState("receivable");
  const [debtPerson, setDebtPerson] = useState("");
  const [debtAmount, setDebtAmount] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error("Gagal menyimpan data:", err);
    }
  }, [state]);

  const summary = useMemo(() => {
    let totalIncome = 0;
    let totalExpense = 0;

    for (const item of state.transactions) {
      const amt = Number(item.amount) || 0;
      if (item.type === "income") {
        totalIncome += amt;
      } else {
        totalExpense += amt;
      }
    }

    const balance = totalIncome - totalExpense;
    const budgetUsedPct =
      Number(state.monthlyBudget) > 0
        ? Math.min(100, Math.round((totalExpense / Number(state.monthlyBudget)) * 100))
        : 0;

    const savingsPct =
      Number(state.savingsTarget) > 0
        ? Math.min(
            100,
            Math.round((Number(state.savingsCurrent) / Number(state.savingsTarget)) * 100)
          )
        : 0;

    const openReceivables = state.debts
      .filter((d) => d.kind === "receivable" && !d.settled)
      .reduce((acc, d) => acc + (Number(d.amount) || 0), 0);

    const openPayables = state.debts
      .filter((d) => d.kind === "payable" && !d.settled)
      .reduce((acc, d) => acc + (Number(d.amount) || 0), 0);

    return {
      totalIncome,
      totalExpense,
      balance,
      budgetUsedPct,
      savingsPct,
      openReceivables,
      openPayables,
    };
  }, [state]);

  const handleAddTransaction = (e) => {
    e.preventDefault();
    const cleanAmount = Number(String(txAmount).replace(/[^0-9]/g, ""));
    if (!txTitle.trim() || !cleanAmount || cleanAmount <= 0) return;

    const newTx = {
      id: Date.now(),
      type: txType,
      title: txTitle.trim(),
      category: txType === "income" ? "Pendapatan" : txCategory,
      amount: cleanAmount,
      date: txDate || new Date().toISOString().slice(0, 10),
    };

    setState((prev) => ({
      ...prev,
      transactions: [newTx, ...prev.transactions],
    }));

    setTxTitle("");
    setTxAmount("");
    setActiveTab("home");
  };

  const handleDeleteTransaction = (id) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((item) => item.id !== id),
    }));
  };

  const handleAddDebt = (e) => {
    e.preventDefault();
    const cleanAmount = Number(String(debtAmount).replace(/[^0-9]/g, ""));
    if (!debtPerson.trim() || !cleanAmount || cleanAmount <= 0) return;

    const item = {
      id: Date.now(),
      kind: debtKind,
      person: debtPerson.trim(),
      amount: cleanAmount,
      settled: false,
    };

    setState((prev) => ({
      ...prev,
      debts: [item, ...prev.debts],
    }));

    setDebtPerson("");
    setDebtAmount("");
  };

  const toggleDebtSettled = (id) => {
    setState((prev) => ({
      ...prev,
      debts: prev.debts.map((d) =>
        d.id === id ? { ...d, settled: !d.settled } : d
      ),
    }));
  };

  const insightMessage = useMemo(() => {
    if (summary.budgetUsedPct >= 90) {
      return "Anggaran bulanan sudah terpakai di atas 90%. Batasi pengeluaran non-prioritas untuk beberapa hari ke depan.";
    }
    if (summary.balance < 0) {
      return "Pengeluaran tercatat melebihi pemasukan. Cek kembali transaksi terbaru dan prioritaskan kebutuhan pokok.";
    }
    return `Saldo bersih aman (${formatCompactIDR(
      summary.balance
    )}) dan anggaran terpakai ${summary.budgetUsedPct}%. Sisihkan rutin ke target tabungan.`;
  }, [summary]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-24">
      <header className="bg-gradient-to-br from-emerald-700 via-teal-700 to-slate-900 text-white px-5 pt-6 pb-8 rounded-b-3xl shadow-md">
        <div className="max-w-xl mx-auto">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-white/15 rounded-xl">
                <Wallet className="w-5 h-5 text-emerald-200" />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight">
                  Smart Personal Finance
                </h1>
                <p className="text-xs text-emerald-100/90">
                  Catatan Keuangan Harian & Anggaran Cerdas
                </p>
              </div>
            </div>
            <span className="text-xs bg-white/15 px-3 py-1 rounded-full">
              Aktif
            </span>
          </div>

          <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-4">
            <p className="text-xs text-emerald-100">Saldo Bersih Saat Ini</p>
            <p className="text-2xl sm:text-3xl font-bold mt-1">
              {formatIDR(summary.balance)}
            </p>

            <div className="grid grid-cols-2 gap-3 mt-4 pt-3 border-t border-white/15 text-xs">
              <div className="flex items-center gap-2">
                <ArrowDownLeft className="w-4 h-4 text-emerald-300 shrink-0" />
                <div>
                  <p className="text-emerald-100/80">Pemasukan</p>
                  <p className="font-semibold text-sm">
                    {formatCompactIDR(summary.totalIncome)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <ArrowUpRight className="w-4 h-4 text-rose-300 shrink-0" />
                <div>
                  <p className="text-emerald-100/80">Pengeluaran</p>
                  <p className="font-semibold text-sm">
                    {formatCompactIDR(summary.totalExpense)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 -mt-3 space-y-4">
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 flex items-start gap-2.5">
          <Sparkles className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" />
          <p className="text-xs text-emerald-950 leading-relaxed">
            {insightMessage}
          </p>
        </div>

        {activeTab === "home" && (
          <>
            <section className="grid grid-cols-2 gap-3">
              <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm">
                <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                  <span>Anggaran Bulan Ini</span>
                  <TrendingUp className="w-4 h-4 text-teal-600" />
                </div>
                <p className="text-base font-bold text-slate-900">
                  {summary.budgetUsedPct}% terpakai
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Batas: {formatCompactIDR(state.monthlyBudget)}
                </p>
                <div className="w-full h-2 bg-slate-100 rounded-full mt-2.5 overflow-hidden">
                  <div
                    className="h-full bg-teal-600 rounded-full"
                    style={{ width: `${summary.budgetUsedPct}%` }}
                  />
                </div>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm">
                <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                  <span>Target Tabungan</span>
                  <PiggyBank className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-base font-bold text-slate-900">
                  {summary.savingsPct}% tercapai
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {formatCompactIDR(state.savingsCurrent)} /{" "}
                  {formatCompactIDR(state.savingsTarget)}
                </p>
                <div className="w-full h-2 bg-slate-100 rounded-full mt-2.5 overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full"
                    style={{ width: `${summary.savingsPct}%` }}
                  />
                </div>
              </div>
            </section>

            <section className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-semibold text-sm text-slate-800">
                  Transaksi Terbaru
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab("add")}
                  className="text-xs font-semibold text-emerald-700 hover:underline"
                >
                  + Tambah
                </button>
              </div>

              {state.transactions.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">
                  Belum ada transaksi tercatat.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {state.transactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="text-sm font-medium text-slate-800 truncate">
                          {tx.title}
                        </p>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                          <span>{tx.category}</span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {tx.date}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span
                          className={`text-sm font-semibold ${
                            tx.type === "income"
                              ? "text-emerald-600"
                              : "text-rose-600"
                          }`}
                        >
                          {tx.type === "income" ? "+" : "-"}
                          {formatCompactIDR(tx.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteTransaction(tx.id)}
                          aria-label="Hapus transaksi"
                          className="text-slate-400 hover:text-rose-600 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {activeTab === "add" && (
          <form
            onSubmit={handleAddTransaction}
            className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm space-y-3.5"
          >
            <h2 className="font-semibold text-base text-slate-800">
              Catat Transaksi Baru
            </h2>

            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setTxType("expense")}
                className={`py-2 rounded-lg text-xs font-semibold ${
                  txType === "expense"
                    ? "bg-white text-rose-600 shadow-sm"
                    : "text-slate-600"
                }`}
              >
                Pengeluaran
              </button>
              <button
                type="button"
                onClick={() => setTxType("income")}
                className={`py-2 rounded-lg text-xs font-semibold ${
                  txType === "income"
                    ? "bg-white text-emerald-700 shadow-sm"
                    : "text-slate-600"
                }`}
              >
                Pemasukan
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Keterangan
              </label>
              <input
                type="text"
                required
                value={txTitle}
                onChange={(e) => setTxTitle(e.target.value)}
                placeholder="Contoh: Makan siang, Kopi, Gaji"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Nominal (Rp)
              </label>
              <input
                type="number"
                required
                min="1"
                value={txAmount}
                onChange={(e) => setTxAmount(e.target.value)}
                placeholder="Contoh: 25000"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
              />
            </div>

            {txType === "expense" && (
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Kategori
                </label>
                <select
                  value={txCategory}
                  onChange={(e) => setTxCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:border-emerald-600"
                >
                  <option value="Makan & Minum">Makan & Minum</option>
                  <option value="Operasional">Operasional</option>
                  <option value="Tagihan">Tagihan</option>
                  <option value="Belanja">Belanja</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Tanggal
              </label>
              <input
                type="date"
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-emerald-600"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition"
            >
              Simpan Transaksi
            </button>
          </form>
        )}

        {activeTab === "plan" && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm space-y-3">
              <h2 className="font-semibold text-sm text-slate-800">
                Pengaturan Anggaran & Tabungan
              </h2>

              <div>
                <label className="block text-xs text-slate-600 mb-1">
                  Batas Anggaran Bulanan (Rp)
                </label>
                <input
                  type="number"
                  value={state.monthlyBudget}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      monthlyBudget: Number(e.target.value) || 0,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">
                    Tabungan Terkumpul
                  </label>
                  <input
                    type="number"
                    value={state.savingsCurrent}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        savingsCurrent: Number(e.target.value) || 0,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">
                    Target Tabungan
                  </label>
                  <input
                    type="number"
                    value={state.savingsTarget}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        savingsTarget: Number(e.target.value) || 0,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-sm text-slate-800 flex items-center gap-1.5">
                  <HandCoins className="w-4 h-4 text-teal-700" />
                  Hutang & Piutang
                </h2>
                <span className="text-[11px] text-slate-500">
                  Piutang: {formatCompactIDR(summary.openReceivables)} • Hutang:{" "}
                  {formatCompactIDR(summary.openPayables)}
                </span>
              </div>

              <form onSubmit={handleAddDebt} className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDebtKind("receivable")}
                    className={`py-2 rounded-xl text-xs font-semibold border ${
                      debtKind === "receivable"
                        ? "bg-emerald-50 border-emerald-600 text-emerald-800"
                        : "border-slate-200 text-slate-600"
                    }`}
                  >
                    Piutang (Orang Pinjam)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDebtKind("payable")}
                    className={`py-2 rounded-xl text-xs font-semibold border ${
                      debtKind === "payable"
                        ? "bg-amber-50 border-amber-600 text-amber-800"
                        : "border-slate-200 text-slate-600"
                    }`}
                  >
                    Hutang (Kita Pinjam)
                  </button>
                </div>

                <input
                  type="text"
                  value={debtPerson}
                  onChange={(e) => setDebtPerson(e.target.value)}
                  placeholder="Nama orang / catatan"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={debtAmount}
                    onChange={(e) => setDebtAmount(e.target.value)}
                    placeholder="Nominal (Rp)"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-semibold"
                  >
                    Catat
                  </button>
                </div>
              </form>

              <div className="space-y-2 pt-1">
                {state.debts.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                  >
                    <div>
                      <p
                        className={`font-medium ${
                          d.settled ? "line-through text-slate-400" : "text-slate-800"
                        }`}
                      >
                        {d.person} ({d.kind === "receivable" ? "Piutang" : "Hutang"})
                      </p>
                      <p className="text-slate-500">{formatIDR(d.amount)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleDebtSettled(d.id)}
                      className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-[11px] font-medium text-slate-700"
                    >
                      {d.settled ? "Lunas" : "Tandai Lunas"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 px-4 py-2">
        <div className="max-w-xl mx-auto grid grid-cols-3 gap-2 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab("home")}
            className={`flex flex-col items-center py-1.5 rounded-xl font-medium ${
              activeTab === "home" ? "text-emerald-700 bg-emerald-50" : "text-slate-500"
            }`}
          >
            <Wallet className="w-4 h-4 mb-0.5" />
            <span>Ringkasan</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("add")}
            className={`flex flex-col items-center py-1.5 rounded-xl font-medium ${
              activeTab === "add" ? "text-emerald-700 bg-emerald-50" : "text-slate-500"
            }`}
          >
            <PlusCircle className="w-4 h-4 mb-0.5" />
            <span>Catat</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("plan")}
            className={`flex flex-col items-center py-1.5 rounded-xl font-medium ${
              activeTab === "plan" ? "text-emerald-700 bg-emerald-50" : "text-slate-500"
            }`}
          >
            <PiggyBank className="w-4 h-4 mb-0.5" />
            <span>Rencana</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
