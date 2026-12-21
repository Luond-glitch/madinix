import { useEffect, useState } from "react";
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import { db } from "../lib/firebase.js";
import { useAuth } from "../lib/auth.jsx";
import { useI18n } from "../lib/i18n.jsx";
import { fmtDate, friendly, newest } from "../lib/data.js";

const ST = { accepted: "In progress", closed: "Completed" };
const kb = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export default function Reports() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const reqs = (await getDocs(query(collection(db, "requests"), where("expertId", "==", user.uid))))
          .docs.map((x) => ({ id: x.id, ...x.data() }))
          .sort(newest);
        const rows = [], files = [];
        for (const r of reqs) {
          const rt = await getDoc(doc(db, "requests", r.id, "ratings", "rating"));
          rows.push({
            ref: r.ref, service: r.service, location: r.location, status: r.status,
            created: r.createdAt, stars: rt.exists() ? rt.data().stars : null,
            comment: rt.exists() ? rt.data().comment : null,
          });
          (await getDocs(collection(db, "requests", r.id, "files"))).forEach((f) =>
            files.push({ id: f.id, ref: r.ref, ...f.data() })
          );
        }
        const stars = rows.filter((r) => r.stars).map((r) => r.stars);
        setD({
          rows, files,
          stats: {
            accepted: rows.length,
            active: rows.filter((r) => r.status === "accepted").length,
            completed: rows.filter((r) => r.status === "closed").length,
            rating: stars.length ? (stars.reduce((a, b) => a + b, 0) / stars.length).toFixed(1) : null,
            ratingCount: stars.length,
          },
        });
      } catch (e) { setErr(friendly(e)); }
    })();
  }, [user.uid]);

  const csv = () => {
    const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [
      [
        t("Reference"), t("Service"), t("Location"), t("Status"), t("Date"),
        t("Rating"), t("Comment"),
      ],
      ...d.rows.map((r) => [
        r.ref, r.service, r.location, t(ST[r.status] || r.status),
        fmtDate(r.created), r.stars, r.comment,
      ]),
    ];
    const url = URL.createObjectURL(new Blob([lines.map((l) => l.map(q).join(",")).join("\n")], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "consultation-records.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const tiles = d && [
    ["Accepted", d.stats.accepted],
    ["In progress", d.stats.active],
    ["Completed", d.stats.completed],
    ["Average rating", d.stats.rating ? `${d.stats.rating} / 5 (${d.stats.ratingCount})` : "No ratings yet"],
  ];

  return (
    <section className="pop space-y-5">
      <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">{t("Reports and records")}</h1>
      {err && <p role="alert" className="rounded-lg bg-red-100 p-3 text-red-800">{err}</p>}

      {tiles && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {tiles.map(([l, v]) => (
            <div key={l} className="panel py-4 text-center sm:py-4">
              <p className="text-sm text-moss">{t(l)}</p>
              <p className="font-display text-2xl font-extrabold text-goldhi">{typeof v === "string" ? t(v) : v}</p>
            </div>
          ))}
        </div>
      )}

      {d && (
        <div className="panel overflow-x-auto">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-goldhi">{t("Consultation history")}</h2>
            <button onClick={csv} disabled={!d.rows.length} className="btn btn-gold text-sm">{t("Download CSV")}</button>
          </div>
          {!d.rows.length ? (
            <p>{t("No consultations yet. Accept a request under Available Clients.")}</p>
          ) : (
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="text-goldhi">
                <tr>
                  <th className="py-1 pr-3">{t("Ref")}</th>
                  <th className="pr-3">{t("Service")}</th>
                  <th className="pr-3">{t("Place")}</th>
                  <th className="pr-3">{t("Status")}</th>
                  <th className="pr-3">{t("Date")}</th>
                  <th>{t("Rating")}</th>
                </tr>
              </thead>
              <tbody>
                {d.rows.map((r) => (
                  <tr key={r.ref} className="border-t border-white/10">
                    <td className="py-2 pr-3">{r.ref}</td>
                    <td className="pr-3">{t(r.service)}</td>
                    <td className="pr-3">{t(r.location)}</td>
                    <td className="pr-3">{t(ST[r.status] || r.status)}</td>
                    <td className="pr-3">{fmtDate(r.created)}</td>
                    <td>{r.stars ? `${r.stars}/5` : "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {d && (
        <div className="panel">
          <h2 className="mb-2 font-display text-xl font-semibold text-goldhi">{t("Documents")}</h2>
          {!d.files.length ? (
            <p className="text-sm">{t("Files shared in your consultations appear here. Open a consultation and use its Files tab to download them.")}</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {d.files.map((f) => (
                <li key={f.id}>
                  <span className="font-semibold text-goldhi">{f.name}</span>{" "}
                  <span className="text-moss">· {f.ref} · {kb(f.size)} · {fmtDate(f.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}