import { useContext } from "react";
import { Link } from "react-router-dom";
import { AuthContext } from "../../auth/session";
import { StatCard } from "../../../shared/components/DataViews";
import { useRows } from "../../workspace/data";
import Analytics from "../../workspace/Analytics";

export default function Overview() {
  const user = useContext(AuthContext)!;
  const today = new Date().toISOString().slice(0, 10);
  const scope = "ownerId=" + user.id;
  const meters = useRows("/meters", scope),
    zone = useRows("/zones", "id=" + user.zoneId);
  const bills = useRows("/bills", scope + "&_sort=billDate&_order=desc");
  const readings = useRows("/readings", scope + "&timestamp_gte=" + today);
  const monthly = bills.rows.find((b) =>
    String(b.billDate).startsWith(today.slice(0, 7)),
  );
  const paid = bills.rows.find((b) => b.paymentStatus === "Paid");
  const balance = bills.rows
    .filter((b) => b.paymentStatus !== "Paid")
    .reduce((sum, b) => sum + Number(b.amount), 0);
  const total = readings.rows.reduce(
    (sum, r) => sum + Number(r.consumption),
    0,
  );
  const money = (v: unknown) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(Number(v));
  return (
    <div className="md-stack">
      <h1>Welcome, {user.name}</h1>
      <p>
        {today} · {zone.rows[0]?.name} ·{" "}
        {meters.rows.map((m) => m.meterNumber).join(", ")}
      </p>
      <div className="md-stats">
        <StatCard
          label="Today's consumption"
          value={total.toFixed(2) + " kWh"}
        />
        <StatCard
          label="This month's bill"
          value={monthly ? money(monthly.amount) : "No bill issued"}
          hint={monthly ? "Due " + monthly.dueDate : ""}
        />
        <StatCard label="Outstanding balance" value={money(balance)} />
        <StatCard
          label="Latest paid bill"
          value={paid ? money(paid.amount) : "No paid bills"}
        />
      </div>
      <div className="md-actions">
        <Link to="/user/bills">View bill history</Link>
        <Link to="/user/meter-data">View detailed usage</Link>
        <Link to="/user/profile">Manage notifications</Link>
      </div>
      <Analytics title="My consumption" />
    </div>
  );
}
