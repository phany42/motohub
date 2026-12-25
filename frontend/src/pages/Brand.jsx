import { useParams } from "react-router-dom";
import { useTitle } from "../App";
import { bikes, getBrand } from "../data/bikes";
import { BikeGrid, PageHead } from "../shell/bikes";
import { WikiText } from "../shell/WikiText";
import { Button, Empty } from "../ui";

export default function Brand() {
  const brand = getBrand(useParams().brandSlug);
  useTitle(brand?.name || "Brand not found");
  if (!brand) return <Empty title="We do not list that brand" action={<Button to="/brands" kind="main">See all brands</Button>}>It may be in the world library.</Empty>;
  return (
    <>
      <PageHead title={brand.name} aside={<span className="brand-logo" data-dark={brand.slug === "tvs" || undefined}><img src={brand.logo} alt="" width="120" height="80" /></span>}>{brand.known}. Founded in {brand.founded}, {brand.country}.</PageHead>
      <div className="wrap page-end stack">
        <h2 className="hidden-text">Models</h2>
        <BikeGrid bikes={bikes.filter((bike) => bike.brand === brand.slug).sort((a, b) => a.priceLow - b.priceLow)} />
        <section className="section prose"><h2>The story so far</h2><WikiText title={brand.wiki} /></section>
      </div>
    </>
  );
}
