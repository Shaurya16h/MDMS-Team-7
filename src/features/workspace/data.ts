import { useEffect, useState } from "react";
import API from "../../services/http";
import { message } from "../auth/session";
export type Row = { id: number } & Record<
  string,
  string | number | boolean | null
>;
export function useRows(path: string, query = "", version = 0) {
  const [result, setResult] = useState({
    rows: [] as Row[],
    total: 0,
    error: "",
    key: "",
  });
  const key = path + "?" + query + "#" + version;
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    API.get<Row[]>(path + "?" + query, { signal: controller.signal })
      .then(({ data, headers }) => {
        setResult({
          rows: data,
          total: Number(headers["x-total-count"] ?? data.length),
          error: "",
          key,
        });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setResult({ rows: [], total: 0, error: message(error), key });
      });
    return () => controller.abort();
  }, [path, query, key]);
  return result.key === key
    ? result
    : { rows: [] as Row[], total: 0, error: "", key: "" };
}
export function label(key: string) {
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (letter) => letter.toUpperCase());
}
export async function downloadCsv(name: string, rows: object[]) {
  const { default: Papa } = await import("papaparse");
  const url = URL.createObjectURL(
    new Blob([Papa.unparse(rows, { escapeFormulae: true })], {
      type: "text/csv;charset=utf-8",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = name + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export async function downloadPdf(title: string, lines: string[]) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF();
  let y = 18;
  for (const line of [title, "", ...lines]) {
    for (const part of pdf.splitTextToSize(line, 175)) {
      if (y > 275) {
        pdf.addPage();
        y = 18;
      }
      pdf.text(part, 15, y);
      y += 7;
    }
  }
  pdf.save(title + ".pdf");
}
