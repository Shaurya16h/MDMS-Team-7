import { addBillHistory } from "./bill-history.mjs";
import { hashPassword } from "./passwords.mjs";

export function addPhaseTwo(db) {
  if (!db.users.some((user) => user.role === "Enterprise")) {
    db.users.push({
      id: Math.max(...db.users.map((user) => user.id)) + 1,
      name: "Enterprise Admin",
      email: "enterprise@example.test",
      role: "Enterprise",
      status: "Active",
      zoneId: null,
      createdAt: new Date().toISOString(),
    });
  }
  for (const user of db.users) {
    user.email = user.email.trim().toLowerCase();
    user.passwordHash ??= hashPassword("Training2026");
    user.deactivatedAt ??= user.status === "Inactive" ? user.createdAt : null;
    user.emailNotifications ??= true;
    user.smsNotifications ??= false;
  }
  const places = [
    ["Mangalore", 12.914, 74.856],
    ["Udupi", 13.341, 74.742],
    ["Surathkal", 12.991, 74.804],
    ["Mulki", 13.091, 74.791],
    ["Karkala", 13.215, 74.992],
    ["Kundapura", 13.631, 74.691],
    ["Bantwal", 12.891, 75.034],
    ["Puttur", 12.759, 75.201],
    ["Kapu", 13.224, 74.743],
    ["Moodbidri", 13.066, 74.996],
  ];
  db.zones.forEach((zone, index) => {
    if (zone.latitude != null) return;
    const [city, latitude, longitude] = places[index % places.length];
    Object.assign(zone, {
      city,
      latitude,
      longitude,
      state: "Karnataka",
      country: "India",
    });
  });
  const meters = new Map(db.meters.map((meter) => [meter.id, meter]));
  for (const row of [...db.alerts, ...db.bills, ...db.billDays]) {
    const meter = meters.get(row.meterId);
    if (meter)
      Object.assign(row, { zoneId: meter.zoneId, ownerId: meter.ownerId });
  }
  for (const alert of db.alerts) alert.isRead ??= false;
  db.readings ??= [];
  if (!db.readings.length) {
    // Keep hourly samples for one meter per zone to keep the fixture manageable.
    const end = new Date();
    end.setUTCMinutes(0, 0, 0);
    for (const zone of db.zones) {
      const meter = db.meters.find((item) => item.zoneId === zone.id);
      if (!meter) continue;
      for (let hour = 0; hour < 24 * 93; hour++) {
        const timestamp = new Date(
          end.getTime() - hour * 3600000,
        ).toISOString();
        db.readings.push({
          id: db.readings.length + 1,
          meterId: meter.id,
          zoneId: zone.id,
          ownerId: meter.ownerId,
          timestamp,
          consumption: Number(
            (0.2 + ((hour * 7 + meter.id) % 31) / 10).toFixed(2),
          ),
        });
      }
    }
  }
  for (const user of db.users) {
    if (db.notifications.some((note) => note.userId === user.id)) continue;
    db.notifications.push({
      id: Math.max(0, ...db.notifications.map((note) => note.id)) + 1,
      userId: user.id,
      title: "Welcome to MDMS",
      message: "Your account is ready.",
      isRead: false,
      createdAt: user.createdAt,
    });
  }
  addBillHistory(db);
  const policy = db.settings.find((item) => !item.zoneId);
  policy.dataRetentionDays ??= 365;
  policy.auditRetentionDays ??= 180;
  policy.sessionMinutes ??= 30;
  db.passwordResetTokens ??= [];
  db.mails ??= [];
}
