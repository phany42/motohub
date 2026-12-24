import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Check,
  Compass,
  Filter,
  Layers,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import PageHero from "../components/common/PageHero";
import SectionHeader from "../components/common/SectionHeader";
import SmartImage from "../components/common/SmartImage";
import { brandShowcase, getBrandBikes } from "../data/bikes";
import { formatCurrency } from "../utils/format";

export default function BrandsList() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [countryFilter, setCountryFilter] = useState("all");
  const [segmentFilter, setSegmentFilter] = useState("all");
  const [sortBy, setSortBy] = useState("models-desc");

  // Distinct countries with icons/counts
  const countries = useMemo(() => {
    const counts = {};
    brandShowcase.forEach((b) => {
      counts[b.country] = (counts[b.country] || 0) + 1;
    });
    return [
      { id: "all", label: "All Regions", count: brandShowcase.length },
      ...Object.keys(counts).map((c) => ({ id: c, label: c, count: counts[c] })),
    ];
  }, []);

  // Distinct segments
  const segments = useMemo(() => {
    const set = new Set();
    brandShowcase.forEach((b) => b.topSegments.forEach((s) => set.add(s)));
    return ["all", ...Array.from(set)];
  }, []);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    let list = brandShowcase.filter((brand) => {
      const matchesCountry = countryFilter === "all" ? true : brand.country === countryFilter;
      const matchesSegment =
        segmentFilter === "all" ? true : brand.topSegments.includes(segmentFilter);
      const matchesQuery = normalized
        ? `${brand.name} ${brand.focus} ${brand.country} ${brand.tagline} ${brand.topSegments.join(" ")}`
            .toLowerCase()
            .includes(normalized)
        : true;

      return matchesCountry && matchesSegment && matchesQuery;
    });

    // Sorting
    list = [...list].sort((a, b) => {
      if (sortBy === "models-desc") return b.models - a.models;
      if (sortBy === "price-asc") return a.avgPrice - b.avgPrice;
      if (sortBy === "price-desc") return b.avgPrice - a.avgPrice;
      if (sortBy === "name-asc") return a.name.localeCompare(b.name);
      if (sortBy === "founded-asc") return a.founded - b.founded;
      return 0;
    });

    return list;
  }, [countryFilter, query, segmentFilter, sortBy]);

  const hasActiveFilters = query || countryFilter !== "all" || segmentFilter !== "all" || sortBy !== "models-desc";

  const handleResetFilters = () => {
    setQuery("");
    setCountryFilter("all");
    setSegmentFilter("all");
    setSortBy("models-desc");
  };

  return (
    <div className="space-y-12">
      <PageHero
        compact
        badge="Brand Garage"
        title="Global Manufacturer Registry"
        subtitle="Explore brand DNA, heritage, lineup depth, and market focus across world-leading motorcycle makers."
      >
        <div className="space-y-4">
          {/* Main search + Controls row */}
          <div className="grid gap-3 lg:grid-cols-[1.4fr_0.8fr_0.8fr]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search brands, technology, country, heritage..."
                className="w-full rounded-2xl border border-slate-200/15 bg-slate-950/70 pl-10 pr-4 py-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-cyan-400/50 focus:bg-slate-950"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-slate-800 p-1 text-xs text-slate-300 hover:text-white"
                >
                  ✕
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Sort:</span>
              <select
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
                className="w-full rounded-2xl border border-slate-200/15 bg-slate-950/70 px-3.5 py-3 text-sm text-slate-100 outline-none transition focus:border-cyan-400/50"
              >
                <option value="models-desc">Most Models</option>
                <option value="price-asc">Avg Price: Low to High</option>
                <option value="price-desc">Avg Price: High to Low</option>
                <option value="name-asc">Alphabetical (A - Z)</option>
                <option value="founded-asc">Heritage (Oldest First)</option>
              </select>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/10 bg-slate-950/50 px-4 py-3">
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <Sparkles className="h-4 w-4 text-cyan-400" />
                <span>
                  Showing <strong className="text-white">{filtered.length}</strong> of {brandShowcase.length} brands
                </span>
              </div>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="flex items-center gap-1 text-xs font-medium text-cyan-400 transition hover:text-cyan-300"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Quick Region Pill Bar */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="mr-1 text-xs uppercase tracking-wider text-slate-400">Region:</span>
            {countries.map((c) => {
              const active = countryFilter === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCountryFilter(c.id)}
                  className={`bike-tap rounded-full px-3 py-1 text-xs font-medium transition ${
                    active
                      ? "border border-cyan-400/60 bg-cyan-400/20 text-cyan-200 shadow-sm shadow-cyan-500/20"
                      : "border border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700 hover:text-white"
                  }`}
                >
                  {c.label} ({c.count})
                </button>
              );
            })}
          </div>

          {/* Quick Segment Filter Pill Bar */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs uppercase tracking-wider text-slate-400">Segment:</span>
            {segments.map((s) => {
              const active = segmentFilter === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSegmentFilter(s)}
                  className={`bike-tap rounded-full px-3 py-1 text-xs uppercase tracking-wider transition ${
                    active
                      ? "border border-orange-500/60 bg-orange-500/20 text-orange-200 shadow-sm shadow-orange-500/20"
                      : "border border-slate-800/80 bg-slate-900/40 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                  }`}
                >
                  {s === "all" ? "All Segments" : s}
                </button>
              );
            })}
          </div>
        </div>
      </PageHero>

      {/* Brand Grid Section */}
      <section>
        <SectionHeader
          eyebrow="Portfolio"
          title="Manufacturer Lineups"
          subtitle="Click on any brand to view full technical specs, model lineups, and showroom pricing."
        />

        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center">
            <Compass className="mx-auto h-12 w-12 text-slate-600" />
            <h3 className="mt-4 text-lg font-semibold text-white">No brands match your filters</h3>
            <p className="mt-1 text-sm text-slate-400">
              Try resetting your search query or region/segment filters.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
            >
              <RotateCcw className="h-4 w-4" />
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((brand) => {
              const bikes = getBrandBikes(brand.slug);
              const minPrice = Math.min(...bikes.map((bike) => bike.priceInr));
              const maxPrice = Math.max(...bikes.map((bike) => bike.priceInr));
              const topBike = [...bikes].sort((a, b) => b.horsepower - a.horsepower)[0];

              return (
                <div
                  key={brand.slug}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-800/80 bg-slate-900/85 transition-all duration-300 hover:-translate-y-1 hover:border-slate-700 hover:shadow-2xl hover:shadow-slate-950/80"
                  style={{
                    borderColor: `${brand.accent}20`,
                  }}
                >
                  {/* Top Logo Stage Banner */}
                  <div
                    className="relative flex h-48 w-full items-center justify-center overflow-hidden border-b border-slate-800/60 p-6"
                    style={{
                      background: `radial-gradient(circle at 50% 50%, ${brand.accent}18 0%, #070c16 85%)`,
                    }}
                  >
                    {/* Subtle grid pattern background */}
                    <div
                      className="pointer-events-none absolute inset-0 opacity-20"
                      style={{
                        backgroundImage:
                          "radial-gradient(circle, rgba(255,255,255,0.15) 1px, transparent 1px)",
                        backgroundSize: "20px 20px",
                      }}
                    />

                    {/* Country Badge */}
                    <span className="absolute left-4 top-4 z-10 flex items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/85 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-200 backdrop-blur-md">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: brand.accent }}
                      />
                      {brand.country}
                    </span>

                    {/* Heritage Year */}
                    <span className="absolute right-4 top-4 z-10 rounded-full border border-slate-700/60 bg-slate-950/70 px-2.5 py-1 text-[10px] font-mono tracking-wider text-slate-400">
                      EST. {brand.founded}
                    </span>

                    {/* Logo Image */}
                    <div className="relative z-0 flex h-full w-full items-center justify-center transition-transform duration-300 group-hover:scale-105">
                      <SmartImage
                        src={brand.logoImage || brand.heroImage}
                        alt={`${brand.name} official logo`}
                        wrapperClassName="h-full w-full flex items-center justify-center"
                        className="max-h-28 w-auto max-w-[85%] object-contain drop-shadow-[0_4px_16px_rgba(0,0,0,0.6)]"
                      />
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="flex flex-1 flex-col justify-between space-y-4 p-6">
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <Link
                            to={`/brands/${brand.slug}`}
                            className="text-2xl font-bold tracking-tight text-white transition hover:text-cyan-400"
                          >
                            {brand.name}
                          </Link>
                          <p className="text-sm font-medium text-slate-300">{brand.tagline}</p>
                        </div>
                        <div
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition group-hover:scale-110"
                          style={{
                            backgroundColor: `${brand.accent}25`,
                            border: `1px solid ${brand.accent}55`,
                            color: brand.accent,
                          }}
                        >
                          <Layers className="h-4 w-4" />
                        </div>
                      </div>

                      <p className="line-clamp-2 text-xs leading-relaxed text-slate-400">
                        {brand.focus}
                      </p>
                    </div>

                    {/* Key Metrics Dashboard */}
                    <div className="space-y-2 rounded-2xl border border-slate-800/80 bg-slate-950/60 p-3.5">
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <p className="text-[10px] uppercase tracking-[0.12em] text-slate-400">Lineup</p>
                          <p className="font-semibold text-slate-100">{brand.models} Models</p>
                        </div>
                        <div>
                          <p className="text-[10px] uppercase tracking-[0.12em] text-slate-400">Avg Value</p>
                          <p className="font-semibold text-slate-100">{formatCurrency(brand.avgPrice)}</p>
                        </div>
                        <div className="col-span-2 pt-1 border-t border-slate-800/60">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-[10px] uppercase tracking-[0.12em] text-slate-400">Range</span>
                            <span className="font-mono text-slate-200">
                              {formatCurrency(minPrice)} - {formatCurrency(maxPrice)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Segment Pills */}
                    <div className="flex flex-wrap gap-1.5">
                      {brand.topSegments.map((segment) => (
                        <button
                          key={`${brand.slug}-${segment}`}
                          type="button"
                          onClick={() => setSegmentFilter(segment)}
                          className="rounded-lg border border-slate-700/60 bg-slate-800/40 px-2 py-0.5 text-[10px] uppercase tracking-wider text-slate-300 transition hover:border-cyan-400/50 hover:bg-cyan-950/30 hover:text-cyan-200"
                        >
                          {segment}
                        </button>
                      ))}
                    </div>

                    {/* Action Bar */}
                    <div className="flex items-center gap-2 pt-2">
                      <Link
                        to={`/brands/${brand.slug}`}
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-800/90 py-2.5 text-xs font-semibold text-white transition hover:bg-cyan-500 hover:text-slate-950 hover:shadow-lg hover:shadow-cyan-500/25"
                      >
                        <span>Explore Lineup ({brand.models})</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      {topBike && (
                        <Link
                          to={`/bike/${topBike.brandSlug}/${topBike.slug}`}
                          title={`View flagship: ${topBike.name} (${topBike.horsepower} hp)`}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700/60 bg-slate-800/40 text-slate-300 transition hover:border-orange-500/50 hover:bg-orange-500/20 hover:text-orange-300"
                        >
                          <TrendingUp className="h-4 w-4" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
