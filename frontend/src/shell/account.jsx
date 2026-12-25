import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api } from "../lib/api";
import { getState, setState, subscribe } from "../lib/store";

const KEY = "motohub_session";
const AccountContext = createContext(null);
export const useAccount = () => useContext(AccountContext);

const upload = () => {
  const { saved, compare, recent, garage } = getState();
  return { savedSlugs: saved, compareSlugs: compare, recentSlugs: recent, garage };
};

// Joins what is in this browser with what the account holds, keeping both.
function join(remote) {
  const local = getState();
  const garage = new Map([...(remote.garage || []), ...local.garage].map((entry) => [entry.id, entry]));
  setState({
    saved: [...local.saved, ...(remote.savedSlugs || [])],
    compare: local.compare.length ? local.compare : remote.compareSlugs,
    recent: [...local.recent, ...(remote.recentSlugs || [])],
    garage: [...garage.values()],
  });
}

const read = () => {
  try {
    localStorage.removeItem("motohub_auth"); // The old sign-in had no password.
    return JSON.parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
};

export function AccountProvider({ children }) {
  const [session, setSession] = useState(read);
  const token = session?.token;
  const checked = useRef(false);

  const keep = useCallback((next) => {
    setSession(next);
    try {
      if (next) localStorage.setItem(KEY, JSON.stringify(next));
      else localStorage.removeItem(KEY);
    } catch {
      // The session then lasts until the tab closes.
    }
  }, []);

  useEffect(() => {
    if (!token || checked.current) return;
    checked.current = true;
    api("/auth/me", { token })
      .then(({ data }) => join(data.state))
      .catch((error) => error.status === 401 && keep(null));
  }, [token, keep]);

  // Send changes to the account a moment after the last one.
  useEffect(() => {
    if (!token) return undefined;
    let timer;
    let last = JSON.stringify(upload());
    const stop = subscribe(() => {
      const body = upload();
      const text = JSON.stringify(body);
      if (text === last) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        last = text;
        api("/user/state", { method: "PUT", token, body }).catch((error) => {
          last = "";
          if (error.status === 401) keep(null);
        });
      }, 900);
    });
    return () => {
      stop();
      clearTimeout(timer);
    };
  }, [token, keep]);

  const value = useMemo(() => ({
    user: session?.user || null,
    async enter(mode, form) {
      const { data } = await api(`/auth/${mode}`, { method: "POST", body: form });
      checked.current = true;
      join(data.state);
      keep({ token: data.token, user: data.user });
      await api("/user/state", { method: "PUT", token: data.token, body: upload() }).catch(() => {});
      return data.user;
    },
    async leave() {
      await api("/auth/logout", { method: "POST", token }).catch(() => {});
      keep(null);
    },
    async erase() {
      await api("/auth/me", { method: "DELETE", token });
      keep(null);
    },
  }), [session, token, keep]);

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}
