import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Bookmark, Menu, Search, User, Volume2, VolumeX, X } from "lucide-react";
import { catalogueDate } from "../data/bikes";
import { setState, useStore } from "../lib/store";
import { hush, play } from "../lib/sounds";
import { Button } from "../ui";
import { AccountDialog } from "./AccountDialog";
import { SearchDialog } from "./SearchDialog";
import { useAccount } from "./account";

const NAV = [["/browse", "Bikes"], ["/compare", "Compare"], ["/library", "Library"], ["/routes", "Rides"], ["/events", "Racing"], ["/news", "News"]];
const MORE = [["/brands", "Brands"], ["/dealers", "Dealers near you"], ["/academy", "Riding academy"], ["/garage", "My garage"], ["/saved", "Saved bikes"]];

export function Header() {
  const [panel, setPanel] = useState(null);
  const { pathname } = useLocation();
  const { user } = useAccount();
  const saved = useStore((state) => state.saved.length);
  const sound = useStore((state) => state.sound);
  const menuButton = useRef(null);

  useEffect(() => { setPanel(null); }, [pathname]);
  useEffect(() => {
    const keys = (event) => {
      if (event.key === "Escape" && panel === "menu") {
        setPanel(null);
        menuButton.current?.querySelector("button").focus();
      }
      if (event.key === "/" && !panel && !event.target.closest?.("input, textarea, select, [contenteditable], dialog")) {
        event.preventDefault();
        setPanel("search");
      }
    };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, [panel]);
  const toggleSound = () => {
    if (sound) hush();
    setState({ sound: !sound });
    play("on");
  };

  return (
    <header className="head" data-field="paint">
      <a className="skip" href="#main">Skip to content</a>
      <div className="wrap head-row">
        <Link to="/" className="logo">MotoHub</Link>
        <nav aria-label="Main" className="nav">
          {NAV.map(([to, text]) => <NavLink key={to} to={to}>{text}</NavLink>)}
        </nav>
        <div className="head-tools">
          <Button kind="quiet" icon={Search} label="Search" onClick={() => setPanel("search")} />
          <Link to="/saved" className="btn head-wide" data-kind="quiet" data-icon="" aria-label={`Saved bikes, ${saved}`} title="Saved bikes"><Bookmark aria-hidden="true" />{saved > 0 && <span className="count">{saved}</span>}</Link>
          <Button kind="quiet" icon={User} label={user ? `Account, ${user.name}` : "Sign in"} onClick={() => setPanel("account")} />
          <Button kind="quiet" icon={sound ? Volume2 : VolumeX} label={sound ? "Mute sounds" : "Turn sounds on"} onClick={toggleSound} />
          <span ref={menuButton}><Button kind="quiet" icon={panel === "menu" ? X : Menu} label={panel === "menu" ? "Close menu" : "Open menu"} aria-expanded={panel === "menu"} aria-controls="menu" onClick={() => setPanel(panel === "menu" ? null : "menu")} /></span>
        </div>
      </div>
      {panel === "menu" && (
        <>
          <div className="menu-back" onClick={() => setPanel(null)} />
          <nav id="menu" aria-label="All pages" className="menu">
            <ul className="menu-main">{NAV.map(([to, text]) => <li key={to}><NavLink to={to}>{text}</NavLink></li>)}</ul>
            <ul>{MORE.map(([to, text]) => <li key={to}><NavLink to={to}>{text}</NavLink></li>)}</ul>
          </nav>
        </>
      )}
      <SearchDialog open={panel === "search"} onClose={() => setPanel((now) => (now === "search" ? null : now))} />
      <AccountDialog open={panel === "account"} onClose={() => setPanel((now) => (now === "account" ? null : now))} />
    </header>
  );
}

export function Footer() {
  const checked = new Intl.DateTimeFormat("en-IN", { dateStyle: "long" }).format(new Date(catalogueDate));
  return (
    <footer className="foot" data-field="ink">
      <div className="wrap foot-grid">
        <div className="stack">
          <span className="logo">MotoHub</span>
          <p className="muted small">Prices are ex-showroom and were checked on {checked}. They differ by city and change often, so confirm with a dealer before you pay.</p>
        </div>
        <ul>{NAV.map(([to, text]) => <li key={to}><Link to={to}>{text}</Link></li>)}</ul>
        <ul>{MORE.map(([to, text]) => <li key={to}><Link to={to}>{text}</Link></li>)}</ul>
        <p className="muted small">
          Live data from <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, <a href="https://open-meteo.com/">Open-Meteo</a>, <a href="https://www.wikidata.org/">Wikidata</a>, <a href="https://commons.wikimedia.org/">Wikimedia Commons</a> and the publishers named on each story. MotoHub is not linked to any bike maker or to MotoGP.
        </p>
      </div>
    </footer>
  );
}
