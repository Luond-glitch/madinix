import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { addDoc, collection, query, serverTimestamp, where, doc, deleteDoc } from "firebase/firestore";
import { db } from "../lib/firebase.js";
import { useAuth } from "../lib/auth.jsx";
import { MAP_KINDS, friendly, useQ } from "../lib/data.js";
import { useI18n } from "../lib/i18n.jsx";

// Expanded Colors for new categories
const COLORS = { 
  abandoned_pit: "#c2410c", 
  incident: "#dc2626", 
  rehabilitation: "#16a34a",
  active_mining: "#eab308",
  conservation: "#3b82f6",
  water_pollution: "#06b6d4",
  land_degradation: "#78350f"
};

const ST = { pending: "Waiting for review", approved: "Shown on the map", rejected: "Not shown" };
// Center of Kenya
const CENTER = [0.0236, 37.9062]; 

export default function MapView() {
  const { user } = useAuth(); 
  const { t } = useI18n();
  const el = useRef(null), map = useRef(null), layer = useRef(null), pin = useRef(null);
  const [sel, setSel] = useState(null), [err, setErr] = useState(""), [ok, setOk] = useState(""), [busy, setBusy] = useState(false);
  const [f, setF] = useState({ kind: "", title: "", description: "" });
  
  // Search & Layer state
  const [searchQ, setSearchQ] = useState("");
  const [mapType, setMapType] = useState("street"); // street | satellite

  // Is this user an admin?
  const isAdmin = user.role === "admin";

  // Fetch public approved points (visible to everyone) and user's private points
  const pub = useQ(() => query(collection(db, "map_points"), where("status", "==", "approved")), []);
  const mine = useQ(() => query(collection(db, "map_points_private"), where("ownerId", "==", user.uid)), [user.uid]);
  const mineIds = new Set((mine.data || []).map((p) => p.id));

  // Helper to build popup content safely
  const createPopup = (p, exact) => {
    const d = document.createElement("div"); 
    d.className = "text-sm text-gray-800";
    const b = document.createElement("b"); 
    b.textContent = p.title; 
    d.append(b);
    
    const k = document.createElement("div"); 
    k.className = "text-xs text-gray-500 mb-1";
    k.textContent = MAP_KINDS[p.kind] + (exact ? "" : " (approximate)"); 
    d.append(k);
    
    if (p.description) { 
      const t = document.createElement("div"); 
      t.textContent = p.description; 
      d.append(t); 
    }
    
    // If Admin, add a "Resolve" button to clear the point permanently
    if (isAdmin) {
      const btn = document.createElement("button");
      btn.textContent = "Resolve & Remove";
      btn.className = "mt-2 bg-red-600 text-white px-2 py-1 rounded text-xs hover:bg-red-700 w-full";
      btn.onclick = async () => {
        if (window.confirm("Are you sure this issue is resolved? It will be permanently removed from all maps.")) {
          try {
            await deleteDoc(doc(db, "map_points", p.id));
            await deleteDoc(doc(db, "map_points_private", p.id));
            alert("Point resolved and removed.");
          } catch (e) { alert(friendly(e)); }
        }
      };
      d.append(btn);
    }
    return d;
  };

  // Setup Map
  useEffect(() => {
    const m = L.map(el.current).setView(CENTER, 6);
    map.current = m;
    
    layer.current = L.layerGroup().addTo(m); 
    m.on("click", (e) => setSel(e.latlng));
    
    return () => { m.remove(); map.current = null; };
  }, []);

  // Handle Map Type (Street vs Satellite)
  useEffect(() => {
    if (!map.current) return;
    
    // Clear existing tile layers
    map.current.eachLayer((layer) => {
      if (layer instanceof L.TileLayer) map.current.removeLayer(layer);
    });

    const streetUrl = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
    const satUrl = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";

    L.tileLayer(mapType === "street" ? streetUrl : satUrl, {
      maxZoom: 19,
      attribution: mapType === "street" ? "&copy; OpenStreetMap" : "&copy; Esri"
    }).addTo(map.current);
  }, [mapType]);

  // Render Markers
  useEffect(() => {
    layer.current?.clearLayers();
    const dot = (p, exact, pending) => L.circleMarker([p.lat, p.lon], { 
      radius: 9, color: "#fff", weight: 2, 
      fillColor: COLORS[p.kind] || COLORS.incident, 
      fillOpacity: pending ? 0.5 : 0.95 
    }).bindPopup(createPopup(p, exact)).addTo(layer.current);

    (pub.data || []).filter((p) => !mineIds.has(p.id)).forEach((p) => dot(p, false, false));
    (mine.data || []).forEach((p) => dot(p, true, p.status === "pending"));
  }, [pub.data, mine.data]); // eslint-disable-line

  // Render selected pin
  useEffect(() => { 
    if (!map.current) return; 
    pin.current?.remove(); 
    if (sel) pin.current = L.circleMarker(sel, { radius: 11, color: "#ffd84d", weight: 4, fillColor: "#ffd84d", fillOpacity: 0.3 }).addTo(map.current); 
  }, [sel]);

  // Handle Search
  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQ.trim()) return;
    try {
      setBusy(true);
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQ + ", Kenya")}`);
      const data = await res.json();
      if (data && data.length > 0) {
        const { lat, lon } = data[0];
        map.current.flyTo([lat, lon], 12);
      } else {
        alert("Location not found in Kenya. Try a different name.");
      }
    } catch (err) {
      alert("Search failed. Check your internet.");
    } finally {
      setBusy(false);
    }
  };

  // Submit Point
  const submit = async (e) => {
    e.preventDefault(); if (!sel) return setErr("Tap the map to choose the spot first.");
    setBusy(true); setErr(""); setOk("");
    try {
      await addDoc(collection(db, "map_points_private"), { 
        ownerId: user.uid, kind: f.kind, title: f.title.trim(), description: f.description.trim() || null, 
        lat: sel.lat, lon: sel.lng, status: "pending", createdAt: serverTimestamp() 
      });
      setF({ kind: "", title: "", description: "" }); setSel(null); 
      setOk("Sent for review. Once approved, it will appear on the map for everyone.");
    } catch (x) { setErr(friendly(x)); } finally { setBusy(false); }
  };

  return (
    <section className="pop space-y-4">
      <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">{t("Map")}</h1>
      <p className="max-w-3xl">
        {t("Community map of abandoned pits, environmental incidents, active mining sites, and conservation efforts across Kenya. Points are reviewed by admins before being shown permanently until resolved.")}
      </p>

      {/* Control Bar: Search & Layer Toggles */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-canopy/50 p-3 rounded-xl border border-gold/30">
        <form onSubmit={handleSearch} className="flex w-full sm:w-1/2 gap-2">
          <input 
            type="text" 
            placeholder="Search town, county or place..." 
            className="field py-1.5 text-sm flex-1" 
            value={searchQ} 
            onChange={(e) => setSearchQ(e.target.value)} 
          />
          <button type="submit" className="btn btn-gold py-1.5 px-4 text-sm" disabled={busy}>
            {t("Search")}
          </button>
        </form>

        <div className="flex gap-2 bg-white/10 p-1 rounded-lg">
          <button 
            onClick={() => setMapType("street")} 
            className={`px-3 py-1 text-sm rounded ${mapType === "street" ? "bg-goldhi text-canopy font-bold" : "text-white hover:bg-white/10"}`}
          >
            {t("Street Map")}
          </button>
          <button 
            onClick={() => setMapType("satellite")} 
            className={`px-3 py-1 text-sm rounded ${mapType === "satellite" ? "bg-goldhi text-canopy font-bold" : "text-white hover:bg-white/10"}`}
          >
            {t("Satellite")}
          </button>
        </div>
      </div>

      {/* Map Container */}
      <div className="panel overflow-hidden p-0 sm:p-0 relative z-0">
        <div ref={el} className="h-[60vh] min-h-[400px] w-full" aria-label="Community Map of Kenya" />
      </div>

      {/* Legend */}
      <ul className="flex flex-wrap gap-4 text-sm">
        {Object.entries(MAP_KINDS).map(([k, v]) => (
          <li key={k} className="flex items-center gap-2">
            <span className="inline-block h-3.5 w-3.5 rounded-full" style={{ background: COLORS[k] }} />
            {v}
          </li>
        ))}
      </ul>

      {/* Form to report a location */}
      <form onSubmit={submit} className="panel space-y-3">
        <h2 className="font-display text-xl font-semibold text-goldhi">{t("Report a location")}</h2>
        <p className="text-sm">{sel ? `Spot chosen: ${sel.lat.toFixed(5)}, ${sel.lng.toFixed(5)}` : t("Tap the map to choose the spot.")}</p>
        
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label">{t("What is it?")}</label>
            <select required className="field" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>
              <option value="">{t("Choose")}</option>
              {Object.entries(MAP_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div>
            <label className="label">{t("Short title")}</label>
            <input required minLength={3} maxLength={120} className="field" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
          </div>
        </div>
        
        <div>
          <label className="label">{t("Details (optional, no phone numbers)")}</label>
          <textarea rows={3} maxLength={1000} className="field" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
        </div>
        
        {(err || pub.error || mine.error) && <p role="alert" className="rounded-lg bg-red-100 p-3 text-red-800">{err || pub.error || mine.error}</p>}
        {ok && <p className="rounded-lg bg-white/15 p-3 text-sm">{ok}</p>}
        
        <button className="btn btn-gold" disabled={busy}>{busy ? "Sending…" : "Submit for review"}</button>
      </form>

      {/* User's own points */}
      {(mine.data || []).length > 0 && (
        <div>
          <h2 className="mb-2 font-display text-xl font-semibold text-goldhi">{t("My reported points")}</h2>
          <ul className="space-y-2">
            {mine.data.map((p) => (
              <li key={p.id} className="panel py-3 sm:py-3 text-sm">
                {p.title} <span className="text-moss">· {MAP_KINDS[p.kind]} · {ST[p.status]}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}