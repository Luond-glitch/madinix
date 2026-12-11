import { useMemo, useState, useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// ==========================================
// 1. INLINE SVG RED MARKERS (No external URLs)
// ==========================================

// Normal Red Marker
const redIcon = L.divIcon({
  className: 'custom-red-marker',
  html: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 36" width="25" height="41">
          <path fill="#ef4444" stroke="#b91c1c" stroke-width="1.5" d="M12 0C5.373 0 0 5.373 0 12c0 9.375 12 24 12 24s12-14.625 12-24c0-6.627-5.373-12-12-12zm0 18c-3.314 0-6-2.686-6-6s2.686-6 6-6 6 2.686 6 6-2.686 6-6 6z"/>
         </svg>`,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

// Selected Red Marker (Slightly larger with a gold glow)
const selectedRedIcon = L.divIcon({
  className: 'custom-red-marker-selected',
  html: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 36" width="35" height="49" style="filter: drop-shadow(0 0 8px rgba(255,215,0,0.9));">
          <path fill="#ef4444" stroke="#fbbf24" stroke-width="2" d="M12 0C5.373 0 0 5.373 0 12c0 9.375 12 24 12 24s12-14.625 12-24c0-6.627-5.373-12-12-12zm0 18c-3.314 0-6-2.686-6-6s2.686-6 6-6 6 2.686 6 6-2.686 6-6 6z"/>
         </svg>`,
  iconSize: [35, 49],
  iconAnchor: [17.5, 49],
  popupAnchor: [1, -34],
});

// ==========================================
// 2. HELPER COMPONENT
// ==========================================

/** Helper child component to recenter map when selection changes */
function FlyTo({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position) map.flyTo(position, 12, { duration: 1.2 });
  }, [position, map]);
  return null;
}

// ==========================================
// 3. MAIN MAP COMPONENT
// ==========================================

export default function OfficeMap({
  offices,
  title,
  placeholder = "Search offices…",
  emptyMsg = "No office found.",
}) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);

  // Filter by name, county, address
  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    if (!s) return offices;
    return offices.filter(
      (o) =>
        o.name.toLowerCase().includes(s) ||
        (o.county || "").toLowerCase().includes(s) ||
        (o.address || "").toLowerCase().includes(s)
    );
  }, [search, offices]);

  // Auto-select when only one match
  useEffect(() => {
    if (filtered.length === 1) setSelected(filtered[0]);
  }, [filtered]);

  const center = selected
    ? [selected.lat, selected.lng]
    : [-0.0236, 37.9062]; // Kenya center

  return (
    <div className="panel pop">
      <h2 className="font-display text-2xl font-extrabold text-goldhi mb-4">
        {title}
      </h2>

      {/* Search bar */}
      <div className="mb-4">
        <label htmlFor="office-search" className="sr-only">
          {placeholder}
        </label>
        <input
          id="office-search"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={placeholder}
          className="field py-2 text-sm w-full max-w-md"
        />
        {search && (
          <p className="mt-1 text-sm text-white/70">
            {filtered.length} match{filtered.length !== 1 ? "es" : ""}
          </p>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-[1fr_320px]">
        {/* Map Area */}
        <div className="rounded-xl overflow-hidden border border-gold/30 h-[500px]">
          <MapContainer
            center={center}
            zoom={7}
            scrollWheelZoom
            style={{ height: "100%", width: "100%", zIndex: 0 }}
          >
            {/* OpenStreetMap Tiles */}
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            
            <FlyTo position={selected ? [selected.lat, selected.lng] : null} />

            {filtered.map((o) => (
              <Marker
                key={o.id}
                position={[o.lat, o.lng]}
                icon={selected?.id === o.id ? selectedRedIcon : redIcon}
                eventHandlers={{ click: () => setSelected(o) }}
              >
                <Popup>
                  <strong>{o.name}</strong>
                  <br />
                  {o.address}
                  {o.phone && (
                    <>
                      <br />
                      📞 {o.phone}
                    </>
                  )}
                  {o.email && (
                    <>
                      <br />
                      ✉️ <a href={`mailto:${o.email}`}>{o.email}</a>
                    </>
                  )}
                  {o.officers?.length > 0 && (
                    <>
                      <br />
                      <em>Officers: {o.officers.join(", ")}</em>
                    </>
                  )}
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>

        {/* Side List */}
        <div className="gold-scroll overflow-y-auto max-h-[500px] rounded-xl border border-gold/30 bg-canopy/60 p-2">
          {filtered.length === 0 && (
            <p className="p-3 text-white/60 text-sm">{emptyMsg}</p>
          )}
          {filtered.map((o) => (
            <button
              key={o.id}
              onClick={() => setSelected(o)}
              className={`w-full text-left rounded-lg px-3 py-2 mb-1 transition ${
                selected?.id === o.id
                  ? "bg-gradient-to-r from-goldhi to-gold text-canopy"
                  : "glow hover:bg-white/10 text-white"
              }`}
            >
              <span className="block font-semibold">{o.name}</span>
              <span className="block text-xs opacity-80">{o.county}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Selected office details card */}
      {selected && (
        <div className="mt-4 rounded-xl border border-gold/30 bg-white/5 p-4">
          <h3 className="font-bold text-goldhi text-lg">{selected.name}</h3>
          <p className="text-white/90 text-sm mt-1">📍 {selected.address}</p>
          {selected.phone && (
            <p className="text-white/90 text-sm">📞 {selected.phone}</p>
          )}
          {selected.email && (
            <p className="text-white/90 text-sm">
              ✉️{" "}
              <a
                href={`mailto:${selected.email}`}
                className="underline hover:text-goldhi"
              >
                {selected.email}
              </a>
            </p>
          )}
          {selected.officers?.length > 0 && (
            <p className="text-white/80 text-sm mt-2">
              <strong>Officers:</strong> {selected.officers.join(", ")}
            </p>
          )}
        </div>
      )}
    </div>
  );
}