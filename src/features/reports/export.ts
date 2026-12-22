import { logExport } from "./actions";
import {
  displayCell,
  numericFields,
  fields,
  labels,
  totalLabel,
  type reportData,
} from "./report";

import { downloadExcel } from "./excel";
export async function exportReport(
  data: ReturnType<typeof reportData>,
  format: "Excel" | "PDF" | "Print",
) {
  const headers = fields.map((field) => labels[field]);
  if (format === "Excel") {
    await logExport(format, data.rows.length);
    return downloadExcel(
      "Laporan-aset",
      headers,
      data.rows.map((row) =>
        fields.map((field) =>
          numericFields.includes(field) && row[field] && row[field].length <= 15
            ? Number(row[field])
            : row[field],
        ),
      ),
    );
  }
  const win = format === "Print" ? window.open("", "_blank") : null;
  if (format === "Print" && !win) throw new Error("POPUP_BLOCKED");
  try {
    await logExport(format, data.rows.length);
    const summary =
      data.rows.length + " aset · Nilai perolehan " + totalLabel(data.totals);
    if (win) {
      const doc = win.document;
      doc.title = "Laporan aset";
      const style = doc.createElement("style");
      style.textContent =
        "@page{size:A3 landscape;margin:10mm}body{font:10pt sans-serif}table{width:100%;table-layout:fixed;border-collapse:collapse;font-size:8pt}th,td{overflow-wrap:anywhere;border:1px solid #bbb;padding:4px;text-align:left}tr{break-inside:avoid}";
      doc.head.append(style);
      const title = doc.createElement("h2");
      title.textContent = "GACA / Laporan aset";
      const table = doc.createElement("table");
      const head = table.createTHead().insertRow();
      for (const label of headers) {
        const cell = doc.createElement("th");
        cell.textContent = label;
        head.append(cell);
      }
      const body = table.createTBody();
      for (const row of data.rows) {
        const tr = body.insertRow();
        for (const field of fields)
          tr.insertCell().textContent = displayCell(row, field);
      }
      doc.body.append(title, summary, table);
      win.print();
      return;
    }
    const [{ default: pdfMake }, { default: fonts }] = await Promise.all([
      import("pdfmake/build/pdfmake"),
      import("pdfmake/build/vfs_fonts"),
    ]);
    const pdf = pdfMake.createPdf(
      {
        pageOrientation: "landscape",
        pageSize: "A3",
        pageMargins: 30,
        defaultStyle: { fontSize: 9 },
        content: [
          {
            text: "GACA  /  Laporan aset",
            fontSize: 17,
            bold: true,
            color: "#0F3D5E",
          },
          {
            text: summary,
            margin: [0, 6, 0, 14],
          },
          {
            table: {
              headerRows: 1,
              widths: fields.map(() => "*"),
              body: [
                headers.map((text) => ({
                  text,
                  bold: true,
                  fillColor: "#0F3D5E",
                  color: "white",
                })),
                ...data.rows.map((row) =>
                  fields.map((field) =>
                    displayCell(row, field).replace(
                      /(\S{7})(?=\S)/gu,
                      "$1\u200b",
                    ),
                  ),
                ),
              ],
            },
            layout: "lightHorizontalLines",
          },
        ],
      },
      undefined,
      undefined,
      fonts,
    );
    pdf.download("Laporan-aset.pdf");
  } catch (error) {
    win?.close();
    throw error;
  }
}
