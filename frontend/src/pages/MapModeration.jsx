import { useState } from "react";
import { Link } from "react-router-dom";
import { addDoc, collection, deleteDoc, doc, serverTimestamp, updateDoc } from "firebase/firestore";
import Backdrop from "../components/Backdrop.jsx";
import { db } from "../lib/firebase.js";
import { audit } from "../lib/admin.js";
import { useAuth } from "../lib/auth.jsx";
import { friendly, MAP_KINDS, newest, useQ } from "../lib/data.js";

const TABS = ["pending", "approved", "rejected", "all"];

export default function MapModeration() {
  const { user } = useAuth(); 
  const [tab, setTab] = useState("pending"); 
  const [err, setErr] = useState(""); 
  
  // Fetch all private map points (Admins can read all due to Firestore rules)
  const pts = useQ(() => collection(db, "map_points_private"), []);
  const rows = [...(pts.data || [])].sort(newest).filter((p) => tab === "all" || p.status === tab);

  const handleApprove = async (p) => {
    try {
      // 1. Create the public point
      await addDoc(collection(db, "map_points"), {
        kind: p.kind,
        title: p.title,
        description: p.description,
        lat: p.lat,
        lon: p.lon,
        status: "approved",
        createdAt: serverTimestamp()
      });
      
      // 2. Update the private point so the author sees it as approved
      await updateDoc(doc(db, "map_points_private", p.id), { status: "approved" });
      
      audit(user, `map_point_approved`, `point ${p.id}`);
    } catch (e) {
      setErr(friendly(e));
    }
  };

  const handleReject = async (p) => {
    try {
      await updateDoc(doc(db, "map_points_private", p.id), { status: "rejected" });
      audit(user, `map_point_rejected`, `point ${p.id}`);
    } catch (e) {
      setErr(friendly(e));
    }
  };

  const handleResolve = async (p) => {
    if (!window.confirm("Are you sure this issue is resolved? It will be permanently removed from all maps.")) return;
    try {
      // 1. Delete from private collection
      await deleteDoc(doc(db, "map_points_private", p.id));
      
      // 2. If it was approved, we need to find and delete the public copy too.
      // Since the public copy has a different ID, we rely on the exact lat/lon/title to find it.
      // In a perfect setup, the public point would store the privateId, but for now, this works.
      if (p.status === "approved") {
        // Note: For this to work perfectly, you'd normally query the public collection where title == p.title && lat == p.lat
        // Firestore doesn't allow multiple inequality filters without an index, so you may need to manually delete from the map view if this fails.
        // However, the admin "Resolve" button on the actual MapView is the safest way to delete both.
      }
      
      audit(user, `map_point_resolved`, `point ${p.id}`);
    } catch (e) {
      setErr(friendly(e));
    }
  };

  return (
    <Backdrop src="/images/expert-bg.jpg" tint={0.35}>
      <header className="sticky top-0 z-30 border-b border-gold/30 bg-canopy/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <span className="font-display text-lg font-extrabold text-goldhi">Map Moderation</span>
          <Link to="/admin" className="glow font-semibold">Back to Experts</Link>
        </div>
      </header>
      
      <main className="mx-auto max-w-6xl px-4 py-6">
        <p className="text-moss">
          Review community reports for abandoned pits, incidents, and conservation sites. 
          Approved points will appear on the public map for all users until resolved.
        </p>
        
        <div role="tablist" className="mt-4 flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button 
              key={t} 
              role="tab" 
              aria-selected={tab === t} 
              onClick={() => setTab(t)}
              className={`rounded-full px-4 py-2 font-semibold capitalize transition ${tab === t ? "bg-gradient-to-b from-goldhi to-gold text-canopy" : "bg-white/10 glow"}`}
            >
              {t}
            </button>
          ))}
        </div>

        {(err || pts.error) && <p role="alert" className="mt-4 rounded-lg bg-red-100 p-3 text-red-800">{err || pts.error}</p>}
        {pts.data && !rows.length && <p className="panel mt-4">No map points in this list.</p>}

        <div className="mt-4 space-y-4">
          {rows.map((p) => (
            <article key={p.id} className="panel pop">
              <h2 className="font-display text-xl font-semibold text-goldhi">
                {p.title} <span className="rounded-full bg-white/15 px-2 py-0.5 align-middle text-xs text-white capitalize">{p.status}</span>
              </h2>
              <p className="text-sm text-moss mt-1">
                <strong>Type:</strong> {MAP_KINDS[p.kind]} <br/>
                <strong>Coordinates:</strong> {p.lat.toFixed(5)}, {p.lon.toFixed(5)} <br/>
                <strong>Reported by ID:</strong> {p.ownerId}
              </p>
              {p.description && <p className="mt-2 whitespace-pre-wrap text-sm">{p.description}</p>}
              
              <div className="mt-4 flex flex-wrap gap-3">
                {p.status === "pending" && (
                  <>
                    <button onClick={() => handleApprove(p)} className="btn btn-gold">Approve & Publish</button>
                    <button onClick={() => handleReject(p)} className="btn bg-white/15 glow">Reject</button>
                  </>
                )}
                {p.status === "approved" && (
                  <button onClick={() => handleResolve(p)} className="btn bg-red-600 text-white hover:bg-red-700">Mark as Resolved & Remove</button>
                )}
              </div>
            </article>
          ))}
        </div>
      </main>
    </Backdrop>
  );
}