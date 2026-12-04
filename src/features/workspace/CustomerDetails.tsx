import { useContext } from "react";
import { Link, useParams } from "react-router-dom";
import { AuthContext } from "../auth/session";
import { useRows } from "./data";
export default function CustomerDetails() {
  const { id } = useParams(),
    user = useContext(AuthContext)!;
  const customer = useRows(
    "/users",
    "role=Customer&id=" + id + "&zoneId=" + user.zoneId,
  );
  const meters = useRows("/meters", "ownerId=" + id + "&zoneId=" + user.zoneId);
  const row = customer.rows[0];
  if (!row)
    return (
      <p>
        {customer.error ||
          (customer.key ? "Customer not found." : "Loading customer…")}
      </p>
    );
  return (
    <section className="md-panel">
      <h1>{row.name}</h1>
      <p>
        {row.email} · {row.phone} · {row.status}
      </p>
      <h2>Assigned meters</h2>
      <ul>
        {meters.rows.map((meter) => (
          <li key={meter.id}>
            <Link to={"/zone/meters/" + meter.id}>{meter.meterNumber}</Link>
          </li>
        ))}
      </ul>
      <Link to="/zone/users">Back to customers</Link>
    </section>
  );
}
