import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Check, Heart, Plus, RefreshCcw, ShoppingCart, Trash2, Trophy } from "lucide-react";
import PageHero from "../components/common/PageHero";
import SectionHeader from "../components/common/SectionHeader";
import EmptyState from "../components/common/EmptyState";
import SmartImage from "../components/common/SmartImage";
import { allBikes } from "../data/bikes";
import {
  clearCompareSlugs,
  getCompareSlugs,
  MAX_COMPARE_BIKES,
  toggleCompareSlug,
  removeCompareSlug,
} from "../utils/compareStorage";
import { formatCurrency } from "../utils/format";
import { useAlert } from "../context/AlertContext";
import { useCart } from "../context/CartContext";
import { HERO_IMAGES } from "../utils/imagePool";

const tableRows = [
  { key: "priceInr", label: "Ex-Showroom Price", format: (bike) => formatCurrency(bike.priceInr), best: "min" },
  { key: "engineCc", label: "Displacement", format: (bike) => `${bike.engineCc} cc`, best: "max" },
  { key: "horsepower", label: "Max Power", format: (bike) => `${bike.horsepower} hp`, best: "max" },
  { key: "torqueNm", label: "Peak Torque", format: (bike) => `${bike.torqueNm} Nm`, best: "max" },
  { key: "mileageKmpl", label: "Fuel Economy", format: (bike) => `${bike.mileageKmpl} kmpl`, best: "max" },
  { key: "topSpeedKph", label: "Top Speed", format: (bike) => `${bike.topSpeedKph} km/h`, best: "max" },
  { key: "kerbWeightKg", label: "Kerb Weight", format: (bike) => `${bike.kerbWeightKg} kg`, best: "min" },
  { key: "seatHeightMm", label: "Seat Height", format: (bike) => `${bike.seatHeightMm} mm`, best: "min" },
  { key: "fuelTankL", label: "Fuel Capacity", format: (bike) => `${bike.fuelTankL} L`, best: "max" },
  { key: "transmission", label: "Gearbox", format: (bike) => bike.transmission, best: null },
  { key: "cooling", label: "Cooling System", format: (bike) => bike.cooling, best: null },
];

function averageScore(parts) {
  if (!parts.length) {
    return 0;
  }
  return parts.reduce((sum, value) => sum + value, 0) / parts.length;
}

function normalizeHigher(value, min, max) {
  if (max === min) {
    return 70;
  }
  const ratio = (value - min) / (max - min);
  return 40 + ratio * 60;
}

function normalizeLower(value, min, max) {
  if (max === min) {
    return 70;
  }
  const ratio = (max - value) / (max - min);
  return 40 + ratio * 60;
}

export default function Compare() {
  const [search, setSearch] = useState("");
  const [compareSlugs, setCompareSlugs] = useState(() => getCompareSlugs());
  const [showDiffsOnly, setShowDiffsOnly] = useState(false);
  const { showAlert } = useAlert();
  const { addToCart, saveForLater } = useCart();

  const selectedBikes = useMemo(
    () => compareSlugs.map((slug) => allBikes.find((bike) => bike.slug === slug)).filter(Boolean),
    [compareSlugs]
  );

  const searchable = useMemo(() => {
    const normalized = search.trim().toLowerCase();
    return allBikes
      .filter((bike) => !compareSlugs.includes(bike.slug))
      .filter((bike) => {
        if (!normalized) {
          return true;
        }
        return `${bike.name} ${bike.brand} ${bike.segmentName}`
          .toLowerCase()
          .includes(normalized);
      })
      .slice(0, 14);
  }, [compareSlugs, search]);

  const scoreBySlug = useMemo(() => {
    if (!selectedBikes.length) {
      return {};
    }

    const range = {
      price: selectedBikes.map((bike) => bike.priceInr),
      mileage: selectedBikes.map((bike) => bike.mileageKmpl),
      power: selectedBikes.map((bike) => bike.horsepower),
      torque: selectedBikes.map((bike) => bike.torqueNm),
      topSpeed: selectedBikes.map((bike) => bike.topSpeedKph),
      weight: selectedBikes.map((bike) => bike.kerbWeightKg),
      seatHeight: selectedBikes.map((bike) => bike.seatHeightMm),
      tank: selectedBikes.map((bike) => bike.fuelTankL),
      rating: selectedBikes.map((bike) => bike.rating),
      inventory: selectedBikes.map((bike) => bike.inventory),
    };

    const bounds = Object.fromEntries(
      Object.entries(range).map(([key, values]) => [key, [Math.min(...values), Math.max(...values)]])
    );

    const bySlug = {};
    for (const bike of selectedBikes) {
      const valueScore = averageScore([
        normalizeLower(bike.priceInr, ...bounds.price),
        normalizeHigher(bike.mileageKmpl, ...bounds.mileage),
        normalizeHigher(bike.rating, ...bounds.rating),
        normalizeHigher(bike.inventory, ...bounds.inventory),
      ]);

      const performanceScore = averageScore([
        normalizeHigher(bike.horsepower, ...bounds.power),
        normalizeHigher(bike.torqueNm, ...bounds.torque),
        normalizeHigher(bike.topSpeedKph, ...bounds.topSpeed),
      ]);

      const comfortScore = averageScore([
        normalizeLower(bike.kerbWeightKg, ...bounds.weight),
        normalizeLower(Math.abs(bike.seatHeightMm - 805), 0, Math.max(1, ...selectedBikes.map((item) => Math.abs(item.seatHeightMm - 805)))),
        normalizeHigher(bike.fuelTankL, ...bounds.tank),
      ]);

      const ownershipScore = averageScore([
        normalizeLower(bike.priceInr, ...bounds.price),
        normalizeHigher(bike.mileageKmpl, ...bounds.mileage),
        normalizeLower(bike.kerbWeightKg, ...bounds.weight),
      ]);

      const overall = valueScore * 0.28 + performanceScore * 0.3 + comfortScore * 0.22 + ownershipScore * 0.2;

      bySlug[bike.slug] = {
        valueScore: Math.round(valueScore),
        performanceScore: Math.round(performanceScore),
        comfortScore: Math.round(comfortScore),
        ownershipScore: Math.round(ownershipScore),
        overallScore: Math.round(overall),
      };
    }

    return bySlug;
  }, [selectedBikes]);

  const bestOverallSlug = useMemo(() => {
    return selectedBikes
      .slice()
      .sort((left, right) => (scoreBySlug[right.slug]?.overallScore || 0) - (scoreBySlug[left.slug]?.overallScore || 0))[0]
      ?.slug;
  }, [scoreBySlug, selectedBikes]);

  // Determine best spec value for each row
  const bestSpecValues = useMemo(() => {
    if (selectedBikes.length <= 1) return {};
    const bests = {};
    for (const row of tableRows) {
      if (!row.best) continue;
      const values = selectedBikes.map((b) => b[row.key]).filter((v) => typeof v === "number");
      if (values.length < 2) continue;
      bests[row.key] = row.best === "min" ? Math.min(...values) : Math.max(...values);
    }
    return bests;
  }, [selectedBikes]);

  const visibleRows = useMemo(() => {
    if (!showDiffsOnly || selectedBikes.length <= 1) return tableRows;
    return tableRows.filter((row) => {
      const firstVal = selectedBikes[0][row.key];
      return selectedBikes.some((b) => b[row.key] !== firstVal);
    });
  }, [selectedBikes, showDiffsOnly]);

  const matrixTemplate = `minmax(180px, 220px) repeat(${Math.max(selectedBikes.length, 1)}, minmax(240px, 1fr))`;
  const matrixMinWidth = 220 + Math.max(selectedBikes.length, 1) * 260;

  const handleToggle = (slug) => {
    const result = toggleCompareSlug(slug, MAX_COMPARE_BIKES);
    setCompareSlugs(result.slugs);

    if (result.status === "added") {
      showAlert("Bike added to compare", "success");
      return;
    }

    if (result.status === "removed") {
      showAlert("Bike removed from compare", "info");
      return;
    }

    showAlert(`Compare list limit is ${MAX_COMPARE_BIKES}`, "error");
  };

  const clearAll = () => {
    setCompareSlugs(clearCompareSlugs());
    showAlert("Compare list cleared", "info");
  };

  return (
    <div className="space-y-10">
      <PageHero
        compact
        badge="Comparison Suite"
        title="Side-by-Side Bike Matrix"
        subtitle={`Benchmark up to ${MAX_COMPARE_BIKES} models with automated spec scoring, winner highlights, and difference diffing.`}
        image={HERO_IMAGES.compare}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full border border-cyan-300/35 bg-cyan-400/10 px-3 py-1 text-cyan-100 font-medium">
              {selectedBikes.length} / {MAX_COMPARE_BIKES} bikes selected
            </span>
            {selectedBikes.length > 0 ? (
              <button
                type="button"
                onClick={clearAll}
                className="bike-tap inline-flex items-center gap-1.5 rounded-full border border-slate-200/20 bg-slate-900/60 px-3.5 py-1 text-slate-200 hover:border-slate-400"
              >
                <RefreshCcw className="h-3.5 w-3.5" />
                Clear all
              </button>
            ) : null}
          </div>

          {selectedBikes.length > 1 ? (
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-1.5 text-xs text-slate-200 hover:border-cyan-400/50">
              <input
                type="checkbox"
                checked={showDiffsOnly}
                onChange={(e) => setShowDiffsOnly(e.target.checked)}
                className="h-4 w-4 accent-cyan-400 rounded"
              />
              Show differences only
            </label>
          ) : null}
        </div>
      </PageHero>

      <section className="grid gap-6 xl:grid-cols-[340px_1fr]">
        <aside className="rounded-3xl border border-slate-200/10 bg-slate-900/65 p-4 shadow-xl">
          <SectionHeader
            eyebrow="Selector"
            title="Add to Compare"
            subtitle="Search or tap to add bikes to your comparison matrix."
          />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search bike to compare"
            className="w-full rounded-xl border border-slate-200/15 bg-slate-950/60 px-4 py-3 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-cyan-400/50"
          />

          <div className="mt-4 max-h-[620px] space-y-2 overflow-y-auto pr-1 scrollbar-thin">
            {searchable.map((bike) => (
              <button
                key={bike.slug}
                type="button"
                onClick={() => handleToggle(bike.slug)}
                className="bike-tap flex w-full items-center gap-3 rounded-2xl border border-slate-200/10 bg-slate-950/45 p-2 text-left hover:border-cyan-400/30 hover:bg-slate-900"
              >
                <SmartImage
                  src={bike.image}
                  alt={bike.name}
                  wrapperClassName="h-16 w-20 rounded-lg overflow-hidden bg-slate-900/70"
                  className="h-16 w-20 object-contain p-1"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-white">{bike.name}</p>
                  <p className="truncate text-xs text-slate-400">
                    {bike.brand} • {bike.engineCc}cc • {bike.segmentName}
                  </p>
                  <p className="text-xs font-bold text-orange-300">{formatCurrency(bike.priceInr)}</p>
                </div>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-300/35 bg-cyan-400/10 text-cyan-200 hover:bg-cyan-400/20">
                  <Plus className="h-4 w-4" />
                </span>
              </button>
            ))}
          </div>
        </aside>

        <div className="space-y-5">
          {selectedBikes.length === 0 ? (
            <EmptyState
              title="No bikes selected"
              description="Add at least 2 bikes from the selector panel to compare specs."
              action={
                <Link to="/browse" className="rounded-xl border border-slate-200/20 px-4 py-2 text-sm text-slate-100 hover:border-slate-400">
                  Browse catalog
                </Link>
              }
            />
          ) : (
            <div className="space-y-6">
              {/* Score Snapshot Cards */}
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {selectedBikes.map((bike) => {
                  const score = scoreBySlug[bike.slug] || {};
                  const isTop = bike.slug === bestOverallSlug;
                  return (
                    <article
                      key={`score-${bike.slug}`}
                      className={`rounded-2xl border p-4 shadow-lg transition ${
                        isTop
                          ? "border-amber-300/60 bg-amber-400/10 shadow-amber-500/10"
                          : "border-slate-200/10 bg-slate-900/60"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-white">{bike.name}</p>
                          <p className="text-xs text-slate-300">{bike.brand} • {bike.segmentName}</p>
                        </div>
                        {isTop ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/50 bg-amber-400/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-amber-200">
                            <Trophy className="h-3.5 w-3.5 text-amber-300" />
                            Best Value
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                        <div className="rounded-lg border border-slate-200/10 bg-slate-950/45 px-2 py-1.5">
                          <p className="text-slate-400">Value</p>
                          <p className="font-semibold text-cyan-100">{score.valueScore || 0}/100</p>
                        </div>
                        <div className="rounded-lg border border-slate-200/10 bg-slate-950/45 px-2 py-1.5">
                          <p className="text-slate-400">Power</p>
                          <p className="font-semibold text-cyan-100">{score.performanceScore || 0}/100</p>
                        </div>
                        <div className="rounded-lg border border-slate-200/10 bg-slate-950/45 px-2 py-1.5">
                          <p className="text-slate-400">Comfort</p>
                          <p className="font-semibold text-cyan-100">{score.comfortScore || 0}/100</p>
                        </div>
                        <div className="rounded-lg border border-slate-200/10 bg-slate-950/45 px-2 py-1.5">
                          <p className="text-slate-400">Economy</p>
                          <p className="font-semibold text-cyan-100">{score.ownershipScore || 0}/100</p>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between rounded-lg border border-orange-300/35 bg-orange-400/10 px-3 py-2">
                        <p className="text-xs uppercase tracking-[0.08em] text-orange-200">Overall Benchmark</p>
                        <p className="text-lg font-bold text-orange-300">{score.overallScore || 0}/100</p>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Full Matrix Table */}
              <div className="overflow-x-auto rounded-3xl border border-slate-200/10 bg-slate-900/65 shadow-2xl">
                <div
                  className="grid"
                  style={{
                    gridTemplateColumns: matrixTemplate,
                    minWidth: `${matrixMinWidth}px`,
                  }}
                >
                  {/* Column Headers */}
                  <div className="flex flex-col justify-end px-5 py-4 text-xs font-semibold uppercase tracking-[0.14em] text-slate-400 bg-slate-950/60">
                    <span>Feature Benchmark</span>
                    {showDiffsOnly ? (
                      <span className="text-[10px] text-cyan-300 font-normal mt-1">Showing differing specs only</span>
                    ) : null}
                  </div>
                  {selectedBikes.map((bike) => (
                    <div
                      key={`head-${bike.slug}`}
                      className="border-l border-slate-200/10 bg-slate-950/60 p-4"
                    >
                      <SmartImage
                        src={bike.image}
                        alt={bike.name}
                        wrapperClassName="h-32 w-full rounded-xl overflow-hidden bg-slate-900/70"
                        className="h-32 w-full object-contain p-2"
                      />
                      <div className="mt-2.5">
                        <Link
                          to={`/bike/${bike.brandSlug}/${bike.slug}`}
                          className="group inline-flex items-center gap-1 text-base font-semibold text-white hover:text-cyan-300"
                        >
                          {bike.name}
                          <ArrowUpRight className="h-3.5 w-3.5 opacity-60 group-hover:opacity-100" />
                        </Link>
                        <p className="text-xs text-slate-400">{bike.brand} • {bike.segmentName}</p>
                        <p className="text-sm font-bold text-orange-300 mt-1">{formatCurrency(bike.priceInr)}</p>
                      </div>

                      {/* Quick Actions */}
                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            addToCart(bike);
                            showAlert(`${bike.name} added to cart`, "success");
                          }}
                          className="bike-tap inline-flex items-center gap-1 rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-2 py-1 text-[11px] font-medium text-cyan-200 hover:bg-cyan-400/20"
                        >
                          <ShoppingCart className="h-3 w-3" />
                          Cart
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            saveForLater(bike);
                            showAlert(`${bike.name} saved`, "info");
                          }}
                          className="bike-tap inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/60 px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
                        >
                          <Heart className="h-3 w-3" />
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCompareSlugs(removeCompareSlug(bike.slug));
                            showAlert(`${bike.name} removed`, "info");
                          }}
                          className="bike-tap inline-flex items-center gap-1 rounded-lg border border-rose-300/35 bg-rose-400/10 px-2 py-1 text-[11px] text-rose-200 hover:bg-rose-500/20"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}

                  {/* Benchmark score row */}
                  <div className="border-t border-slate-200/10 bg-slate-950/45 px-5 py-3 text-sm font-semibold text-slate-200 flex items-center">
                    Overall Benchmark
                  </div>
                  {selectedBikes.map((bike) => (
                    <div
                      key={`overall-${bike.slug}`}
                      className="border-l border-t border-slate-200/10 px-4 py-3 text-sm font-bold text-orange-200 flex items-center justify-between"
                    >
                      <span>{(scoreBySlug[bike.slug]?.overallScore || 0)} / 100</span>
                      {bike.slug === bestOverallSlug ? (
                        <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] text-amber-200">Winner</span>
                      ) : null}
                    </div>
                  ))}

                  {/* Spec Rows */}
                  {visibleRows.map((row) => {
                    const bestVal = bestSpecValues[row.key];
                    return (
                      <React.Fragment key={row.key}>
                        <div className="border-t border-slate-200/10 bg-slate-950/45 px-5 py-3 text-sm font-medium text-slate-300 flex items-center">
                          {row.label}
                        </div>
                        {selectedBikes.map((bike) => {
                          const isBest = bestVal !== undefined && bike[row.key] === bestVal;
                          return (
                            <div
                              key={`${row.key}-${bike.slug}`}
                              className={`border-l border-t border-slate-200/10 px-4 py-3 text-sm flex items-center justify-between ${
                                isBest
                                  ? "bg-emerald-500/10 text-emerald-200 font-semibold"
                                  : "text-slate-300"
                              }`}
                            >
                              <span>{row.format(bike)}</span>
                              {isBest ? (
                                <span className="inline-flex items-center gap-0.5 rounded-full border border-emerald-400/30 bg-emerald-400/20 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-emerald-200">
                                  <Check className="h-2.5 w-2.5" /> Best
                                </span>
                              ) : null}
                            </div>
                          );
                        })}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
