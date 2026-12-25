import { useDeferredValue, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { fetchJson, useLive } from "../lib/api";
import { num } from "../lib/format";
import { PageHero } from "../heroes/PageHero";
import { makeSwarm } from "../heroes/swarm";
import { WikiText } from "../shell/WikiText";
import { Button, Chips, Dialog, Empty, Failed, Field, Loading, Plate } from "../ui";

const STEP = 48;

// Wikimedia only makes thumbnails at a few standard widths.
function photoUrl(path, width) {
  const folder = path.slice(0, 2);
  const name = encodeURIComponent(path.slice(3));
  return `https://upload.wikimedia.org/wikipedia/commons/thumb/${folder[0]}/${folder}/${name}/${width}px-${name}`;
}
const originalUrl = (path) => `https://upload.wikimedia.org/wikipedia/commons/${path[0]}/${path.slice(0, 2)}/${encodeURIComponent(path.slice(3))}`;

function ModelPhoto({ model, width, ...rest }) {
  // Small originals have no larger thumbnail, so fall back to the original file.
  const [tries, setTries] = useState(0);
  return <Plate src={tries ? originalUrl(model.photo) : photoUrl(model.photo, width)} alt={model.name} width={width} note="Photo did not load" crossOrigin="anonymous" onError={() => tries === 0 && (setTries(1), true)} {...rest} />;
}

export default function Library() {
  const [params, setParams] = useSearchParams();
  const kind = params.get("kind") === "cars" ? "cars" : "bikes";
  const query = params.get("q") || "";
  const maker = params.get("maker") || "";
  const [count, setCount] = useState(STEP);
  const [open, setOpen] = useState(null);
  const file = useLive(`library:${kind}`, ({ signal }) => fetchJson(`/library/${kind}.json`, { signal }), Infinity);
  const words = useDeferredValue(query);

  const models = useMemo(() => (file.data?.models || []).map(([id, name, by, year, photo, wiki]) => ({ id, name, maker: by, year, photo, wiki: wiki === 1 ? name : wiki || null, text: `${name} ${by} ${year || ""}`.toLowerCase() })), [file.data]);
  const makers = useMemo(() => {
    const counts = new Map();
    models.forEach((model) => model.maker && counts.set(model.maker, (counts.get(model.maker) || 0) + 1));
    return [...counts].filter(([, total]) => total > 2).sort((a, b) => a[0].localeCompare(b[0]));
  }, [models]);
  const found = useMemo(() => {
    const parts = words.toLowerCase().split(/\s+/).filter(Boolean);
    const list = models.filter((model) => (!maker || model.maker === maker) && parts.every((part) => model.text.includes(part)));
    // Models with an article have a story to open, so they come first.
    return list.sort((a, b) => Boolean(b.wiki) - Boolean(a.wiki));
  }, [models, words, maker]);

  const swarm = useMemo(() => ({ models, found }), [models, found]);

  const set = (changes) => {
    setCount(STEP);
    setParams((now) => {
      const next = new URLSearchParams(now);
      Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
      return next;
    }, { replace: true });
  };

  return (
    <>
      <PageHero lines={["World", "library"]} lead="Bikes and cars from every country and decade, from Wikidata’s open records. Photos and stories load live from Wikimedia." make={makeSwarm} data={swarm} onHit={(name) => set({ maker: name === maker ? "" : name })}>
        <p className="page-hero-note">Every dot is one model, gathered around its maker. Press a maker to see only theirs.</p>
      </PageHero>
      <section className="wrap filters" aria-label="Filters">
        <Chips label="Kind" value={kind} options={[["bikes", "Motorcycles"], ["cars", "Cars"]]} onChange={(value) => set({ kind: value === "cars" ? "cars" : "", maker: "" })} />
        <div className="filter-row">
          <Field label="Search" type="search" placeholder={kind === "cars" ? "Ambassador, Beetle, 1965" : "RX 100, Yezdi, Vincent"} value={query} onChange={(event) => set({ q: event.target.value })} />
          <Field label="Maker" value={maker} onChange={(event) => set({ maker: event.target.value })}><option value="">Any maker</option>{makers.map(([name, total]) => <option key={name} value={name}>{name} ({total})</option>)}</Field>
        </div>
        {file.data && <p role="status">{num(found.length)} {found.length === 1 ? "model" : "models"}</p>}
      </section>
      <div className="wrap page-end">
        {file.loading && <Loading>Opening the library</Loading>}
        {file.error && <Failed error={file.error} retry={file.retry} />}
        {file.data && !found.length && <Empty title="No match" action={<Button kind="main" onClick={() => set({ q: "", maker: "" })}>Clear search</Button>}>Wikidata has no photo of that model, or spells it differently. Try the maker’s name on its own.</Empty>}
        <ul className="models cascade">
          {found.slice(0, count).map((model) => (
            <li key={model.id}><button type="button" onClick={() => setOpen(model)}><ModelPhoto model={model} width={330} alt="" /><strong>{model.name}</strong><span className="muted small">{[model.maker, model.year || null].filter(Boolean).join(", ")}</span></button></li>
          ))}
        </ul>
        {found.length > count && <div className="more"><Button onClick={() => setCount(count + STEP)}>Show {Math.min(STEP, found.length - count)} more</Button></div>}
      </div>
      <Dialog open={Boolean(open)} onClose={() => setOpen(null)} title={open?.name || ""} width="46rem">
        {open && (
          <>
            <ModelPhoto key={open.id} model={open} width={960} fit="contain" />
            <p className="small muted"><a href={`https://commons.wikimedia.org/wiki/File:${encodeURIComponent(open.photo.slice(3))}`} target="_blank" rel="noreferrer">Photographer and licence on Wikimedia Commons</a></p>
            {open.wiki ? <WikiText title={open.wiki} /> : <p>{[open.maker && `Made by ${open.maker}.`, open.year && `First recorded in ${open.year}.`, "It has no English Wikipedia article yet."].filter(Boolean).join(" ")}</p>}
          </>
        )}
      </Dialog>
    </>
  );
}
