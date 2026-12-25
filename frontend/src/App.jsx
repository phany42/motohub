import { Component, lazy, Suspense, useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AccountProvider } from "./shell/account";
import { CompareDock } from "./shell/bikes";
import { Intro, Loader } from "./shell/Loader";
import { Footer, Header } from "./shell/Shell";
import { ToastProvider } from "./shell/toast";
import { Button } from "./ui";
import Home from "./pages/Home";

const PAGES = [
  ["/browse", "Bikes", lazy(() => import("./pages/Browse"))],
  ["/brands", "Brands", lazy(() => import("./pages/Brands"))],
  ["/brands/:brandSlug", null, lazy(() => import("./pages/Brand"))],
  ["/bike/:brandSlug/:bikeSlug", null, lazy(() => import("./pages/Bike"))],
  ["/compare", "Compare bikes", lazy(() => import("./pages/Compare"))],
  ["/saved", "Saved bikes", lazy(() => import("./pages/Saved"))],
  ["/library", "World library", lazy(() => import("./pages/Library"))],
  ["/news", "News", lazy(() => import("./pages/News"))],
  ["/events", "Racing and events", lazy(() => import("./pages/Racing"))],
  ["/routes", "Rides", lazy(() => import("./pages/Rides"))],
  ["/academy", "Riding academy", lazy(() => import("./pages/Academy"))],
  ["/dealers", "Dealers near you", lazy(() => import("./pages/Dealers"))],
  ["/garage", "My garage", lazy(() => import("./pages/Garage"))],
  ["/admin", "Admin", lazy(() => import("./pages/Admin"))],
];

class Guard extends Component {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  componentDidUpdate(previous) {
    if (this.state.broken && previous.at !== this.props.at) this.setState({ broken: false });
  }
  render() {
    if (!this.state.broken) return this.props.children;
    return <div className="state" role="alert"><h2>This page stalled</h2><p>Reload to try again. If you just came back to an old tab, the site has probably been updated since.</p><Button kind="main" onClick={() => window.location.reload()}>Reload</Button></div>;
  }
}

export const useTitle = (title) => useEffect(() => {
  document.title = title ? `${title} | MotoHub` : "MotoHub | Bikes sold in India, compared";
}, [title]);

function Page({ title, children }) {
  useTitle(title);
  return children;
}
const NotFound = () => <div className="state"><h1>Wrong turn</h1><p>There is no page at this address.</p><Button to="/browse" kind="main">See all bikes</Button></div>;

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <ToastProvider>
      <AccountProvider>
        <Header />
        <main id="main" tabIndex={-1}>
          <Guard at={pathname}>
            <Suspense fallback={<Loader />}>
              <Routes>
                <Route path="/" element={<Page><Home /></Page>} />
                <Route path="/cart" element={<Navigate to="/saved" replace />} />
                {PAGES.map(([path, title, View]) => <Route key={path} path={path} element={title ? <Page title={title}><View /></Page> : <View />} />)}
                <Route path="*" element={<Page title="Not found"><NotFound /></Page>} />
              </Routes>
            </Suspense>
          </Guard>
        </main>
        <Footer />
        <CompareDock hidden={pathname === "/compare"} />
        <Intro />
      </AccountProvider>
    </ToastProvider>
  );
}
