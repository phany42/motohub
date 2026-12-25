const crypto = require("crypto");

// Rider events and dealers added by the site owner. Visitors only read them.
const FILE = "listings.json";
const EMPTY = { events: [], dealers: [] };
const FIELDS = {
  events: { title: 120, city: 80, venue: 160, date: 10, endDate: 10, url: 400, details: 400 },
  dealers: { name: 120, city: 80, address: 240, phone: 40, url: 400, brand: 60 },
};
const REQUIRED = { events: ["title", "city", "date"], dealers: ["name", "city"] };
const fail = (status, message) => Object.assign(new Error(message), { status });

function checkType(type) {
  if (!Object.hasOwn(FIELDS, type)) throw fail(404, "Unknown list");
}

function clean(type, input) {
  const row = {};
  for (const [field, limit] of Object.entries(FIELDS[type])) row[field] = String(input?.[field] ?? "").trim().slice(0, limit);
  for (const field of REQUIRED[type]) if (!row[field]) throw fail(400, `Fill in the ${field}`);
  if (row.url && !/^https?:\/\/\S+$/i.test(row.url)) throw fail(400, "Links must start with http:// or https://");
  for (const field of ["date", "endDate"]) {
    if (row[field] && (!/^\d{4}-\d\d-\d\d$/.test(row[field]) || Number.isNaN(Date.parse(row[field])))) throw fail(400, "Dates must look like 2027-01-31");
  }
  if (row.endDate && row.endDate < row.date) throw fail(400, "The end date is before the start date");
  return row;
}

function createListings(store) {
  return {
    async list(type) {
      checkType(type);
      return (await store.read(FILE, EMPTY))[type] || [];
    },
    async add(type, input) {
      checkType(type);
      const row = { id: crypto.randomUUID(), ...clean(type, input) };
      await store.update(FILE, EMPTY, (data) => void (data[type] = [row, ...(data[type] || [])].slice(0, 500)));
      return row;
    },
    async edit(type, id, input) {
      checkType(type);
      const row = { id, ...clean(type, input) };
      await store.update(FILE, EMPTY, (data) => {
        const index = (data[type] || []).findIndex((entry) => entry.id === id);
        if (index === -1) throw fail(404, "That entry no longer exists");
        data[type][index] = row;
      });
      return row;
    },
    async remove(type, id) {
      checkType(type);
      await store.update(FILE, EMPTY, (data) => {
        const rest = (data[type] || []).filter((entry) => entry.id !== id);
        if (rest.length === (data[type] || []).length) throw fail(404, "That entry no longer exists");
        data[type] = rest;
      });
    },
  };
}

module.exports = { createListings };
