import { useContext } from "react";
import { useParams } from "react-router-dom";
import { AuthContext } from "../auth/session";
import { label, useRows, downloadPdf } from "./data";
export default function Bill() {
  const { id } = useParams(),
    user = useContext(AuthContext)!;
  const result = useRows("/bills", "id=" + id + "&ownerId=" + user.id);
  const bill = result.rows[0];
  const month = String(bill?.billDate ?? "").slice(0, 7);
  const days = useRows(
    bill ? "/billDays" : "",
    bill
      ? "ownerId=" +
          user.id +
          "&meterId=" +
          bill.meterId +
          "&date_gte=" +
          month +
          "-01&date_lte=" +
          month +
          "-31&_sort=date"
      : "id=0",
  );
  if (!bill)
    return (
      <p>
        {result.error || (result.key ? "Bill not found." : "Loading bill…")}
      </p>
    );
  const fields = [
    "billNumber",
    "meterId",
    "billDate",
    "dueDate",
    "unitsConsumed",
    "ratePerUnit",
    "amount",
    "paymentStatus",
  ];
  return (
    <article className="md-panel">
      <h1>Electricity bill {bill.billNumber}</h1>
      {fields.map((k) => (
        <p key={k}>
          {label(k)}: {bill[k]}
        </p>
      ))}
      <h2>Daily readings for {month}</h2>
      {days.rows.length ? (
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Reading (kWh)</th>
              <th>Usage (kWh)</th>
            </tr>
          </thead>
          <tbody>
            {days.rows.map((d) => (
              <tr key={d.id}>
                <td>{d.date}</td>
                <td>{d.reading}</td>
                <td>{d.consumption}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>No daily meter readings are available for this billing month.</p>
      )}
      <div className="md-actions">
        <button
          onClick={() =>
            downloadPdf("Bill " + bill.billNumber, [
              ...fields.map((k) => label(k) + ": " + bill[k]),
              ...days.rows.map(
                (d) =>
                  d.date +
                  " | Reading " +
                  d.reading +
                  " kWh | Usage " +
                  d.consumption +
                  " kWh",
              ),
            ])
          }
        >
          Download PDF
        </button>
        <button onClick={() => window.print()}>Print</button>
      </div>
    </article>
  );
}
