import { useEffect, useMemo } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Box, ToggleButton, ToggleButtonGroup } from "@mui/material";
import { buildLayers, allLatLngs } from "../mapData";

// Default marker image Vite me toot jaati hai, isliye number wala apna icon
function numberIcon(num, color) {
  return L.divIcon({
    className: "",
    html: `<div style="background:${color};color:#fff;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:bold;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35)">${num}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

// Map ko saare points dikhane layak zoom karta hai
function FitBounds({ points }) {
  const map = useMap();
  useEffect(() => {
    if (points.length > 0) {
      map.fitBounds(points, { padding: [30, 30] });
    }
  }, [map, points]);
  return null;
}

export default function MapView({ plan, center, selectedDay, onSelectDay }) {
  const layers = useMemo(() => buildLayers(plan, selectedDay), [plan, selectedDay]);
  const points = useMemo(() => allLatLngs(layers), [layers]);

  return (
    <Box>
      <ToggleButtonGroup
        size="small"
        exclusive
        value={selectedDay}
        onChange={(e, value) => {
          if (value !== null) onSelectDay(value);
        }}
        sx={{ mb: 1 }}
      >
        <ToggleButton value="all">All</ToggleButton>
        {plan.map((d) => (
          <ToggleButton key={d.day} value={d.day}>
            Day {d.day}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>

      <MapContainer center={center} zoom={13} style={{ height: 420, width: "100%" }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds points={points} />

        {layers.map((l) => (
          <Box key={l.day} component="span">
            {l.line.length > 1 && (
              <Polyline
                positions={l.line}
                pathOptions={{ color: l.color, weight: 4 }}
              />
            )}
            {l.closing && (
              <Polyline
                positions={l.closing}
                pathOptions={{ color: l.color, weight: 3, dashArray: "6 8" }}
              />
            )}
            {l.points.map((p) => (
              <Marker
                key={`${l.day}-${p.num}`}
                position={[p.lat, p.lon]}
                icon={numberIcon(p.num, l.color)}
                eventHandlers={{
                  click: () => onSelectDay(l.day),
                }}
              >
                <Popup>
                  <strong>{p.name}</strong> ({p.area})
                  <br />
                  Day {l.day}, stop {p.num}
                  {p.legKm !== null && <> · pichle stop se {p.legKm} km</>}
                </Popup>
              </Marker>
            ))}
          </Box>
        ))}
      </MapContainer>
    </Box>
  );
}