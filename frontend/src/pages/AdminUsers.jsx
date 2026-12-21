import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  collection,
  collectionGroup,
  getCountFromServer,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import Backdrop from "../components/Backdrop.jsx";
import { db, functions } from "../lib/firebase.js";
import { friendly, newest, toDate, useQ } from "../lib/data.js";

const TABS = ["Analytics", "Users", "Investor ESG", "Audit log"];
const cnt = async (q) => (await getCountFromServer(q)).data().count;
const by = async (col, field, values) =>
  Object.fromEntries(
    await Promise.all(
      values.map(async (v) => [
        v,
        await cnt(query(collection(db, col), where(field, "==", v))),
      ])
    )
  );

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function scoreInvestment(inv, mapPoints = [], rehab = []) {
  const nearbyIncidents = mapPoints.filter((p) => {
    if (p.kind !== "incident" && p.kind !== "water_pollution" && p.kind !== "land_degradation") return false;
    if (!p.lat || !p.lon || !inv.lat || !inv.lon) return false;
    return haversineKm(inv.lat, inv.lon, p.lat, p.lon) <= 5;
  });
  const projectRehab = rehab.filter(
    (r) =>
      r.area &&
      inv.location &&
      r.area.toLowerCase().includes(inv.location.toLowerCase().split(" ")[0])
  );
  let esgScore = 100;
  esgScore -= nearbyIncidents.length * 8;
  if (inv.stage === "suspended") esgScore -= 20;
  if (inv.stage === "preliminary") esgScore -= 5;
  if (projectRehab.length === 0) esgScore -= 10;
  if (projectRehab.some((r) => r.status === "done")) esgScore += 5;
  return Math.max(0, Math.min(100, esgScore));
}

function averageEsg(investments, mapPoints, rehab) {
  if (!investments.length) return null;
  const total = investments.reduce(
    (a, inv) => a + scoreInvestment(inv, mapPoints, rehab),
    0
  );
  return Math.round(total / investments.length);
}

const Group = ({ title, data }) => (
  <div className="panel py-4 sm:py-4">
    <h3 className="mb-2 font-semibold text-goldhi">{title}</h3>
    <ul className="space-y-1 text-sm">
      {Object.entries(data || {}).map(([k, v]) => (
        <li key={k} className="flex justify-between">
          <span className="capitalize">{String(k).replace("_", " ")}</span>
          <b>{v}</b>
        </li>
      ))}
    </ul>
  </div>
);

function Analytics() {
  const [an, setAn] = useState(null);
  const [err, setErr] = useState("");
  const experts = useQ(() => collection(db, "experts"), []);
  useEffect(() => {
    (async () => {
      try {
        setAn({
          users: await by("users", "role", [
            "miner",
            "expert",
            "researcher",
            "investor",
            "admin",
          ]),
          deactivated: await cnt(
            query(collection(db, "users"), where("active", "==", false))
          ),
          experts: await by("experts", "verification", [
            "pending",
            "verified",
            "rejected",
            "suspended",
          ]),
          requests: await by("requests", "status", [
            "open",
            "accepted",
            "declined",
            "closed",
          ]),
          stories: await by("stories", "status", ["pending", "approved", "rejected"]),
          map: await by("map_points_private", "status", ["pending", "approved", "rejected"]),
          discussions: await cnt(collection(db, "threads")),
          messages: await cnt(collectionGroup(db, "messages")),
          investments: await cnt(collection(db, "investments")),
        });
      } catch (e) {
        setErr(friendly(e));
      }
    })();
  }, []);
  const rs = (experts.data || []).reduce((a, e) => a + (e.ratingSum || 0), 0),
    rc = (experts.data || []).reduce((a, e) => a + (e.ratingCount || 0), 0);
  if (err) return <p role="alert" className="rounded-lg bg-red-100 p-3 text-red-800">{err}</p>;
  if (!an) return <p className="panel">Counting…</p>;
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Group title="Users by portal" data={an.users} />
      <Group title="Experts by status" data={an.experts} />
      <Group title="Consultation requests" data={an.requests} />
      <Group title="Stories" data={an.stories} />
      <Group title="Map points" data={an.map} />
      <Group
        title="Activity"
        data={{
          discussions: an.discussions,
          messages: an.messages,
          deactivated_users: an.deactivated,
          investments: an.investments,
          average_rating: rc ? (rs / rc).toFixed(2) : "none",
        }}
      />
    </div>
  );
}

function Users() {
  const [role, setRole] = useState("");
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");
  const { data, error } = useQ(() => query(collection(db, "users"), limit(300)), []);
  const rows = [...(data || [])]
    .filter((u) => u.active !== false)
    .sort(newest)
    .filter(
      (u) =>
        (!role || u.role === role) &&
        JSON.stringify([u.username, u.fullName]).toLowerCase().includes(q.toLowerCase())
    );
  const toggle = async (u) => {
    try {
      await httpsCallable(functions, "setUserActive")({
        uid: u.id,
        active: u.active === false,
      });
    } catch (e) {
      setErr(friendly(e));
    }
  };
  return (
    <>
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="ur" className="label">Portal</label>
          <select id="ur" className="field" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="">All</option>
            {["miner", "expert", "researcher", "investor", "admin"].map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </div>
        <div className="min-w-[200px] flex-1">
          <label htmlFor="uq" className="label">Search by name</label>
          <input id="uq" className="field" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>
      {(err || error) && (
        <p role="alert" className="rounded-lg bg-red-100 p-3 text-red-800">{err || error}</p>
      )}
      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[420px] text-left text-sm">
          <thead className="text-goldhi">
            <tr>
              <th className="py-1 pr-3">Name</th>
              <th className="pr-3">Portal</th>
              <th className="pr-3">Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id} className="border-t border-white/10">
                <td className="py-2 pr-3">{u.username || u.fullName}</td>
                <td className="pr-3 capitalize">{u.role}</td>
                <td className="pr-3">Active</td>
                <td>
                  <button onClick={() => toggle(u)} className="glow font-semibold text-goldhi underline">
                    Deactivate
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data && !rows.length && <p className="p-3">No active users match.</p>}
      </div>
    </>
  );
}

function InvestorESGAdmin() {
  const [investors, setInvestors] = useState([]);
  const [investments, setInvestments] = useState([]);
  const [mapPoints, setMapPoints] = useState([]);
  const [rehab, setRehab] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onSnapshot(
      query(collection(db, "users"), where("role", "==", "investor")),
      (snap) => {
        setInvestors(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "investments"), (snap) => {
      setInvestments(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "map_points"), (snap) => {
      setMapPoints(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "rehab"), (snap) => {
      setRehab(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, []);

  if (loading) return <p className="panel">Loading…</p>;

  const ranked = investors
    .map((u) => {
      const inv = investments.filter((i) => i.ownerId === u.id);
      return {
        id: u.id,
        name: u.fullName || u.username || u.email || "Investor",
        score: averageEsg(inv, mapPoints, rehab),
        projects: inv.length,
      };
    })
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1));

  return (
    <div className="panel overflow-x-auto">
      <table className="w-full min-w-[480px] text-left text-sm">
        <thead className="text-goldhi">
          <tr>
            <th className="py-1 pr-3">#</th>
            <th className="pr-3">Investor</th>
            <th className="pr-3">Projects</th>
            <th className="pr-3">Average ESG</th>
          </tr>
        </thead>
        <tbody>
          {ranked.map((r, i) => (
            <tr key={r.id} className="border-t border-white/10">
              <td className="py-2 pr-3">{i + 1}</td>
              <td className="pr-3">{r.name}</td>
              <td className="pr-3">{r.projects}</td>
              <td className="pr-3 font-semibold text-goldhi">
                {r.score ?? "n/a"}
                {r.score != null ? "/100" : ""}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!ranked.length && <p className="p-3">No investors yet.</p>}
    </div>
  );
}

function Audit() {
  const { data, error } = useQ(
    () => query(collection(db, "audit_logs"), orderBy("createdAt", "desc"), limit(80)),
    []
  );
  return (
    <div className="panel overflow-x-auto">
      {error && <p role="alert" className="text-red-200">{error}</p>}
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead className="text-goldhi">
          <tr>
            <th className="py-1 pr-3">When</th>
            <th className="pr-3">Action</th>
            <th className="pr-3">Detail</th>
            <th>By</th>
          </tr>
        </thead>
        <tbody>
          {(data || []).map((a) => (
            <tr key={a.id} className="border-t border-white/10">
              <td className="py-2 pr-3">{toDate(a.createdAt)?.toLocaleString("en-GB")}</td>
              <td className="pr-3">{a.action}</td>
              <td className="pr-3">{a.detail}</td>
              <td>{a.adminId}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {data && !data.length && <p className="p-3">No entries yet.</p>}
    </div>
  );
}

export default function AdminUsers() {
  const [tab, setTab] = useState("Analytics");
  return (
    <Backdrop src="/images/expert-bg.jpg" tint={0.35}>
      <header className="sticky top-0 z-30 border-b border-gold/30 bg-canopy/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <span className="font-display text-lg font-extrabold text-goldhi">
            Users and analytics
          </span>
          <Link to="/admin" className="glow font-semibold">
            Expert verification
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-4 px-4 py-6">
        <div role="tablist" className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`rounded-full px-4 py-2 font-semibold transition ${
                tab === t
                  ? "bg-gradient-to-b from-goldhi to-gold text-canopy"
                  : "bg-white/10 glow"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        {tab === "Analytics" && <Analytics />}
        {tab === "Users" && <Users />}
        {tab === "Investor ESG" && <InvestorESGAdmin />}
        {tab === "Audit log" && <Audit />}
      </main>
    </Backdrop>
  );
}