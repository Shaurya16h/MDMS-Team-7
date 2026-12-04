// Expand the original fixture without changing the IDs of existing bills or readings.
export function addBillHistory(db) {
  const today = new Date();
  const months = new Set(
    db.bills.map((b) => b.ownerId + "/" + b.billDate.slice(0, 7)),
  );
  let nextId = Math.max(0, ...db.bills.map((b) => b.id)) + 1;
  const owners = new Map(db.meters.map((m) => [m.ownerId, m]));
  for (const [ownerId, meter] of owners) {
    for (let ago = 0; ago < 12; ago++) {
      const date = new Date(
        Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - ago, 1),
      );
      const month = date.toISOString().slice(0, 7);
      if (months.has(ownerId + "/" + month)) continue;
      const units = 85 + ((ownerId + ago * 7) % 120);
      db.bills.push({
        id: nextId,
        billNumber: "MD-" + month + "-" + nextId,
        meterId: meter.id,
        zoneId: meter.zoneId,
        ownerId,
        billDate: month + "-01",
        dueDate: month + "-21",
        paymentStatus:
          ago === 0
            ? "Pending"
            : ago === 1 && ownerId % 3 === 0
              ? "Overdue"
              : "Paid",
        unitsConsumed: units,
        ratePerUnit: 6,
        amount: units * 6,
      });
      nextId++;
    }
  }
}
