import { useState } from "react";
import { Button, Dialog, Field } from "../ui";
import { useAccount } from "./account";
import { useToast } from "./toast";

export function AccountDialog({ open, onClose }) {
  const { user, enter, leave, erase } = useAccount();
  const toast = useToast();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sure, setSure] = useState(false);
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const joining = mode === "register";

  const run = async (work, message) => {
    setBusy(true);
    setError("");
    try {
      await work();
      toast(message);
      setForm({ name: "", email: "", password: "" });
      setSure(false);
      setMode("login");
      onClose();
    } catch (problem) {
      setError(`${problem.message}.`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title={user ? "Your account" : joining ? "Create an account" : "Sign in"}>
      {user ? (
        <>
          <p>Signed in as {user.name} ({user.email}). Your saved bikes and garage are copied to this account.</p>
          <div className="row">
            <Button disabled={busy} onClick={() => run(leave, "Signed out")}>Sign out</Button>
            <Button kind="danger" disabled={busy} onClick={() => (sure ? run(erase, "Account deleted") : setSure(true))}>{sure ? "Yes, delete it for good" : "Delete account"}</Button>
          </div>
        </>
      ) : (
        <form className="stack" onSubmit={(event) => { event.preventDefault(); run(() => enter(mode, form), joining ? "Account created" : "Signed in"); }}>
          <p className="muted">An account carries your saved bikes and garage to your other devices. Everything else works without one.</p>
          {joining && <Field label="Name" autoComplete="name" value={form.name} onChange={set("name")} />}
          <Field label="Email" type="email" autoComplete="email" required value={form.email} onChange={set("email")} />
          <Field label={joining ? "Password, at least 8 characters" : "Password"} type="password" minLength={joining ? 8 : undefined} autoComplete={joining ? "new-password" : "current-password"} required value={form.password} onChange={set("password")} />
          <Button type="submit" kind="main" disabled={busy || !form.email || !form.password}>{busy ? "One moment" : joining ? "Create account" : "Sign in"}</Button>
          <Button kind="quiet" onClick={() => { setMode(joining ? "login" : "register"); setError(""); }}>{joining ? "I already have an account" : "Create an account instead"}</Button>
        </form>
      )}
      {error && <p role="alert" style={{ color: "var(--red)" }}>{error}</p>}
    </Dialog>
  );
}
