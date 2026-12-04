import { useContext, useState, type FormEvent } from "react";
import API from "../../services/http";
import { AuthContext, message, setUser } from "../auth/session";
import { label, useRows, type Row } from "./data";
export function Profile() {
  const user = useContext(AuthContext)!;
  const [busy, setBusy] = useState(false),
    [notice, setNotice] = useState("");
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      values = new FormData(form);
    if (values.get("password") !== values.get("confirmation")) {
      setNotice("The new passwords must match.");
      return;
    }
    setBusy(true);
    try {
      const { data } = await API.patch("/profile", {
        ...Object.fromEntries(values),
        emailNotifications: values.has("emailNotifications"),
        smsNotifications: values.has("smsNotifications"),
      });
      setUser(data);
      (form.elements.namedItem("password") as HTMLInputElement).value = "";
      (form.elements.namedItem("currentPassword") as HTMLInputElement).value =
        "";
      (form.elements.namedItem("confirmation") as HTMLInputElement).value = "";
      setNotice("Profile saved.");
    } catch (error) {
      setNotice(message(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="md-panel md-stack" onSubmit={save}>
      <h1>Profile</h1>
      <label>
        Name <input name="name" required defaultValue={user.name} />
      </label>
      <label>
        Email{" "}
        <input name="email" type="email" required defaultValue={user.email} />
      </label>
      <label>
        Phone <input name="phone" defaultValue={user.phone} />
      </label>
      <label>
        Current password{" "}
        <input
          type="password"
          name="currentPassword"
          autoComplete="current-password"
        />
      </label>
      <label>
        New password{" "}
        <input
          type="password"
          name="password"
          autoComplete="new-password"
          minLength={8}
        />
      </label>
      <label>
        Confirm new password{" "}
        <input
          type="password"
          name="confirmation"
          autoComplete="new-password"
        />
      </label>
      {(["emailNotifications", "smsNotifications"] as const).map((k) => (
        <label key={k}>
          <input type="checkbox" name={k} defaultChecked={user[k]} /> {label(k)}
        </label>
      ))}
      <button disabled={busy}>Save profile</button>
      <p role="status">{notice}</p>
    </form>
  );
}
export function Settings() {
  const user = useContext(AuthContext)!;
  const result = useRows(
    "/settings",
    user.area === "zone" ? "zoneId=" + user.zoneId : "id=1",
  );
  return result.rows[0] ? (
    <SettingsForm row={result.rows[0]} />
  ) : (
    <p>{result.error || "Loading settings…"}</p>
  );
}
function SettingsForm({ row }: { row: Row }) {
  const [busy, setBusy] = useState(false),
    [notice, setNotice] = useState("");
  const fields = Object.keys(row).filter((k) => !["id", "zoneId"].includes(k));
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const form = new FormData(e.currentTarget);
    const values = Object.fromEntries(
      fields.map((k) => [
        k,
        typeof row[k] === "boolean"
          ? form.has(k)
          : typeof row[k] === "number"
            ? Number(form.get(k))
            : form.get(k),
      ]),
    );
    if (
      row.zoneId &&
      Number(values.lowConsumption) > Number(values.highConsumption)
    ) {
      setNotice("Low threshold must be below the high threshold.");
      setBusy(false);
      return;
    }
    try {
      await API.patch("/settings/" + row.id, values);
      setNotice("Settings saved.");
    } catch (error) {
      setNotice(message(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="md-panel md-stack" onSubmit={save}>
      <h1>Settings</h1>
      {fields.map((k) => (
        <label key={k}>
          {label(k)}{" "}
          {typeof row[k] === "boolean" ? (
            <input type="checkbox" name={k} defaultChecked={Boolean(row[k])} />
          ) : (
            <input
              required
              name={k}
              defaultValue={String(row[k])}
              min={0}
              type={typeof row[k] === "number" ? "number" : "text"}
            />
          )}
        </label>
      ))}
      <button disabled={busy}>Save settings</button>
      <p role="status">{notice}</p>
    </form>
  );
}
export function Bell() {
  const user = useContext(AuthContext)!;
  const [version, refresh] = useState(0),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  const query = "userId=" + user.id;
  const latest = useRows(
    "/notifications",
    query + "&_sort=createdAt&_order=desc&_limit=5",
    version,
  );
  const unread = useRows("/notifications", query + "&isRead=false", version);
  async function read(items: Row[]) {
    setBusy(true);
    try {
      await API.post("/notifications/mark-read", {
        ids: items.map((item) => item.id),
      });
    } catch (error) {
      setNotice(message(error));
    } finally {
      refresh((v) => v + 1);
      setBusy(false);
    }
  }
  return (
    <details>
      <summary>Notifications ({unread.total})</summary>
      <div className="md-panel">
        <button
          disabled={busy || !unread.total}
          onClick={() => read(unread.rows)}
        >
          Mark all as read
        </button>
        {latest.rows.map((item) => (
          <p key={item.id}>
            {item.title}{" "}
            {!item.isRead && (
              <button disabled={busy} onClick={() => read([item])}>
                Mark read
              </button>
            )}
          </p>
        ))}
        {notice || latest.error || unread.error}
      </div>
    </details>
  );
}
