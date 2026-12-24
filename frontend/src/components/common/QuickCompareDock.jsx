import React, { useEffect, useState, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, ChevronUp, Plus, Trash2, X, Zap } from "lucide-react";
import {
  clearCompareSlugs,
  getCompareSlugs,
  removeCompareSlug,
  addCompareSlug,
  MAX_COMPARE_BIKES,
} from "../../utils/compareStorage";
import { allBikes } from "../../data/bikes";
import { formatCurrency } from "../../utils/format";
import SmartImage from "./SmartImage";

export default function QuickCompareDock() {
  const location = useLocation();
  const [slugs, setSlugs] = useState(() => getCompareSlugs());
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isMinimized, setIsMinimized] = useState(false);

  useEffect(() => {
    const handleSync = () => setSlugs(getCompareSlugs());
    window.addEventListener("motohub:compare-change", handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      window.removeEventListener("motohub:compare-change", handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, []);

  // Bikes currently in compare dock
  const comparedBikes = useMemo(() => {
    return slugs.map((slug) => allBikes.find((b) => b.slug === slug)).filter(Boolean);
  }, [slugs]);

  // Candidates for adding
  const addCandidates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allBikes
      .filter((b) => !slugs.includes(b.slug))
      .filter((b) => (q ? `${b.name} ${b.brand}`.toLowerCase().includes(q) : true))
      .slice(0, 5);
  }, [searchQuery, slugs]);

  // Hide on /compare page or when no bikes selected
  if (location.pathname === "/compare" || slugs.length === 0) {
    return null;
  }

  return (
    <AnimatePresence>
      <motion.aside
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 80, opacity: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 28 }}
        className="fixed bottom-4 left-1/2 z-40 w-[95%] max-w-4xl -translate-x-1/2"
        aria-label="Active comparison dock"
      >
        <div className="overflow-hidden rounded-2xl border border-cyan-500/35 bg-slate-950/90 shadow-2xl shadow-cyan-950/60 backdrop-blur-xl">
          {/* Top Bar / Header */}
          <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
              <span className="font-semibold uppercase tracking-wider text-cyan-200">
                Compare Dock
              </span>
              <span className="rounded-full bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                {comparedBikes.length}/{MAX_COMPARE_BIKES}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsMinimized(!isMinimized)}
                className="flex items-center gap-1 rounded-lg px-2 py-0.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
              >
                <ChevronUp className={`h-3 w-3 transition-transform ${isMinimized ? "" : "rotate-180"}`} />
                <span>{isMinimized ? "Expand" : "Minimize"}</span>
              </button>
              <button
                type="button"
                onClick={() => clearCompareSlugs()}
                className="flex items-center gap-1 rounded-lg px-2 py-0.5 text-slate-400 transition hover:bg-rose-500/20 hover:text-rose-300"
              >
                <Trash2 className="h-3 w-3" />
                <span>Clear</span>
              </button>
            </div>
          </div>

          {/* Main Content (when expanded) */}
          {!isMinimized && (
            <div className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between">
              {/* Bike Thumbnails & Mini-Specs */}
              <div className="flex flex-1 flex-wrap items-center gap-3">
                {comparedBikes.map((bike) => (
                  <div
                    key={bike.slug}
                    className="group relative flex items-center gap-2.5 rounded-xl border border-slate-800/80 bg-slate-900/80 p-2 pr-3 transition hover:border-slate-700"
                  >
                    <div className="h-10 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-950">
                      <SmartImage
                        src={bike.image}
                        alt={bike.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 pr-2">
                      <p className="truncate text-xs font-semibold text-white">{bike.name}</p>
                      <p className="text-[11px] font-mono text-cyan-300">
                        {formatCurrency(bike.priceInr)} • {bike.horsepower} hp
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeCompareSlug(bike.slug)}
                      className="rounded-full p-1 text-slate-500 transition hover:bg-rose-500/20 hover:text-rose-300"
                      title="Remove bike from comparison"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}

                {/* Add Bike Button (if < MAX_COMPARE_BIKES) */}
                {comparedBikes.length < MAX_COMPARE_BIKES && (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setSearchOpen(!searchOpen)}
                      className="flex h-12 items-center gap-2 rounded-xl border border-dashed border-slate-700 bg-slate-900/40 px-3 text-xs text-slate-400 transition hover:border-cyan-400 hover:text-cyan-300"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Bike</span>
                    </button>

                    {/* Quick Search Popover */}
                    {searchOpen && (
                      <div className="absolute bottom-full left-0 mb-2 w-64 rounded-2xl border border-slate-700 bg-slate-950 p-2 shadow-2xl backdrop-blur-xl">
                        <input
                          autoFocus
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search bike..."
                          className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none focus:border-cyan-400"
                        />
                        <div className="mt-2 space-y-1 max-h-40 overflow-y-auto">
                          {addCandidates.map((candidate) => (
                            <button
                              key={candidate.slug}
                              type="button"
                              onClick={() => {
                                addCompareSlug(candidate.slug);
                                setSearchQuery("");
                                setSearchOpen(false);
                              }}
                              className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition hover:bg-cyan-500/15 hover:text-cyan-200"
                            >
                              <span className="truncate">{candidate.name}</span>
                              <span className="font-mono text-[10px] text-slate-400">
                                {formatCurrency(candidate.priceInr)}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Action Button */}
              <div className="flex shrink-0 items-center gap-2">
                <Link
                  to="/compare"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2.5 text-xs font-bold text-slate-950 transition hover:from-cyan-400 hover:to-blue-500 hover:shadow-lg hover:shadow-cyan-500/25"
                >
                  <Zap className="h-3.5 w-3.5 fill-slate-950" />
                  <span>Compare Matrix ({comparedBikes.length})</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </motion.aside>
    </AnimatePresence>
  );
}
