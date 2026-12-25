import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";
import { PageHead } from "../shell/bikes";
import { useToast } from "../shell/toast";
import { Button, Chips, Dialog, Empty, Field } from "../ui";

const FORMS = {
  events: [["title", "Title", { required: true }], ["city", "City", { required: true }], ["venue", "Venue"], ["date", "First day", { type: "date", required: true }], ["endDate", "Last day", { type: "date" }], ["url", "Link", { type: "url" }], ["details", "Details", { rows: 3 }]],
  dealers: [["name", "Name", { required: true }], ["city", "City", { required: true }], ["brand", "Brand"], ["address", "Address"], ["phone", "Phone", { type: "tel" }], ["url", "Link", { type: "url" }]],
};

function Editor({ type, row, onSave, onClose }) {
  const [form, setForm] = useState(row);
  const [error, setError] = useState("");
  const submit = async (event) => {
    event.preventDefault();
    try {
      await onSave(form);
    } catch (problem) {
      setError(`${problem.message}.`);
    }
  };
  return (
    <Dialog open onClose={onClose} title={row.id ? "Edit entry" : type === "events" ? "New event" : "New dealer"}>
      <form className="stack" onSubmit={submit}>
        {FORMS[type].map(([key, label, rest]) => <Field key={key} label={label} value={form[key] || ""} onChange={(event) => setForm({ ...form, [key]: event.target.value })} {...rest} />)}
        {error && <p role="alert" style={{ color: "var(--red)" }}>{error}</p>}
        <Button type="submit" kind="main">Save entry</Button>
      </form>
    </Dialog>
  );
}

export default function Admin() {
  const toast = useToast();
  // Kept in memory only, so the key is gone when the tab closes.
  const [key, setKey] = useState("");
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [type, setType] = useState("events");
  const [rows, setRows] = useState([]);
  const [editing, setEditing] = useState(null);
  const [sure, setSure] = useState(null);

  const load = useCallback(() => api(`/listings/${type}`).then(({ data }) => setRows(data)).catch((problem) => toast(problem.message, { kind: "fail" })), [type, toast]);
  useEffect(() => { if (open) load(); }, [open, load]);

  const save = async (form) => {
    await api(`/admin/${type}${form.id ? `/${form.id}` : ""}`, { method: form.id ? "PUT" : "POST", token: key, body: form });
    setEditing(null);
    toast("Entry saved");
    load();
  };
  const remove = async (row) => {
    try {
      await api(`/admin/${type}/${row.id}`, { method: "DELETE", token: key });
      toast("Entry deleted");
      load();
    } catch (problem) {
      toast(problem.message, { kind: "fail" });
    }
    setSure(null);
  };

  if (!open) {
    return (
      <>
        <PageHead title="Admin">Add rider events and dealers to the site.</PageHead>
        <form className="wrap page-end stack admin-key" onSubmit={async (event) => { event.preventDefault(); setError(""); try { await api("/admin/check", { token: key }); setOpen(true); } catch (problem) { setError(`${problem.message}.`); } }}>
          <Field label="Admin key" type="password" autoComplete="off" required value={key} onChange={(event) => setKey(event.target.value)} />
          <Button type="submit" kind="main" disabled={!key}>Open admin</Button>
          {error && <p role="alert" style={{ color: "var(--red)" }}>{error}</p>}
          <p className="small muted">The key is the ADMIN_TOKEN setting on the server.</p>
        </form>
      </>
    );
  }
  return (
    <>
      <PageHead title="Admin" />
      <div className="wrap page-end stack">
        <div className="section-head"><Chips label="List" value={type} onChange={(value) => { setRows([]); setType(value); }} options={[["events", "Events"], ["dealers", "Dealers"]]} /><Button kind="main" onClick={() => setEditing({})}>{type === "events" ? "New event" : "New dealer"}</Button></div>
        {!rows.length && <Empty title="Nothing here yet">What you add shows on the public pages straight away.</Empty>}
        <ul className="places">{rows.map((row) => <li key={row.id}><div><h3>{row.title || row.name}</h3><p className="muted">{[row.city, row.date].filter(Boolean).join(", ")}</p></div><div className="row"><Button onClick={() => setEditing(row)}>Edit</Button><Button kind={sure === row.id ? "danger" : "quiet"} onClick={() => (sure === row.id ? remove(row) : setSure(row.id))}>{sure === row.id ? "Yes, delete" : "Delete"}</Button></div></li>)}</ul>
        {editing && <Editor type={type} row={editing} onSave={save} onClose={() => setEditing(null)} />}
      </div>
    </>
  );
}
