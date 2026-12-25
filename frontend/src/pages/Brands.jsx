import { Link } from "react-router-dom";
import { bikes, brands } from "../data/bikes";
import { shortInr } from "../lib/format";
import { PageHead } from "../shell/bikes";

export default function Brands() {
  return (
    <>
      <PageHead title="Brands">Thirteen makers with bikes in Indian showrooms.</PageHead>
      <ul className="wrap brand-list page-end">
        {brands.map((brand) => {
          const models = bikes.filter((bike) => bike.brand === brand.slug);
          return (
            <li key={brand.slug}>
              <Link to={`/brands/${brand.slug}`}>
                <span className="brand-logo" data-dark={brand.slug === "tvs" || undefined}><img src={brand.logo} alt="" width="72" height="48" /></span>
                <h2>{brand.name}</h2>
                <p className="muted">{brand.known}</p>
                <span className="figures">{models.length} {models.length === 1 ? "model" : "models"}<small className="muted"> from {shortInr(Math.min(...models.map((bike) => bike.priceLow)))}</small></span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
