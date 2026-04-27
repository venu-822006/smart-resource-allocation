const PDFDocument = require('pdfkit');
const xlsx = require('xlsx');
const { PassThrough } = require('stream');

exports.generatePDF = (title, data, columns) => {
  const doc = new PDFDocument({ margin: 50, size: 'A4' });
  const stream = new PassThrough();
  doc.pipe(stream);

  // Header
  doc.fontSize(18).fillColor('#0f172a').text(title, 50, 40);
  doc.fontSize(10).fillColor('#64748b').text(`Generated: ${new Date().toLocaleString()}`, 50, 65);
  doc.moveTo(50, 80).lineTo(545, 80).stroke('#e2e8f0');

  // Table setup
  const startX = 50;
  const colWidth = 495 / columns.length;
  let y = 100;

  // Table headers
  doc.fontSize(10).font('Helvetica-Bold').fillColor('#0f172a');
  columns.forEach((col, i) => {
    doc.text(col.header, startX + i * colWidth, y, { width: colWidth - 10 });
  });
  y += 20;
  doc.moveTo(50, y - 5).lineTo(545, y - 5).stroke('#cbd5e1');

  // Rows
  doc.font('Helvetica').fillColor('#334155');
  data.forEach((row) => {
    if (y > 750) { doc.addPage(); y = 50; }
    columns.forEach((col, i) => {
      const val = String(row[col.key] ?? '-').substring(0, 40);
      doc.text(val, startX + i * colWidth, y, { width: colWidth - 10 });
    });
    y += 16;
  });

  doc.end();
  return stream;
};

exports.generateExcel = (sheetName, data, columns) => {
  const rows = data.map(row => {
    const obj = {};
    columns.forEach(col => obj[col.header] = row[col.key] ?? '-');
    return obj;
  });

  const ws = xlsx.utils.json_to_sheet(rows);
  const wb = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(wb, ws, sheetName);
  return xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' });
};