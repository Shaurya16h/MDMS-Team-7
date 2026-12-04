import { useContext, useState } from "react";
import { PieChart, Pie, Tooltip, ResponsiveContainer } from "recharts";
import UsageChart from "../zone/components/UsageChart";
import { AuthContext } from "../auth/session";
import { groupUsage, periodBounds, type Period } from "./usage";
import { useRows } from "./data";
import ZoneMap from "./ZoneMap";

export default function Analytics({
  title,
  map = false,
}: {
  title: string;
  map?: boolean;
}) {
  const user = useContext(AuthContext)!;
  const [period, setPeriod] = useState<Period>("Week"),
    [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const { start, end } = periodBounds(date, period);
  const query = new URLSearchParams({
    timestamp_gte: start.toISOString(),
    timestamp_lte: new Date(+end - 1).toISOString(),
  });
  if (user.area === "zone") query.set("zoneId", String(user.zoneId));
  if (user.area === "user") query.set("ownerId", String(user.id));
  const readings = useRows("/readings", query.toString());
  const points = groupUsage(
    readings.rows.map((r) => ({
      timestamp: r.timestamp,
      consumption: r.consumption,
    })),
    date,
    period,
  );
  return (
    <div className="md-stack">
      <h1>{title}</h1>
      <div className="md-actions">
        <label>
          Period{" "}
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as Period)}
          >
            {["Day", "Week", "Month", "Year"].map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <label>
          Date (UTC){" "}
          <input
            type="date"
            value={date}
            onChange={(e) => {
              if (e.target.value) setDate(e.target.value);
            }}
          />
        </label>
      </div>
      {readings.error && <p role="alert">{readings.error}</p>}
      <UsageChart
        title="Electricity consumption"
        usage={readings.rows.length ? points : []}
      />
      {map && <ZoneMap />}
      {user.area === "enterprise" && <UsersByYear />}
    </div>
  );
}
export function UsersByYear() {
  const [year, setYear] = useState(new Date().getFullYear());
  const users = useRows(
    "/users",
    "createdAt_lte=" + year + "-12-31T23:59:59.999Z",
  );
  const inactive = users.rows.filter(
    (u) =>
      u.deactivatedAt && String(u.deactivatedAt).slice(0, 4) <= String(year),
  ).length;
  const values = [
    { name: "Active", value: users.total - inactive, fill: "#19795b" },
    { name: "Deactivated", value: inactive, fill: "#aa4c41" },
  ];
  return (
    <section className="md-panel">
      <h2>User status at year end</h2>
      <label>
        Year{" "}
        <input
          type="number"
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
        />
      </label>
      <p>{values.map((v) => v.name + " " + v.value).join(" · ")}</p>
      <ResponsiveContainer width="100%" height={180}>
        <PieChart>
          <Pie
            data={values}
            dataKey="value"
            nameKey="name"
            innerRadius={40}
            outerRadius={72}
          />
          <Tooltip />
        </PieChart>
      </ResponsiveContainer>
    </section>
  );
}
