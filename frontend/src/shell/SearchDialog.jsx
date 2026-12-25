import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { bikes, brands, searchBikes } from "../data/bikes";
import { priceRange } from "../lib/format";
import { Button, Dialog } from "../ui";

export function SearchDialog({ open, onClose }) {
  const go = useNavigate();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const results = useMemo(() => {
    const text = query.trim().toLowerCase();
    if (!text) return [];
    return [
      ...searchBikes(bikes, text).slice(0, 7).map((bike) => ({ to: bike.path, name: bike.fullName, note: priceRange(bike) })),
      ...brands.filter((brand) => brand.name.toLowerCase().includes(text)).map((brand) => ({ to: `/brands/${brand.slug}`, name: brand.name, note: "All models" })),
      { to: `/library?q=${encodeURIComponent(query.trim())}`, name: `Look for “${query.trim()}” in the world library`, note: "Older and foreign models" },
    ];
  }, [query]);
  const open_ = (result) => {
    if (!result) return;
    onClose();
    setQuery("");
    go(result.to);
  };
  const keys = (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => (index + (event.key === "ArrowDown" ? 1 : -1) + results.length) % Math.max(results.length, 1));
    }
  };
  return (
    <Dialog open={open} onClose={onClose} title="Search" width="38rem">
      <form className="row" style={{ flexWrap: "nowrap" }} onSubmit={(event) => { event.preventDefault(); open_(results[active]); }}>
        <input className="input" type="search" role="combobox" aria-expanded={results.length > 0} aria-controls="search-results" aria-activedescendant={results.length ? `result-${active}` : undefined}
          aria-label="Search bikes and brands" placeholder="Himalayan, Duke 390, 125cc" value={query} onKeyDown={keys} onChange={(event) => { setQuery(event.target.value); setActive(0); }} />
        <Button type="submit" kind="main" icon={Search} label="Search" disabled={!results.length} />
      </form>
      <ul id="search-results" className="results" role="listbox" aria-label="Results">
        {results.map((result, index) => (
          <li key={result.to} id={`result-${index}`} role="option" aria-selected={index === active} onPointerMove={() => setActive(index)} onClick={() => open_(result)}>
            <span>{result.name}</span><span className="muted small">{result.note}</span>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
