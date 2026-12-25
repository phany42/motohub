# Vercel + Backend Deployment Guide

## How it fits together
- Vercel serves the pages and the live feeds (news, racing, cities, dealers) from `/api/live/*`.
- Render runs `backend/` for accounts, rider events and admin, because those need a server that keeps files. Requests to any other `/api/*` address are passed on to it.

The settings are in the repository, so the project works with its Root Directory set to the repository root (`vercel.json`) or to `frontend` (`frontend/vercel.json`). Keep the two files in step. No environment variables are required.

If the Render address changes, update it in both `vercel.json` files.

## 2) Deploy backend (Render recommended)
1. Create a Render Web Service from this repo, or use `render.yaml`.
2. Ensure these environment variables are set:
   - `PORT=5000` (or Render default)
   - `DATA_DIR=/opt/render/project/src/backend/data`
   - `CORS_ORIGINS=https://<your-vercel-domain>,https://<your-custom-domain>`
   - `ADMIN_TOKEN=<a long random value>`
3. Deploy and verify `https://<backend-domain>/api/ping`.

## 3) Connect CORS
- Add every frontend domain to `CORS_ORIGINS`, comma-separated.
- Wildcards are supported, for example:
  - `https://motohub-git-main-*.vercel.app`
  - `https://*.vercel.app`

## 4) Redeploy flow
1. Commit and push to `main`.
2. Vercel redeploys frontend automatically.
3. Render redeploys backend automatically (if auto deploy enabled).
