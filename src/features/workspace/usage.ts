export type Period = "Day" | "Week" | "Month" | "Year";
const day = 86400000;
export function periodBounds(date: string, period: Period) {
  const start = new Date(date + "T00:00:00Z");
  if (period === "Week")
    start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
  if (period === "Month") start.setUTCDate(1);
  if (period === "Year") start.setUTCMonth(0, 1);
  const end = new Date(start);
  if (period === "Year") end.setUTCFullYear(end.getUTCFullYear() + 1);
  else if (period === "Month") end.setUTCMonth(end.getUTCMonth() + 1);
  else end.setUTCDate(end.getUTCDate() + (period === "Week" ? 7 : 1));
  return { start, end };
}
export function groupUsage(
  rows: { timestamp: unknown; consumption: unknown }[],
  date: string,
  period: Period,
) {
  const { start, end } = periodBounds(date, period);
  const length = { Day: 24, Week: 7, Month: 5, Year: 12 }[period];
  const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  function bucketLabel(index: number) {
    switch (period) {
      case "Day":
        return String(index).padStart(2, "0") + ":00";
      case "Week":
        return weekdays[index];
      case "Month":
        return "Week " + (index + 1);
      case "Year":
        return months[index];
    }
  }
  const points = Array.from({ length }, (_, index) => ({
    date: bucketLabel(index),
    consumption: 0,
  }));
  for (const row of rows) {
    const time = new Date(String(row.timestamp));
    if (time < start || time >= end) continue;
    let index: number;
    switch (period) {
      case "Day":
        index = time.getUTCHours();
        break;
      case "Week":
        index = Math.floor((+time - +start) / day);
        break;
      case "Month":
        index = Math.floor((time.getUTCDate() - 1) / 7);
        break;
      case "Year":
        index = time.getUTCMonth();
        break;
    }
    points[index].consumption += Number(row.consumption);
  }
  return points.map((point) => ({
    ...point,
    consumption: Number(point.consumption.toFixed(2)),
  }));
}
