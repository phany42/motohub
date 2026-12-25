import { getBikes } from "../data/bikes";
import { useStore } from "../lib/store";
import { BikeGrid, PageHead } from "../shell/bikes";
import { Button, Empty } from "../ui";

export default function Saved() {
  const saved = getBikes(useStore((state) => state.saved));
  const recent = getBikes(useStore((state) => state.recent)).filter((bike) => !saved.includes(bike)).slice(0, 4);
  return (
    <>
      <PageHead title="Saved bikes">{saved.length ? `${saved.length} on your list. They stay in this browser, and follow you if you sign in.` : null}</PageHead>
      <div className="wrap page-end">
        {saved.length ? <><h2 className="hidden-text">Your list</h2><BikeGrid bikes={saved} /></> : <Empty title="Your list is empty" action={<Button to="/browse" kind="main">Find a bike</Button>}>Tap the bookmark on any bike to keep it here.</Empty>}
        {recent.length > 0 && <section className="section"><div className="section-head"><h2>You looked at</h2></div><BikeGrid row bikes={recent} /></section>}
      </div>
    </>
  );
}
