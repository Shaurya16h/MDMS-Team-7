import { useState } from "react";

import API from "../../services/http";
import { message } from "../auth/session";

type Entry = {
  meterNumber: string;
  ownerId: string;
  address: string;
  issue: string;
};
export default function ImportMeters({ done }: { done: () => void }) {
  const [entries, setEntries] = useState<Entry[]>([]),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function preview(file: File) {
    setBusy(true);
    setError("");
    setEntries([]);
    try {
      const Papa = await import("papaparse");
      const result = Papa.default.parse<Entry>(await file.text(), {
        header: true,
        skipEmptyLines: "greedy",
      });
      if (result.errors.length)
        throw new Error(
          result.errors
            .map((e) => "Row " + ((e.row ?? 0) + 2) + ": " + e.message)
            .join("; "),
        );
      const { data } = await API.post<Entry[]>("/meters/import", {
        entries: result.data,
      });
      setEntries(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : message(e));
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    setBusy(true);
    setError("");
    try {
      const { data } = await API.post<Entry[]>("/meters/import", {
        entries,
        confirm: true,
      });
      if (data.some((row) => row.issue)) {
        setEntries(data);
        setError("Review the updated row validation.");
        return;
      }
      done();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="md-panel">
      <h2>Import meters</h2>
      <label>
        CSV columns: meterNumber, ownerId, address{" "}
        <input
          disabled={busy}
          type="file"
          accept=".csv"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void preview(file);
          }}
        />
      </label>
      {entries.length > 0 && (
        <>
          <table>
            <thead>
              <tr>
                {["Row", "Meter number", "Owner", "Address", "Validation"].map(
                  (h) => (
                    <th key={h}>{h}</th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {entries.map((r, i) => (
                <tr key={i}>
                  <td>{i + 2}</td>
                  <td>{r.meterNumber}</td>
                  <td>{r.ownerId}</td>
                  <td>{r.address}</td>
                  <td>{r.issue || "Ready"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <button
            disabled={busy || entries.some((r) => r.issue)}
            onClick={save}
          >
            Confirm import
          </button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
