import { fetchJson, useLive } from "./api";

export const useWiki = (title) =>
  useLive(title ? `wiki:${title}` : null, async ({ signal }) => {
    const page = await fetchJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`, { signal });
    return { text: page.extract, url: page.content_urls?.desktop.page };
  }, 60 * 60_000);
