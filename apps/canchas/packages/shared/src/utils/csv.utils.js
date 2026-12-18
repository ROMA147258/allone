/**
 * UTILIDADES DE CSV CON BLINDAJE DE FORMULAS
 */

const { sanitizeCsvFormula } = require("../validators/input.validator");

function escapeCsvField(value) {
  if (value === null || value === undefined) return "";
  let s = String(value);
  s = sanitizeCsvFormula(s);
  if (/[",\n\r;]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function generarCsvString(headers, rows) {
  const headerLine = headers.map(escapeCsvField).join(",");
  const dataLines = rows.map((row) =>
    headers.map((key) => escapeCsvField(row[key])).join(",")
  );
  return "\uFEFF" + [headerLine, ...dataLines].join("\r\n"); // UTF-8 BOM para soporte Excel
}

module.exports = {
  escapeCsvField,
  generarCsvString
};

