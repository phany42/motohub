import React, { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Clock,
  MapPin,
  RefreshCw,
  Search,
  X,
  CalendarPlus,
  Download,
  Share2,
  Check,
  Flag,
  Radio,
} from "lucide-react";
import PageHero from "../components/common/PageHero";
import SectionHeader from "../components/common/SectionHeader";
import EmptyState from "../components/common/EmptyState";
import SmartImage from "../components/common/SmartImage";
import BikeGearLoader from "../components/animation/BikeGearLoader";
import { useAlert } from "../context/AlertContext";
import { getContent, getLiveEvents } from "../services/apiClient";
import { eventTypes } from "../data/events";
import { formatCurrency, formatDate } from "../utils/format";
import { HERO_IMAGES, getLiveEventImage, getCmsEventImage } from "../utils/imagePool";

function parseRoundAndSession(item) {
  let round = "";
  let session = "";
  if (item.description) {
    const roundMatch = item.description.match(/Round:\s*([^\n\r]+)/i);
    const sessionMatch = item.description.match(/Session:\s*([^\n\r]+)/i);
    if (roundMatch) round = roundMatch[1].trim();
    if (sessionMatch) session = sessionMatch[1].trim();
  }
  return { round, session };
}

function normalizeLiveEvent(item) {
  const { round, session } = parseRoundAndSession(item);
  const series = String(item.series || "Race").toUpperCase();

  return {
    id: item.id,
    name: item.name,
    series,
    round,
    session: session || item.name,
    city: item.location || "TBA",
    country: series === "MOTOGP" || series === "WSBK" ? "World Championship" : "Global",
    startDate: item.startDate,
    endDate: item.endDate,
    type: series,
    entryFeeInr: 0,
    summary: item.description || `${series} official championship race calendar session.`,
    highlights: [
      series,
      round || "Championship Round",
      session || "Official Session",
    ].filter(Boolean),
    image: getLiveEventImage(item),
    isLiveFeed: true,
  };
}

function normalizeCmsEvent(item) {
  return {
    id: item.id,
    name: item.name,
    series: "COMMUNITY",
    round: "",
    session: item.type,
    city: item.city,
    country: item.country,
    startDate: item.startDate,
    endDate: item.endDate,
    type: item.type,
    entryFeeInr: Number(item.entryFeeInr || 0),
    summary: item.summary,
    highlights: Array.isArray(item.highlights) ? item.highlights : [],
    image: getCmsEventImage(item),
    isLiveFeed: false,
  };
}

function formatSessionTime(dateString) {
  if (!dateString) return "";
  try {
    const d = new Date(dateString);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

function getCountdownBadge(startDateStr) {
  if (!startDateStr) return null;
  const now = new Date().getTime();
  const target = new Date(startDateStr).getTime();
  const diffDays = Math.round((target - now) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { label: "Completed", color: "bg-slate-800 text-slate-400 border-slate-700" };
  }
  if (diffDays === 0) {
    return { label: "Race Today", color: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40 animate-pulse" };
  }
  if (diffDays <= 7) {
    return { label: `In ${diffDays} day${diffDays === 1 ? "" : "s"}`, color: "bg-amber-500/20 text-amber-300 border-amber-500/40" };
  }
  return { label: `In ${diffDays} days`, color: "bg-cyan-500/10 text-cyan-300 border-cyan-500/30" };
}

function getGoogleCalendarUrl(event) {
  if (!event.startDate) return "#";
  const start = new Date(event.startDate).toISOString().replace(/-|:|\.\d\d\d/g, "");
  const end = event.endDate
    ? new Date(event.endDate).toISOString().replace(/-|:|\.\d\d\d/g, "")
    : start;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.name || "MotoHub Race Event",
    dates: `${start}/${end}`,
    details: `${event.summary || ""} - Tracked via MotoHub Bike Universe`,
    location: `${event.city || ""}, ${event.country || ""}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function downloadIcs(event) {
  if (!event.startDate) return;
  const start = new Date(event.startDate).toISOString().replace(/-|:|\.\d\d\d/g, "");
  const end = event.endDate
    ? new Date(event.endDate).toISOString().replace(/-|:|\.\d\d\d/g, "")
    : start;
  const icsContent = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//MotoHub//Race Calendar//EN",
    "BEGIN:VEVENT",
    `UID:${event.id || Date.now()}@motohub.local`,
    `DTSTAMP:${start}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${event.name}`,
    `DESCRIPTION:${(event.summary || "").replace(/\n/g, "\\n")}`,
    `LOCATION:${event.city || ""}, ${event.country || ""}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `${(event.name || "event").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.ics`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function Events() {
  const [type, setType] = useState("All");
  const [seriesFilter, setSeriesFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [eventsData, setEventsData] = useState([]);
  const [mode, setMode] = useState("live");
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState(null);
  const { showAlert } = useAlert();

  const loadEvents = async (nextMode = mode, forceRefresh = false) => {
    setLoading(true);
    try {
      if (nextMode === "live") {
        const response = await getLiveEvents({
          series: "all",
          year: 2026,
          ...(forceRefresh ? { refresh: true } : {}),
        });
        setEventsData(response.data.map(normalizeLiveEvent));
      } else {
        const response = await getContent("events", { status: "published", limit: 200 });
        setEventsData(response.data.map(normalizeCmsEvent));
      }
    } catch {
      showAlert("Event feed is unavailable right now", "error");
      setEventsData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents(mode);
  }, [mode]);

  const availableTypes = useMemo(() => {
    const dynamic = Array.from(new Set(eventsData.map((event) => event.type).filter(Boolean)));
    return Array.from(new Set([...eventTypes, ...dynamic]));
  }, [eventsData]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    return eventsData.filter((event) => {
      const typeMatch = type === "All" ? true : event.type === type;
      const seriesMatch =
        seriesFilter === "ALL"
          ? true
          : seriesFilter === "MOTOGP"
          ? event.series === "MOTOGP" || event.type === "MOTOGP"
          : seriesFilter === "WSBK"
          ? event.series === "WSBK" || event.type === "WSBK"
          : seriesFilter === "RACES"
          ? (event.name || "").toLowerCase().includes("race")
          : seriesFilter === "SPRINTS"
          ? (event.name || "").toLowerCase().includes("superpole") ||
            (event.name || "").toLowerCase().includes("sprint")
          : true;

      const queryMatch = normalized
        ? `${event.name} ${event.city} ${event.summary} ${event.round || ""} ${event.session || ""}`
            .toLowerCase()
            .includes(normalized)
        : true;

      return typeMatch && seriesMatch && queryMatch;
    });
  }, [type, seriesFilter, query, eventsData]);

  const handleShare = async (event) => {
    const shareText = `${event.name}\n${event.city}\n${formatDate(event.startDate)} - ${event.summary}`;
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(shareText);
      setCopiedId(event.id);
      showAlert("Event details copied to clipboard!", "success");
      setTimeout(() => setCopiedId(null), 2500);
    }
  };

  return (
    <div className="space-y-10">
      <PageHero
        badge="Live Motorsport & Rider Hub"
        title="Moto Events Hub"
        subtitle="Real-time MotoGP and WorldSBK official race calendars, track clinics, and motorcycle summits."
        image={HERO_IMAGES.events}
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
              Live 2026 Season Sync
            </span>
            <span className="rounded-full border border-slate-700/60 bg-slate-900/60 px-3 py-1 text-xs text-slate-300">
              {eventsData.length} Race Sessions & Events
            </span>
          </div>

          <div className="grid gap-3 md:grid-cols-[1.4fr_0.8fr]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by circuit, country, round, or session..."
                className="w-full rounded-xl border border-slate-200/15 bg-slate-950/70 py-3 pl-10 pr-10 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-cyan-400/50"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-3.5 top-3.5 text-slate-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <select
              value={type}
              onChange={(event) => setType(event.target.value)}
              className="rounded-xl border border-slate-200/15 bg-slate-950/70 px-4 py-3 text-sm text-slate-100 outline-none focus:border-cyan-400/50"
            >
              <option value="All">All event categories</option>
              {availableTypes.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        </div>
      </PageHero>

      <section>
        <SectionHeader
          eyebrow="Official Schedule"
          title="Upcoming Race Sessions & Meets"
          subtitle="Direct FIM MotoGP & WorldSBK session timing plus curated community rallies."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setMode("live")}
                className={`bike-tap inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.1em] transition-all ${
                  mode === "live"
                    ? "bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-400/20"
                    : "border border-slate-200/25 bg-slate-900/60 text-slate-200 hover:bg-slate-800"
                }`}
              >
                <Radio className="h-3.5 w-3.5" />
                Live Races
              </button>
              <button
                type="button"
                onClick={() => setMode("cms")}
                className={`bike-tap inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.1em] transition-all ${
                  mode === "cms"
                    ? "bg-orange-400 text-slate-950 shadow-lg shadow-orange-400/20"
                    : "border border-slate-200/25 bg-slate-900/60 text-slate-200 hover:bg-slate-800"
                }`}
              >
                <Flag className="h-3.5 w-3.5" />
                CMS Events
              </button>
              <button
                type="button"
                onClick={() => loadEvents(mode, true)}
                className="bike-tap inline-flex items-center gap-1 rounded-full border border-slate-200/25 bg-slate-900/60 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.1em] text-slate-100 hover:bg-slate-800"
                title="Refresh calendar feed"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh
              </button>
            </div>
          }
        />

        {/* Series Sub-Filter Pills */}
        <div className="mb-6 flex flex-wrap items-center gap-2 pt-2">
          {[
            { id: "ALL", label: "All Sessions" },
            { id: "WSBK", label: "WorldSBK", badge: "Superbike" },
            { id: "MOTOGP", label: "MotoGP", badge: "Grand Prix" },
            { id: "RACES", label: "Main Races" },
            { id: "SPRINTS", label: "Sprints & Superpole" },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setSeriesFilter(pill.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-all ${
                seriesFilter === pill.id
                  ? "bg-slate-100 text-slate-950 font-semibold shadow"
                  : "border border-slate-700/60 bg-slate-900/60 text-slate-300 hover:border-slate-500 hover:text-white"
              }`}
            >
              {pill.label}
            </button>
          ))}
          {(query || type !== "All" || seriesFilter !== "ALL") && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setType("All");
                setSeriesFilter("ALL");
              }}
              className="text-xs text-cyan-400 underline hover:text-cyan-300 ml-2"
            >
              Clear filters
            </button>
          )}
        </div>

        {loading ? (
          <div className="rounded-3xl border border-slate-200/10 bg-slate-900/70 py-16">
            <BikeGearLoader label="Syncing motorcycle racing calendar..." />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No race sessions found"
            description="Try modifying your search query or switching series filters."
            actionLabel="Reset Filters"
            onAction={() => {
              setQuery("");
              setType("All");
              setSeriesFilter("ALL");
            }}
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((event) => {
              const countdown = getCountdownBadge(event.startDate);
              const isWSBK = event.series === "WSBK" || event.type === "WSBK";
              const isMotoGP = event.series === "MOTOGP" || event.type === "MOTOGP";
              const startTime = formatSessionTime(event.startDate);
              const endTime = formatSessionTime(event.endDate);

              return (
                <article
                  key={event.id}
                  className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-800/80 bg-slate-900/80 backdrop-blur transition-all duration-300 hover:border-cyan-500/40 hover:shadow-xl hover:shadow-cyan-950/30"
                >
                  <div>
                    {/* Visual Photo Header with Series & Status Pills */}
                    <div className="relative h-52 w-full overflow-hidden bg-slate-950">
                      <SmartImage
                        src={event.image}
                        alt={event.name}
                        wrapperClassName="h-full w-full"
                        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />

                      {/* Top Badges */}
                      <div className="absolute left-3 right-3 top-3 flex items-center justify-between">
                        <span
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-bold tracking-wider uppercase backdrop-blur-md shadow-md ${
                            isWSBK
                              ? "border-rose-500/40 bg-rose-950/80 text-rose-300"
                              : isMotoGP
                              ? "border-cyan-500/40 bg-cyan-950/80 text-cyan-300"
                              : "border-amber-500/40 bg-amber-950/80 text-amber-300"
                          }`}
                        >
                          {event.series || event.type}
                        </span>

                        {countdown && (
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wide backdrop-blur-md ${countdown.color}`}
                          >
                            {countdown.label}
                          </span>
                        )}
                      </div>

                      {/* Round tag on image base */}
                      {event.round && (
                        <div className="absolute bottom-2 left-3">
                          <span className="rounded-lg bg-black/60 px-2 py-0.5 text-[10px] font-medium tracking-wide text-slate-200 backdrop-blur-sm">
                            {event.round}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Card Content */}
                    <div className="space-y-3.5 p-5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium uppercase tracking-wider text-cyan-300">
                          {event.session || event.type}
                        </span>
                        {event.entryFeeInr > 0 ? (
                          <span className="text-xs font-semibold text-emerald-400">
                            {formatCurrency(event.entryFeeInr)}
                          </span>
                        ) : (
                          <span className="rounded-full bg-slate-800/80 px-2 py-0.5 text-[10px] font-medium text-slate-400">
                            Official FIM Schedule
                          </span>
                        )}
                      </div>

                      <h3 className="text-lg font-bold text-white transition-colors group-hover:text-cyan-300">
                        {event.name}
                      </h3>

                      <p className="line-clamp-2 text-xs text-slate-300 leading-relaxed">
                        {event.summary}
                      </p>

                      {/* Date, Time & Circuit Info */}
                      <div className="space-y-1.5 rounded-2xl border border-slate-800 bg-slate-950/50 p-3 text-xs text-slate-300">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-3.5 w-3.5 shrink-0 text-orange-400" />
                          <span>
                            {formatDate(event.startDate)}
                            {startTime ? ` • ${startTime}` : ""}
                            {endTime && endTime !== startTime ? ` - ${endTime}` : ""}
                          </span>
                        </div>
                        <div className="flex items-start gap-2">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-cyan-400 mt-0.5" />
                          <span className="line-clamp-1">{event.city}</span>
                        </div>
                      </div>

                      {/* Highlights / Badges */}
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {(event.highlights || []).slice(0, 3).map((highlight) => (
                          <span
                            key={`${event.id}-${highlight}`}
                            className="rounded-full border border-slate-800 bg-slate-900 px-2.5 py-0.5 text-[10px] text-slate-400"
                          >
                            {highlight}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Calendar & Share Actions Footer */}
                  <div className="flex items-center justify-between border-t border-slate-800/80 bg-slate-950/40 p-4">
                    <div className="flex items-center gap-2">
                      <a
                        href={getGoogleCalendarUrl(event)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-950/40 px-3 py-1.5 text-[11px] font-medium text-cyan-300 transition-colors hover:bg-cyan-500/20"
                        title="Add to Google Calendar"
                      >
                        <CalendarPlus className="h-3.5 w-3.5" />
                        Google Cal
                      </a>
                      <button
                        type="button"
                        onClick={() => downloadIcs(event)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
                        title="Download .ics file for Apple/Outlook/Phone Calendar"
                      >
                        <Download className="h-3.5 w-3.5" />
                        .ICS
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleShare(event)}
                      className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-cyan-300 transition-colors"
                      title="Share or copy race details"
                    >
                      {copiedId === event.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          <span className="text-emerald-400">Copied</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="h-3.5 w-3.5" />
                          <span>Share</span>
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
