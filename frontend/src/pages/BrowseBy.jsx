import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, RefreshCw, SlidersHorizontal, X } from "lucide-react";
import SectionHeader from "../components/common/SectionHeader";
import BikeCard from "../components/bikes/BikeCard";
import EmptyState from "../components/common/EmptyState";
import { brandShowcase, budgetBands, filterBikes, segmentList } from "../data/bikes";

const PAGE_SIZE = 12;

const ccPresets = [
  { label: "All CC", min: 0, max: 1800 },
  { label: "Under 200cc", min: 0, max: 200 },
  { label: "200-400cc", min: 200, max: 400 },
  { label: "400-800cc", min: 400, max: 800 },
  { label: "800cc+", min: 800, max: 1800 },
];

export default function BrowseBy() {
  const [search, setSearch] = useState("");
  const [brandSlug, setBrandSlug] = useState("all");
  const [segment, setSegment] = useState("all");
  const [budget, setBudget] = useState("all");
  const [minCc, setMinCc] = useState(0);
  const [maxCc, setMaxCc] = useState(1800);
  const [sortBy, setSortBy] = useState("score");
  const [page, setPage] = useState(1);

  const selectedBudget = budgetBands.find((band) => band.slug === budget) ?? null;

  const filtered = useMemo(() => {
    const list = filterBikes({
      brandSlug: brandSlug === "all" ? undefined : brandSlug,
      segment: segment === "all" ? undefined : segment,
      minPrice: selectedBudget?.min,
      maxPrice: selectedBudget?.max,
      minCc,
      maxCc,
      search,
    });

    const sorted = [...list].sort((a, b) => {
      if (sortBy === "price-low") return a.priceInr - b.priceInr;
      if (sortBy === "price-high") return b.priceInr - a.priceInr;
      if (sortBy === "power") return b.horsepower - a.horsepower;
      if (sortBy === "mileage") return b.mileageKmpl - a.mileageKmpl;
      if (sortBy === "speed") return b.topSpeedKph - a.topSpeedKph;
      return (b.rating || 0) - (a.rating || 0);
    });

    return sorted;
  }, [brandSlug, segment, selectedBudget, minCc, maxCc, search, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const resetFilters = () => {
    setSearch("");
    setBrandSlug("all");
    setSegment("all");
    setBudget("all");
    setMinCc(0);
    setMaxCc(1800);
    setSortBy("score");
    setPage(1);
  };

  React.useEffect(() => {
    setPage(1);
  }, [brandSlug, segment, budget, minCc, maxCc, search, sortBy]);

  const activeFilterCount =
    (search ? 1 : 0) +
    (brandSlug !== "all" ? 1 : 0) +
    (segment !== "all" ? 1 : 0) +
    (budget !== "all" ? 1 : 0) +
    (minCc > 0 || maxCc < 1800 ? 1 : 0);

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-slate-200/10 bg-slate-900/65 p-4 sm:p-6 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4">
          <SectionHeader
            eyebrow="Catalog Engine"
            title="Browse & Filter Bikes"
            subtitle="Search across Indian and international motorcycle lineups."
          />
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-[0.1em] text-slate-400">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-xl border border-slate-200/15 bg-slate-950/70 px-3 py-1.5 text-xs font-medium text-slate-100 outline-none hover:border-slate-200/30"
            >
              <option value="score">Top Rated</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="power">Highest Power (HP)</option>
              <option value="mileage">Best Mileage</option>
              <option value="speed">Top Speed</option>
            </select>
          </div>
        </div>

        {/* Quick Segment Filter Pills */}
        <div className="mb-4 flex flex-wrap items-center gap-1.5 pb-3 border-b border-slate-800/80">
          <button
            type="button"
            onClick={() => setSegment("all")}
            className={`bike-tap rounded-xl px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.08em] transition ${
              segment === "all"
                ? "bg-cyan-400 text-slate-950 shadow-md shadow-cyan-500/20"
                : "border border-slate-700/50 bg-slate-950/40 text-slate-300 hover:border-slate-500 hover:text-white"
            }`}
          >
            All Segments
          </button>
          {segmentList.map((item) => (
            <button
              key={item.slug}
              type="button"
              onClick={() => setSegment(item.slug)}
              className={`bike-tap rounded-xl px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.08em] transition ${
                segment === item.slug
                  ? "bg-cyan-400 text-slate-950 shadow-md shadow-cyan-500/20"
                  : "border border-slate-700/50 bg-slate-950/40 text-slate-300 hover:border-slate-500 hover:text-white"
              }`}
            >
              {item.name}
            </button>
          ))}
        </div>

        {/* Core Dropdowns & Search */}
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="relative">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search model, brand, segment"
              className="w-full rounded-xl border border-slate-200/15 bg-slate-950/60 px-4 py-3 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-cyan-400/50"
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>

          <select
            value={brandSlug}
            onChange={(event) => setBrandSlug(event.target.value)}
            className="rounded-xl border border-slate-200/15 bg-slate-950/60 px-4 py-3 text-sm text-slate-100 outline-none focus:border-cyan-400/50"
          >
            <option value="all">All Brands ({brandShowcase.length})</option>
            {brandShowcase.map((brand) => (
              <option key={brand.slug} value={brand.slug}>
                {brand.name}
              </option>
            ))}
          </select>

          <select
            value={segment}
            onChange={(event) => setSegment(event.target.value)}
            className="rounded-xl border border-slate-200/15 bg-slate-950/60 px-4 py-3 text-sm text-slate-100 outline-none focus:border-cyan-400/50"
          >
            <option value="all">All Segments</option>
            {segmentList.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>

          <select
            value={budget}
            onChange={(event) => setBudget(event.target.value)}
            className="rounded-xl border border-slate-200/15 bg-slate-950/60 px-4 py-3 text-sm text-slate-100 outline-none focus:border-cyan-400/50"
          >
            <option value="all">All Budgets</option>
            {budgetBands.map((band) => (
              <option key={band.slug} value={band.slug}>
                {band.name}
              </option>
            ))}
          </select>
        </div>

        {/* Displacement Range & Presets */}
        <div className="mt-4 rounded-2xl border border-slate-200/10 bg-slate-950/45 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
            <span className="text-xs uppercase tracking-[0.1em] text-slate-400">Engine Displacement Presets</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {ccPresets.map((preset) => {
                const isActive = minCc === preset.min && maxCc === preset.max;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setMinCc(preset.min);
                      setMaxCc(preset.max);
                    }}
                    className={`bike-tap rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                      isActive
                        ? "bg-orange-400 text-slate-950 font-bold"
                        : "border border-slate-700/60 bg-slate-900/60 text-slate-300 hover:border-slate-500"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="mt-2 grid gap-4 md:grid-cols-2">
            <label className="text-xs text-slate-300">
              Min displacement: <span className="font-semibold text-cyan-200">{minCc} cc</span>
              <input
                type="range"
                min={0}
                max={1800}
                step={10}
                value={minCc}
                onChange={(event) => setMinCc(Number(event.target.value))}
                className="mt-2 w-full accent-cyan-400"
              />
            </label>
            <label className="text-xs text-slate-300">
              Max displacement: <span className="font-semibold text-orange-200">{maxCc} cc</span>
              <input
                type="range"
                min={0}
                max={1800}
                step={10}
                value={maxCc}
                onChange={(event) => setMaxCc(Number(event.target.value))}
                className="mt-2 w-full accent-orange-400"
              />
            </label>
          </div>
        </div>

        {/* Filter Summary & Active Pills */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-200">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {filtered.length} bikes matched
            </span>
            {brandSlug !== "all" ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-800/70 px-2.5 py-0.5 text-xs text-slate-200">
                Brand: {brandSlug}
                <button type="button" onClick={() => setBrandSlug("all")} className="hover:text-red-400">
                  <X className="h-3 w-3" />
                </button>
              </span>
            ) : null}
            {segment !== "all" ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-800/70 px-2.5 py-0.5 text-xs text-slate-200">
                Segment: {segment}
                <button type="button" onClick={() => setSegment("all")} className="hover:text-red-400">
                  <X className="h-3 w-3" />
                </button>
              </span>
            ) : null}
            {budget !== "all" ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-800/70 px-2.5 py-0.5 text-xs text-slate-200">
                Budget: {selectedBudget?.name || budget}
                <button type="button" onClick={() => setBudget("all")} className="hover:text-red-400">
                  <X className="h-3 w-3" />
                </button>
              </span>
            ) : null}
          </div>

          {activeFilterCount > 0 ? (
            <button
              type="button"
              onClick={resetFilters}
              className="bike-tap inline-flex items-center gap-1 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/20"
            >
              <RefreshCw className="h-3 w-3" />
              Reset all filters
            </button>
          ) : null}
        </div>
      </section>

      <section>
        <SectionHeader
          eyebrow="Results"
          title="Filtered Catalog"
          subtitle="Use compare and saved lists as you shortlist."
        />

        {currentItems.length === 0 ? (
          <EmptyState
            title="No bikes found"
            description="Try widening budget or engine range filters."
            action={
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-xl border border-slate-200/20 px-4 py-2 text-sm text-slate-100"
              >
                Reset filters
              </button>
            }
          />
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {currentItems.map((bike) => (
                <BikeCard key={bike.slug} bike={bike} compact />
              ))}
            </div>

            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200/20 px-3 py-2 text-sm text-slate-100 hover:bg-slate-800"
              >
                <ChevronLeft className="h-4 w-4" />
                Prev
              </button>
              <p className="text-sm text-slate-300">
                Page {page} of {totalPages}
              </p>
              <button
                type="button"
                onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200/20 px-3 py-2 text-sm text-slate-100 hover:bg-slate-800"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
