# MotoHub Monorepo

This repository is now split into:
- `frontend/` - React + Vite web app
- `backend/` - Express API: live news, racing, dealers, accounts and owner listings

## Local development

Install dependencies:

```bash
npm install
npm run install:all
```

Run frontend + backend together:

```bash
npm run dev
```

Frontend: `http://localhost:5173`  
Backend: `http://localhost:5000`

## Environment files

- Frontend: copy `frontend/.env.example` and set `VITE_API_BASE_URL`
- Backend: copy `backend/.env.example` and set `CORS_ORIGINS`, `DATA_DIR` and `ADMIN_TOKEN`

## Where the data comes from

| Data | Source | Freshness |
| --- | --- | --- |
| Bikes sold in India | `frontend/src/data/catalogue.json`, checked by hand | The date is in the file and on the site. No free live price feed exists, so recheck it every few months. |
| World library (bikes and cars) | Wikidata and Wikimedia Commons | Photos and stories load live. Refresh the list with `npm run update:library`. |
| News | Publishers' RSS feeds | Live, through the backend |
| MotoGP calendar and standings | The public feed behind motogp.com, which is not an official API | Live, through the backend |
| Dealers and city search | OpenStreetMap and Open-Meteo | Live, through the backend |
| Weather on rides | Open-Meteo | Live, from the browser |
| Rides | OpenStreetMap roads, Open-Meteo heights | Measured once, in `frontend/src/data/rides.json` |

None of these needs an API key.

## Admin

`/admin` adds rider events and dealers. It asks for the value of `ADMIN_TOKEN` on the backend, and stays locked when that is not set.

## Tests

```bash
npm test
```

## Deployment

- Vercel frontend guide: `DEPLOY_VERCEL.md`
- Render full-stack guide: `DEPLOY_RENDER.md`
