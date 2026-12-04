import { useState, type FormEvent } from "react";
import API from "../../services/http";
import { message } from "../auth/session";
import { label, useRows, type Row } from "./data";
export default function RecordForm({
  collection,
  row,
  zoneId,
  done,
  cancel,
}: {
  collection: string;
  row?: Row;
  zoneId: number | null;
  done: () => void;
  cancel: () => void;
}) {
  const fields =
    collection === "users"
      ? ["name", "email", "phone"]
      : collection === "zones"
        ? [
            "name",
            "city",
            "latitude",
            "longitude",
            ...(row ? [] : ["adminName", "adminEmail"]),
          ]
        : [
            "meterNumber",
            "ownerId",
            "address",
            "installationDate",
            "tariffCategory",
          ];
  const owners = useRows(
    collection === "meters" ? "/users" : "",
    collection === "meters"
      ? "role=Customer&zoneId=" + (row?.zoneId ?? zoneId)
      : "id=0",
  );
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      if (row) await API.patch("/" + collection + "/" + row.id, values);
      else await API.post("/" + collection, values);
      done();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="md-panel md-stack" onSubmit={save}>
      <h2>
        {row ? "Edit" : "Add"}{" "}
        {collection === "users"
          ? "user"
          : collection === "meters"
            ? "meter"
            : "zone"}
      </h2>
      {fields.map((key) => (
        <label key={key}>
          {label(key)}{" "}
          {key === "ownerId" ? (
            <select
              required
              name={key}
              defaultValue={String(row?.ownerId ?? "")}
            >
              <option value="">Choose owner</option>
              {owners.rows.map((owner) => (
                <option value={owner.id} key={owner.id}>
                  {owner.name}
                </option>
              ))}
            </select>
          ) : (
            <input
              required={key !== "phone"}
              name={key}
              type={
                key.toLowerCase().includes("email")
                  ? "email"
                  : key === "installationDate"
                    ? "date"
                    : "text"
              }
              defaultValue={String(row?.[key] ?? "").slice(
                0,
                key === "installationDate" ? 10 : undefined,
              )}
            />
          )}
        </label>
      ))}
      {error && <p role="alert">{error}</p>}
      <div>
        <button disabled={busy}>Save</button>{" "}
        <button type="button" onClick={cancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
