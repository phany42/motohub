const crypto = require("crypto");
const { promisify } = require("util");

const scrypt = promisify(crypto.scrypt);
const USERS = "users.json";
const STATES = "user-states.json";
const SESSION_DAYS = 60;
const LIMITS = { savedSlugs: 100, compareSlugs: 3, recentSlugs: 12, garage: 20 };

const fail = (status, message) => Object.assign(new Error(message), { status });
const digest = (token) => crypto.createHash("sha256").update(token).digest("hex");
const publicUser = ({ id, email, name }) => ({ id, email, name });
const DUMMY_SALT = "0".repeat(32);

async function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  return `${salt}:${(await scrypt(password, salt, 64)).toString("hex")}`;
}

async function checkPassword(password, stored) {
  const [salt, key] = String(stored || "").split(":");
  const actual = await scrypt(password, salt || DUMMY_SALT, 64);
  const expected = Buffer.from(key || "", "hex");
  return expected.length === actual.length && crypto.timingSafeEqual(actual, expected);
}

function cleanEmail(value) {
  const email = String(value || "").trim().toLowerCase();
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw fail(400, "Enter a valid email address");
  return email;
}

function cleanPassword(value) {
  if (typeof value !== "string" || value.length < 8 || value.length > 200) throw fail(400, "Use a password of at least 8 characters");
  return value;
}

const cleanSlugs = (list, limit) =>
  [...new Set((Array.isArray(list) ? list : []).filter((slug) => typeof slug === "string" && /^[a-z0-9-]{1,80}$/.test(slug)))].slice(0, limit);

function cleanGarage(list) {
  return (Array.isArray(list) ? list : [])
    .filter((entry) => entry && typeof entry.id === "string" && typeof entry.slug === "string")
    .slice(0, LIMITS.garage)
    .map((entry) => ({
      id: entry.id.slice(0, 40),
      slug: entry.slug.slice(0, 80),
      nickname: String(entry.nickname || "").slice(0, 40),
      odometer: Math.min(999_999, Math.max(0, Math.round(Number(entry.odometer) || 0))),
      services: (Array.isArray(entry.services) ? entry.services : []).slice(0, 200).map((service) => ({
        id: String(service?.id || "").slice(0, 40),
        task: String(service?.task || "").slice(0, 60),
        km: Math.max(0, Math.round(Number(service?.km) || 0)),
        date: String(service?.date || "").slice(0, 10),
        cost: Math.max(0, Math.round(Number(service?.cost) || 0)),
      })),
    }));
}

function cleanState(input = {}) {
  return {
    savedSlugs: cleanSlugs(input.savedSlugs, LIMITS.savedSlugs),
    compareSlugs: cleanSlugs(input.compareSlugs, LIMITS.compareSlugs),
    recentSlugs: cleanSlugs(input.recentSlugs, LIMITS.recentSlugs),
    garage: cleanGarage(input.garage),
  };
}

function createAccounts(store) {
  const newSession = () => {
    const token = crypto.randomBytes(32).toString("hex");
    return { token, record: { hash: digest(token), expiresAt: Date.now() + SESSION_DAYS * 86_400_000 } };
  };
  const addSession = (user, record) => {
    user.sessions = [...(user.sessions || []).filter((entry) => entry.expiresAt > Date.now()), record].slice(-10);
  };

  async function getState(userId) {
    const row = (await store.read(STATES, [])).find((entry) => entry.userId === userId);
    // The old cart held bikes people wanted, so it joins the saved list.
    return cleanState({ ...row, savedSlugs: [...(row?.savedSlugs || []), ...(row?.cartSlugs || [])] });
  }

  async function register({ email, password, name }) {
    const address = cleanEmail(email);
    const passwordHash = await hashPassword(cleanPassword(password));
    const { token, record } = newSession();
    const user = await store.update(USERS, [], (users) => {
      // Accounts from the old password-less sign-in stay closed: anyone could claim
      // one just by knowing the email address.
      if (users.some((entry) => entry.email === address)) throw fail(409, "That email already has an account");
      const created = { id: `user-${crypto.randomUUID()}`, email: address, name: String(name || "").trim().slice(0, 60) || address.split("@")[0], passwordHash, createdAt: new Date().toISOString() };
      addSession(created, record);
      users.push(created);
      return created;
    });
    return { token, user: publicUser(user), state: await getState(user.id) };
  }

  async function login({ email, password }) {
    const address = cleanEmail(email);
    const known = (await store.read(USERS, [])).find((entry) => entry.email === address);
    if (!(await checkPassword(String(password || "").slice(0, 200), known?.passwordHash))) throw fail(401, "That email and password do not match");
    const { token, record } = newSession();
    await store.update(USERS, [], (users) => addSession(users.find((entry) => entry.id === known.id), record));
    return { token, user: publicUser(known), state: await getState(known.id) };
  }

  async function authenticate(header) {
    const token = String(header || "").match(/^Bearer ([a-f0-9]{64})$/)?.[1];
    if (!token) throw fail(401, "Sign in first");
    const hash = digest(token);
    const user = (await store.read(USERS, [])).find((entry) => entry.sessions?.some((session) => session.hash === hash && session.expiresAt > Date.now()));
    if (!user) throw fail(401, "Your session has ended. Sign in again");
    return { user, hash };
  }

  const logout = ({ user, hash }) =>
    store.update(USERS, [], (users) => {
      const row = users.find((entry) => entry.id === user.id);
      if (row) row.sessions = row.sessions.filter((session) => session.hash !== hash);
    });

  async function saveState(userId, input) {
    const state = cleanState(input);
    await store.update(STATES, [], (rows) => {
      const next = { userId, ...state, updatedAt: new Date().toISOString() };
      const index = rows.findIndex((entry) => entry.userId === userId);
      if (index === -1) rows.push(next);
      else rows[index] = next;
    });
    return state;
  }

  async function remove(userId) {
    await store.update(STATES, [], (rows) => void rows.splice(0, rows.length, ...rows.filter((row) => row.userId !== userId)));
    await store.update(USERS, [], (users) => void users.splice(0, users.length, ...users.filter((row) => row.id !== userId)));
  }

  return { register, login, authenticate, logout, getState, saveState, remove, publicUser };
}

module.exports = { createAccounts, cleanState };
