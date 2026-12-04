import { useEffect, useRef, useState } from "react";
import { useRows } from "./data";
type Point = { lat: number; lng: number };
interface Maps {
  Map: new (
    node: HTMLElement,
    options: { center: Point; zoom: number },
  ) => object;
  Marker: new (options: { map: object; position: Point; title: string }) => {
    addListener: (event: string, callback: () => void) => void;
  };
  InfoWindow: new () => {
    setContent: (value: HTMLElement) => void;
    open: (map: object, marker: object) => void;
  };
}
declare global {
  interface Window {
    google?: { maps: Maps };
  }
}
let loading: Promise<Maps> | undefined;
function loadMap(key: string) {
  loading ??= new Promise<Maps>((resolve, reject) => {
    const script = document.createElement("script");
    script.src =
      "https://maps.googleapis.com/maps/api/js?key=" + encodeURIComponent(key);
    script.onload = () =>
      window.google?.maps
        ? resolve(window.google.maps)
        : reject(new Error("Maps API unavailable."));
    script.onerror = () => {
      loading = undefined;
      reject(new Error("Google Maps could not load."));
    };
    document.head.appendChild(script);
  });
  return loading;
}
export default function ZoneMap() {
  const zones = useRows("/zones"),
    users = useRows("/users"),
    alerts = useRows("/alerts", "severity=Critical");
  const month = new Date().toISOString().slice(0, 7);
  const readings = useRows(
    "/readings",
    "timestamp_gte=" +
      month +
      "-01&timestamp_lte=" +
      month +
      "-31T23:59:59.999Z",
  );
  const ref = useRef<HTMLDivElement>(null),
    [error, setError] = useState("");
  const key = import.meta.env.VITE_GOOGLE_MAPS_KEY;
  useEffect(() => {
    if (!key || !zones.key || !users.key || !alerts.key || !readings.key)
      return;
    let cancelled = false;
    loadMap(key)
      .then((maps) => {
        if (cancelled || !ref.current) return;
        const map = new maps.Map(ref.current, {
          center: { lat: 13.12, lng: 74.85 },
          zoom: 9,
        });
        const info = new maps.InfoWindow();
        for (const zone of zones.rows) {
          const marker = new maps.Marker({
            map,
            position: {
              lat: Number(zone.latitude),
              lng: Number(zone.longitude),
            },
            title: String(zone.city),
          });
          marker.addListener("click", () => {
            const content = document.createElement("div");
            const usage = readings.rows
              .filter((r) => r.zoneId === zone.id)
              .reduce((sum, r) => sum + Number(r.consumption), 0);
            content.textContent =
              zone.city +
              " · " +
              users.rows.filter((u) => u.zoneId === zone.id).length +
              " users · " +
              usage.toFixed(1) +
              " kWh this month · " +
              alerts.rows.filter((a) => a.zoneId === zone.id).length +
              " critical alerts";
            info.setContent(content);
            info.open(map, marker);
          });
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e.message);
      });
    return () => {
      cancelled = true;
    };
  }, [key, zones, users, alerts, readings]);
  return (
    <section className="md-panel">
      <h2>Zone map</h2>
      {(zones.error || users.error || alerts.error || readings.error) && (
        <p role="alert">Could not load zone statistics.</p>
      )}
      {!key ? (
        <p>Set VITE_GOOGLE_MAPS_KEY in .env to display the map.</p>
      ) : (
        <div ref={ref} style={{ height: 360 }} />
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
