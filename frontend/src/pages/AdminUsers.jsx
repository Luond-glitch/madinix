import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { collection, collectionGroup, getCountFromServer, limit, orderBy, query, where } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import Backdrop from "../components/Backdrop.jsx";
import { db, functions } from "../lib/firebase.js";
import { friendly, fmtDate, newest, toDate, useQ } from "../lib/data.js";

const TABS = ["Analytics", "Users", "Audit log"];
const cnt = async (q) => (await getCountFromServer(q)).data().count;
const by = async (col, field, values) => Object.fromEntries(await Promise.all(values.map(async (v) => [v, await cnt(query(collection(db, col), where(field, "==", v)))])));
const Group = ({ title, data }) => (
  <div className="panel py-4 sm:py-4"><h3 className="mb-2 font-semibold text-goldhi">{title}</h3>
    <ul className="space-y-1 text-sm">{Object.entries(data || {}).map(([k, v]) => <li key={k} className="flex justify-between"><span className="capitalize">{String(k).replace("_", " ")}</span><b>{v}</b></li>)}</ul></div>
);

function Analytics() {
  const [an, setAn] = useState(null); const [err, setErr] = useState("");
  const experts = useQ(() => collection(db, "experts"), []);
  useEffect(() => {
    (async () => {
      try {
        setAn({
          users: await by("users", "role", ["miner", "expert", "researcher", "admin"]), deactivated: await cnt(query(collection(db, "users"), where("active", "==", false))),
          experts: await by("experts", "verification", ["pending", "verified", "rejected", "suspended"]), requests: await by("requests", "status", ["open", "accepted", "declined", "closed"]),
          stories: await by("stories", "status", ["pending", "approved", "rejected"]), map: await by("map_points_private", "status", ["pending", "approved", "rejected"]),
          ai: await by("ai_usage", "provider", ["Gemini", "ChatGPT", "Cohere", "library", "built-in"]),
          discussions: await cnt(collection(db, "threads")), messages: await cnt(collectionGroup(db, "messages")),
        });
      } catch (e) { setErr(friendly(e)); }
    })();
  }, []);
  const rs = (experts.data || []).reduce((a, e) => a + (e.ratingSum || 0), 0), rc = (experts.data || []).reduce((a, e) => a + (e.ratingCount || 0), 0);
  if (err) return <p role="alert" className="rounded-lg bg-red-100 p-3 text-red-800">{err}</p>;
  if (!an) return <p className="panel">Counting…</p>;
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Group title="Users by portal" data={an.users} /><Group title="Experts by status" data={an.experts} /><Group title="Consultation requests" data={an.requests} />
      <Group title="Stories" data={an.stories} /><Group title="Map points" data={an.map} /><Group title="AI answers (all time)" data={an.ai} />
      <Group title="Activity" data={{ discussions: an.discussions, messages: an.messages, deactivated_users: an.deactivated, average_rating: rc ? (rs / rc).toFixed(2) : "none" }} /></div>
  );
}

function Users() {
  const [role, setRole] = useState(""); const [q, setQ] = useState(""); const [err, setErr] = useState("");
  const { data, error } = useQ(() => query(collection(db, "users"), limit(300)), []);
  const rows = [...(data || [])].sort(newest).filter((u) => (!role || u.role === role) && JSON.stringify([u.username, u.fullName, u.email, u.phone]).toLowerCase().includes(q.toLowerCase()));
  const toggle = async (u) => { try { await httpsCallable(functions, "setUserActive")({ uid: u.id, active: u.active === false }); } catch (e) { setErr(friendly(e)); } };
  return (
    <>
      <div className="flex flex-wrap items-end gap-3"><div><label htmlFor="ur" className="label">Portal</label><select id="ur" className="field" value={role} onChange={(e) => setRole(e.target.value)}><option value="">All</option>{["miner", "expert", "researcher", "admin"].map((r) => <option key={r}>{r}</option>)}</select></div>
        <div className="min-w-[200px] flex-1"><label htmlFor="uq" className="label">Search name, email or phone</label><input id="uq" className="field" value={q} onChange={(e) => setQ(e.target.value)} /></div></div>
      {(err || error) && <p role="alert" className="rounded-lg bg-red-100 p-3 text-red-800">{err || error}</p>}
      <div className="panel overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm"><thead className="text-goldhi"><tr><th className="py-1 pr-3">Name</th><th className="pr-3">Portal</th><th className="pr-3">Email</th><th className="pr-3">Phone</th><th className="pr-3">Status</th><th /></tr></thead>
        <tbody>{rows.map((u) => <tr key={u.id} className="border-t border-white/10"><td className="py-2 pr-3">{u.username || u.fullName}</td><td className="pr-3 capitalize">{u.role}</td><td className="pr-3">{u.role === "miner" ? "-" : u.email || "-"}</td><td className="pr-3">{u.phone || "-"}</td>
          <td className="pr-3">{u.active === false ? "Deactivated" : "Active"}</td><td><button onClick={() => toggle(u)} className="glow font-semibold text-goldhi underline">{u.active === false ? "Reactivate" : "Deactivate"}</button></td></tr>)}</tbody></table>
        {data && !rows.length && <p className="p-3">No users match.</p>}</div>
    </>
  );
}

function Audit() {
  const { data, error } = useQ(() => query(collection(db, "audit_logs"), orderBy("createdAt", "desc"), limit(80)), []);
  return (
    <div className="panel overflow-x-auto">{error && <p role="alert" className="text-red-200">{error}</p>}
      <table className="w-full min-w-[560px] text-left text-sm"><thead className="text-goldhi"><tr><th className="py-1 pr-3">When</th><th className="pr-3">Action</th><th className="pr-3">Detail</th><th>By</th></tr></thead>
        <tbody>{(data || []).map((a) => <tr key={a.id} className="border-t border-white/10"><td className="py-2 pr-3">{toDate(a.createdAt)?.toLocaleString("en-GB")}</td><td className="pr-3">{a.action}</td><td className="pr-3">{a.detail}</td><td>{a.adminId}</td></tr>)}</tbody></table>
      {data && !data.length && <p className="p-3">No entries yet.</p>}</div>
  );
}

export default function AdminUsers() {
  const [tab, setTab] = useState("Analytics");
  return (
    <Backdrop src="/images/expert-bg.jpg" tint={0.35}>
      <header className="sticky top-0 z-30 border-b border-gold/30 bg-canopy/90 backdrop-blur"><div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <span className="font-display text-lg font-extrabold text-goldhi">Users and analytics</span><Link to="/admin" className="glow font-semibold">Expert verification</Link></div></header>
      <main className="mx-auto max-w-6xl space-y-4 px-4 py-6">
        <div role="tablist" className="flex flex-wrap gap-2">{TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`rounded-full px-4 py-2 font-semibold transition ${tab === t ? "bg-gradient-to-b from-goldhi to-gold text-canopy" : "bg-white/10 glow"}`}>{t}</button>)}</div>
        {tab === "Analytics" && <Analytics />}{tab === "Users" && <Users />}{tab === "Audit log" && <Audit />}
      </main>
    </Backdrop>
  );
}
