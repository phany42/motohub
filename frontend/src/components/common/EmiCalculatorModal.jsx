import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Calculator, DollarSign, HelpCircle, Percent, PieChart, Sparkles, X } from "lucide-react";
import { formatCurrency } from "../../utils/format";

export default function EmiCalculatorModal({ open, onClose, defaultPrice = 250000, bikeName }) {
  const [price, setPrice] = useState(defaultPrice);
  const [downPaymentPercent, setDownPaymentPercent] = useState(20);
  const [interestRate, setInterestRate] = useState(9.5);
  const [tenureMonths, setTenureMonths] = useState(36);

  const calculations = useMemo(() => {
    const downPayment = Math.round((price * downPaymentPercent) / 100);
    const principal = Math.max(0, price - downPayment);
    const monthlyRate = interestRate / 12 / 100;

    let emi = 0;
    if (principal > 0 && monthlyRate > 0) {
      emi = Math.round(
        (principal * monthlyRate * Math.pow(1 + monthlyRate, tenureMonths)) /
          (Math.pow(1 + monthlyRate, tenureMonths) - 1)
      );
    }

    const totalPayment = emi * tenureMonths;
    const totalInterest = Math.max(0, totalPayment - principal);
    const principalPercent = totalPayment > 0 ? Math.round((principal / totalPayment) * 100) : 100;
    const interestPercent = 100 - principalPercent;

    return {
      downPayment,
      principal,
      emi,
      totalPayment,
      totalInterest,
      principalPercent,
      interestPercent,
    };
  }, [price, downPaymentPercent, interestRate, tenureMonths]);

  if (!open) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-md"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 20 }}
          className="relative z-10 w-full max-w-2xl overflow-hidden rounded-3xl border border-cyan-500/30 bg-slate-900/95 p-6 shadow-2xl shadow-cyan-950/50 backdrop-blur-xl sm:p-8"
        >
          {/* Header */}
          <div className="flex items-start justify-between border-b border-slate-800 pb-5">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
                <Calculator className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">Smart Loan & EMI Estimator</h3>
                <p className="text-xs text-slate-400">
                  {bikeName ? `Customized calculation for ${bikeName}` : "Calculate monthly installment, down payment, and interest"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-slate-800/80 p-2 text-slate-400 transition hover:bg-slate-700 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Quick Presets */}
          <div className="mt-4 flex flex-wrap gap-2">
            {[
              { label: "₹1.5 Lakh", price: 150000 },
              { label: "₹2.5 Lakh", price: 250000 },
              { label: "₹4.5 Lakh", price: 450000 },
              { label: "₹8.5 Lakh", price: 850000 },
              { label: "₹15 Lakh", price: 1500000 },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setPrice(p.price)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  price === p.price
                    ? "border border-cyan-400/60 bg-cyan-400/20 text-cyan-200"
                    : "border border-slate-800 bg-slate-950/60 text-slate-400 hover:text-white"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {/* Controls Left Column */}
            <div className="space-y-4">
              {/* Bike Price */}
              <div>
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Ex-Showroom Price</span>
                  <span className="font-mono font-semibold text-white">{formatCurrency(price)}</span>
                </div>
                <input
                  type="range"
                  min={80000}
                  max={3000000}
                  step={10000}
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                  className="mt-2 w-full accent-cyan-400"
                />
              </div>

              {/* Down Payment % */}
              <div>
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Down Payment ({downPaymentPercent}%)</span>
                  <span className="font-mono font-semibold text-cyan-300">
                    {formatCurrency(calculations.downPayment)}
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={60}
                  step={5}
                  value={downPaymentPercent}
                  onChange={(e) => setDownPaymentPercent(Number(e.target.value))}
                  className="mt-2 w-full accent-cyan-400"
                />
              </div>

              {/* Loan Tenure */}
              <div>
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Loan Tenure</span>
                  <span className="font-semibold text-white">{tenureMonths} Months ({tenureMonths / 12} Yrs)</span>
                </div>
                <div className="mt-2 flex gap-1.5">
                  {[12, 24, 36, 48, 60].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setTenureMonths(m)}
                      className={`flex-1 rounded-xl py-2 text-xs font-semibold transition ${
                        tenureMonths === m
                          ? "bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20"
                          : "border border-slate-800 bg-slate-950 text-slate-300 hover:bg-slate-800 hover:text-white"
                      }`}
                    >
                      {m}m
                    </button>
                  ))}
                </div>
              </div>

              {/* Interest Rate */}
              <div>
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Interest Rate (p.a.)</span>
                  <span className="font-mono font-semibold text-white">{interestRate}%</span>
                </div>
                <input
                  type="range"
                  min={7}
                  max={16}
                  step={0.5}
                  value={interestRate}
                  onChange={(e) => setInterestRate(Number(e.target.value))}
                  className="mt-2 w-full accent-cyan-400"
                />
              </div>
            </div>

            {/* Calculations Card Right Column */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-950/70 p-5">
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-slate-400">Estimated Monthly EMI</p>
                <p className="mt-1 font-mono text-3xl font-extrabold text-cyan-400">
                  {formatCurrency(calculations.emi)}
                  <span className="text-xs font-normal text-slate-400"> / month</span>
                </p>
              </div>

              <div className="mt-6 space-y-3 divide-y divide-slate-800/80 text-xs">
                <div className="flex justify-between pt-2">
                  <span className="text-slate-400">Loan Amount (Principal)</span>
                  <span className="font-mono font-semibold text-slate-200">
                    {formatCurrency(calculations.principal)}
                  </span>
                </div>
                <div className="flex justify-between pt-2">
                  <span className="text-slate-400">Total Interest Payable</span>
                  <span className="font-mono font-semibold text-orange-300">
                    {formatCurrency(calculations.totalInterest)}
                  </span>
                </div>
                <div className="flex justify-between pt-2">
                  <span className="text-slate-400">Total Loan Cost</span>
                  <span className="font-mono font-semibold text-white">
                    {formatCurrency(calculations.totalPayment)}
                  </span>
                </div>
              </div>

              {/* Progress Breakdown Bar */}
              <div className="mt-5 space-y-1.5">
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>Principal ({calculations.principalPercent}%)</span>
                  <span>Interest ({calculations.interestPercent}%)</span>
                </div>
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="bg-cyan-400 transition-all duration-300"
                    style={{ width: `${calculations.principalPercent}%` }}
                  />
                  <div
                    className="bg-orange-500 transition-all duration-300"
                    style={{ width: `${calculations.interestPercent}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
