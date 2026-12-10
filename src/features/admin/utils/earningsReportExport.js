import logoUrl from '../../../assets/bytesaver-wordmark-primary.png';

const encoder = new TextEncoder();
const peso = new Intl.NumberFormat('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const whole = new Intl.NumberFormat('en-PH');
const dayFormat = new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium' });
const monthFormat = new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', month: 'short', year: 'numeric' });

const dateFromKey = (key) => new Date(`${key}T12:00:00+08:00`);
const amountLabel = (value) => `PHP ${peso.format(Number(value) || 0)}`;
const dayLabel = (key) => dayFormat.format(dateFromKey(key));
const monthKey = (key) => key.slice(0, 7);
const monthLabel = (key) => monthFormat.format(dateFromKey(`${key}-01`));

function periodLabel(days) {
  if (days === 365) return 'Last 12 months';
  return `Last ${days} days`;
}

function reportDate() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date());
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function filenameFor(days, ext) {
  return `bytesaver-earnings-${days}-days-${reportDate()}.${ext}`;
}

async function loadLogoPng() {
  const response = await fetch(logoUrl);
  if (!response.ok) throw new Error('Unable to load the ByteSaver logo for export.');
  return new Uint8Array(await response.arrayBuffer());
}

async function loadLogoJpeg() {
  const image = new Image();
  image.src = logoUrl;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Unable to prepare the ByteSaver logo for PDF export.');
  context.fillStyle = '#173B26';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0);
  const encoded = canvas.toDataURL('image/jpeg', 0.94).split(',')[1];
  const binary = atob(encoded);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function xml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char]);
}

function colName(number) {
  let name = '';
  for (let value = number; value > 0; value = Math.floor((value - 1) / 26)) {
    name = String.fromCharCode(65 + ((value - 1) % 26)) + name;
  }
  return name;
}

function xlsxCell(ref, value, style = 0, type = 'string') {
  const styleAttr = style ? ` s="${style}"` : '';
  if (type === 'number') return `<c r="${ref}"${styleAttr}><v>${Number(value) || 0}</v></c>`;
  return `<c r="${ref}" t="inlineStr"${styleAttr}><is><t xml:space="preserve">${xml(value)}</t></is></c>`;
}

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function littleEndian(size, values) {
  const bytes = new Uint8Array(size);
  const view = new DataView(bytes.buffer);
  values.forEach(([offset, value, width]) => {
    if (width === 2) view.setUint16(offset, value, true);
    else view.setUint32(offset, value, true);
  });
  return bytes;
}

function joinBytes(parts) {
  const output = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  parts.forEach((part) => { output.set(part, offset); offset += part.length; });
  return output;
}

function makeZip(files) {
  const localParts = [];
  const directoryParts = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const nameBytes = encoder.encode(name);
    const data = typeof text === 'string' ? encoder.encode(text) : text;
    const crc = crc32(data);
    const localHeader = littleEndian(30, [[0, 0x04034b50, 4], [4, 20, 2], [6, 0, 2], [8, 0, 2], [10, 0, 2], [12, 0x21, 2], [14, crc, 4], [18, data.length, 4], [22, data.length, 4], [26, nameBytes.length, 2], [28, 0, 2]]);
    localParts.push(localHeader, nameBytes, data);
    const directoryHeader = littleEndian(46, [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0, 2], [10, 0, 2], [12, 0, 2], [14, 0x21, 2], [16, crc, 4], [20, data.length, 4], [24, data.length, 4], [28, nameBytes.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2], [36, 0, 2], [38, 0, 4], [42, offset, 4]]);
    directoryParts.push(directoryHeader, nameBytes);
    offset += localHeader.length + nameBytes.length + data.length;
  }
  const directory = joinBytes(directoryParts);
  const end = littleEndian(22, [[0, 0x06054b50, 4], [4, 0, 2], [6, 0, 2], [8, Object.keys(files).length, 2], [10, Object.keys(files).length, 2], [12, directory.length, 4], [16, offset, 4], [20, 0, 2]]);
  return joinBytes([...localParts, directory, end]);
}

function xlsxStyles() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="3"><numFmt numFmtId="164" formatCode="&quot;PHP &quot;#,##0.00"/><numFmt numFmtId="165" formatCode="#,##0"/><numFmt numFmtId="166" formatCode="mmm d, yyyy"/></numFmts>
  <fonts count="4"><font><sz val="10"/><name val="Helvetica Neue"/></font><font><b/><sz val="14"/><color rgb="FFFFFFFF"/><name val="Helvetica Neue"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Helvetica Neue"/></font><font><b/><sz val="10"/><color rgb="FF173B26"/><name val="Helvetica Neue"/></font></fonts>
  <fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF173B26"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE5F3E9"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF1F6F2"/><bgColor indexed="64"/></patternFill></fill></fills>
  <borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFD9E5DC"/></left><right style="thin"><color rgb="FFD9E5DC"/></right><top style="thin"><color rgb="FFD9E5DC"/></top><bottom style="thin"><color rgb="FFD9E5DC"/></bottom><diagonal/></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="13"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center"/></xf><xf numFmtId="0" fontId="3" fillId="3" borderId="0" xfId="0"/><xf numFmtId="0" fontId="2" fillId="2" borderId="0" xfId="0"/><xf numFmtId="0" fontId="2" fillId="2" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="0" fontId="3" fillId="3" borderId="1" xfId="0"/><xf numFmtId="164" fontId="3" fillId="3" borderId="1" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="3" fillId="3" borderId="1" xfId="0" applyNumberFormat="1"/><xf numFmtId="166" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="2" fillId="4" borderId="1" xfId="0"/><xf numFmtId="164" fontId="2" fillId="4" borderId="1" xfId="0" applyNumberFormat="1"/></cellXfs>
  <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;
}

export async function exportEarningsXlsx({ report, days }) {
  const rows = report?.daily || [];
  const total = Number(report?.total) || 0;
  const paidCount = Number(report?.paid_reservations) || 0;
  const completedCount = Number(report?.completed_transactions) || 0;
  const completedValue = Number(report?.completed_item_value) || 0;
  const generated = new Date().toLocaleString('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short' });
  const excelDay = (key) => Math.floor((dateFromKey(key) - new Date(Date.UTC(1899, 11, 30))) / 86400000);
  const sheetRows = [];
  sheetRows.push(`<row r="1" ht="38" customHeight="1"><c r="A1" s="1"/>${xlsxCell('B1', 'Reservation and transaction analytics', 1)}</row>`);
  sheetRows.push(`<row r="2" ht="21" customHeight="1">${xlsxCell('A2', `${periodLabel(days)}. Generated ${generated}`, 2)}</row>`);
  sheetRows.push(`<row r="4" ht="20">${xlsxCell('A4', 'TOTAL FEES RECEIVED', 3)}${xlsxCell('C4', 'PAID RESERVATIONS', 3)}${xlsxCell('E4', 'COMPLETED TRANSACTIONS', 3)}${xlsxCell('G4', 'COMPLETED ITEM VALUE (PHP)', 3)}</row>`);
  sheetRows.push(`<row r="5" ht="26">${xlsxCell('A5', total, 6, 'number')}${xlsxCell('C5', paidCount, 7, 'number')}${xlsxCell('E5', completedCount, 7, 'number')}${xlsxCell('G5', completedValue, 6, 'number')}</row>`);
  sheetRows.push(`<row r="6" ht="10"/>`);
  sheetRows.push(`<row r="7" ht="22">${xlsxCell('A7', 'Date', 4)}${xlsxCell('B7', 'Fees received (PHP)', 4)}${xlsxCell('C7', 'Paid reservations', 4)}${xlsxCell('D7', 'Completed transactions', 4)}${xlsxCell('E7', 'Completed item value (PHP)', 4)}</row>`);
  rows.forEach((item, index) => {
    const row = index + 8;
    sheetRows.push(`<row r="${row}" ht="20">${xlsxCell(`A${row}`, excelDay(item.date), 8, 'number')}${xlsxCell(`B${row}`, item.amount, 9, 'number')}${xlsxCell(`C${row}`, item.paid_reservations, 10, 'number')}${xlsxCell(`D${row}`, item.completed_transactions, 10, 'number')}${xlsxCell(`E${row}`, item.completed_item_value, 9, 'number')}</row>`);
  });
  const totalRow = rows.length + 8;
  sheetRows.push(`<row r="${totalRow}" ht="22">${xlsxCell(`A${totalRow}`, 'Period total', 11)}${xlsxCell(`B${totalRow}`, total, 12, 'number')}${xlsxCell(`C${totalRow}`, paidCount, 10, 'number')}${xlsxCell(`D${totalRow}`, completedCount, 10, 'number')}${xlsxCell(`E${totalRow}`, completedValue, 12, 'number')}</row>`);
  const endRow = totalRow;
  const worksheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <dimension ref="A1:H${endRow}"/><sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane ySplit="7" topLeftCell="A8" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
  <sheetFormatPr defaultRowHeight="20"/><cols><col min="1" max="1" width="20" customWidth="1"/><col min="2" max="5" width="25" customWidth="1"/><col min="6" max="8" width="12" customWidth="1"/></cols>
  <sheetData>${sheetRows.join('')}</sheetData>
  <autoFilter ref="A7:E${totalRow - 1}"/>
  <mergeCells count="10"><mergeCell ref="B1:H1"/><mergeCell ref="A2:H2"/><mergeCell ref="A4:B4"/><mergeCell ref="C4:D4"/><mergeCell ref="E4:F4"/><mergeCell ref="G4:H4"/><mergeCell ref="A5:B5"/><mergeCell ref="C5:D5"/><mergeCell ref="E5:F5"/><mergeCell ref="G5:H5"/></mergeCells>
  <pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0" paperSize="9"/><drawing r:id="rId1"/></worksheet>`;
  const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Earnings Report" sheetId="1" r:id="rId1"/></sheets></workbook>`;
  const logo = await loadLogoPng();
  const drawing = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>45720</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>34290</xdr:rowOff></xdr:from><xdr:ext cx="1188720" cy="312420"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="2" name="ByteSaver wordmark"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="1188720" cy="312420"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor></xdr:wsDr>`;
  const files = {
    '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/></Types>`,
    '_rels/.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': workbook,
    'xl/_rels/workbook.xml.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    'xl/worksheets/sheet1.xml': worksheet,
    'xl/worksheets/_rels/sheet1.xml.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/></Relationships>`,
    'xl/drawings/drawing1.xml': drawing,
    'xl/drawings/_rels/drawing1.xml.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/bytesaver-wordmark.png"/></Relationships>`,
    'xl/media/bytesaver-wordmark.png': logo,
    'xl/styles.xml': xlsxStyles(),
  };
  downloadBlob(new Blob([makeZip(files)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), filenameFor(days, 'xlsx'));
}

function pdfSafe(value) {
  return String(value ?? '').normalize('NFKD').replace(/[^\x20-\x7E]/g, '').replace(/([\\()])/g, '\\$1');
}

function pdfText(x, y, value, size, font = 'F1', color = '24372C') {
  return `BT /${font} ${size} Tf ${color.match(/../g).map((hex) => parseInt(hex, 16) / 255).join(' ')} rg 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${pdfSafe(value)}) Tj ET\n`;
}

function pdfRect(x, y, width, height, color, stroke = null) {
  const rgb = color.match(/../g).map((hex) => parseInt(hex, 16) / 255).join(' ');
  const strokeColor = stroke ? stroke.match(/../g).map((hex) => parseInt(hex, 16) / 255).join(' ') : '';
  return `${stroke ? `${strokeColor} RG 0.6 w ` : ''}${rgb} rg ${x} ${y} ${width} ${height} re ${stroke ? 'B' : 'f'}\n`;
}

function pdfLine(x1, y1, x2, y2, color = 'DEE7E0', width = 0.6) {
  const rgb = color.match(/../g).map((hex) => parseInt(hex, 16) / 255).join(' ');
  return `${rgb} RG ${width} w ${x1} ${y1} m ${x2} ${y2} l S\n`;
}

function pdfChart(daily, x, y, width, height) {
  let content = pdfRect(x, y, width, height, 'F7FAF8');
  content += pdfText(x + 12, y + height - 19, 'DAILY FEES RECEIVED', 8, 'F2', '496251');
  const plotX = x + 18;
  const plotY = y + 22;
  const plotWidth = width - 36;
  const plotHeight = height - 52;
  const max = Math.max(1, ...daily.map((item) => Number(item.amount) || 0));
  [0, 0.5, 1].forEach((fraction) => {
    const gridY = plotY + plotHeight * fraction;
    content += pdfLine(plotX, gridY, plotX + plotWidth, gridY, 'E0E9E2', 0.45);
  });
  const step = plotWidth / Math.max(1, daily.length);
  const barWidth = Math.max(1, Math.min(10, step * 0.56));
  daily.forEach((item, index) => {
    const value = (Number(item.amount) || 0) / max;
    const barHeight = Math.max(1, value * (plotHeight - 3));
    content += pdfRect(plotX + (index * step) + ((step - barWidth) / 2), plotY, barWidth, barHeight, '42A965');
  });
  content += pdfText(plotX, y + 8, daily.length ? dayLabel(daily[0].date) : '', 7, 'F1', '6A7D70');
  if (daily.length > 1) {
    const lastLabel = dayLabel(daily[daily.length - 1].date);
    content += pdfText(plotX + plotWidth - (lastLabel.length * 4), y + 8, lastLabel, 7, 'F1', '6A7D70');
  }
  return content;
}

function reportRowsForPdf(daily, days) {
  if (days !== 365) return daily.map((item) => ({ date: dayLabel(item.date), ...item }));
  const months = new Map();
  daily.forEach((item) => {
    const key = monthKey(item.date);
    const current = months.get(key) || { date: key, amount: 0, paid_reservations: 0, completed_transactions: 0, completed_item_value: 0 };
    current.amount += Number(item.amount) || 0;
    current.paid_reservations += Number(item.paid_reservations) || 0;
    current.completed_transactions += Number(item.completed_transactions) || 0;
    current.completed_item_value += Number(item.completed_item_value) || 0;
    months.set(key, current);
  });
  return [...months.values()].map((item) => ({ ...item, date: monthLabel(item.date) }));
}

function makePdfPage({ page, pageCount, rows, start, end, report, days, generated }) {
  let content = '';
  content += pdfRect(0, 754, 612, 38, '173B26');
  content += pdfRect(0, 754, 8, 38, '51C477');
  content += 'q 132 0 0 34.68 38 755.66 cm /Logo Do Q\n';
  content += pdfText(38, 724, 'Reservation and transaction analytics', 20, 'F2', '173B26');
  content += pdfText(38, 706, `${periodLabel(days)}   Generated ${generated}`, 9, 'F1', '63766A');

  const total = Number(report?.total) || 0;
  const count = Number(report?.paid_reservations) || 0;
  const completedCount = Number(report?.completed_transactions) || 0;
  const completedValue = Number(report?.completed_item_value) || 0;
  const cards = [
    ['TOTAL FEES RECEIVED', amountLabel(total)],
    ['PAID RESERVATIONS', whole.format(count)],
    ['COMPLETED TRANSACTIONS', whole.format(completedCount)],
    ['COMPLETED ITEM VALUE', amountLabel(completedValue)],
  ];
  const cardWidth = 260;
  cards.forEach(([label, value], index) => {
    const x = 38 + (index % 2) * 276;
    const y = 646 - Math.floor(index / 2) * 55;
    content += pdfRect(x, y, cardWidth, 45, 'EAF4ED', 'D7E6DB');
    content += pdfText(x + 11, y + 29, label, 7, 'F2', '4E6756');
    content += pdfText(x + 11, y + 11, value, 12, 'F2', '173B26');
  });

  let tableTop;
  if (page === 0) {
    content += pdfText(38, 568, 'Daily fees received', 9, 'F2', '24372C');
    content += pdfChart(rows.chart, 38, 428, 536, 128);
    tableTop = 404;
  } else {
    content += pdfText(38, 568, 'Daily and monthly details', 10, 'F2', '24372C');
    tableTop = 544;
  }
  content += pdfRect(38, tableTop - 6, 536, 20, '173B26');
  content += pdfText(48, tableTop, days === 365 ? 'Month' : 'Date', 8, 'F2', 'FFFFFF');
  content += pdfText(150, tableTop, 'Fees (PHP)', 8, 'F2', 'FFFFFF');
  content += pdfText(270, tableTop, 'Paid', 8, 'F2', 'FFFFFF');
  content += pdfText(340, tableTop, 'Completed', 8, 'F2', 'FFFFFF');
  content += pdfText(455, tableTop, 'Item value (PHP)', 8, 'F2', 'FFFFFF');
  const rowHeight = 17;
  rows.items.slice(start, end).forEach((item, index) => {
    const y = tableTop - 20 - index * rowHeight;
    if (index % 2 === 1) content += pdfRect(38, y - 5, 536, rowHeight, 'F3F7F4');
    content += pdfText(48, y, item.date, 8, 'F1', '2A3B30');
    content += pdfText(150, y, amountLabel(item.amount), 8, 'F1', '2A3B30');
    content += pdfText(270, y, whole.format(Number(item.paid_reservations) || 0), 8, 'F1', '2A3B30');
    content += pdfText(340, y, whole.format(Number(item.completed_transactions) || 0), 8, 'F1', '2A3B30');
    content += pdfText(455, y, amountLabel(item.completed_item_value), 8, 'F1', '2A3B30');
  });
  if (end >= rows.items.length) {
    const y = tableTop - 20 - (end - start) * rowHeight;
    content += pdfLine(38, y + 7, 574, y + 7, 'C8D7CC', 0.8);
    content += pdfText(48, y - 4, 'Period total', 8, 'F2', '173B26');
    content += pdfText(150, y - 4, amountLabel(total), 8, 'F2', '173B26');
    content += pdfText(270, y - 4, whole.format(count), 8, 'F2', '173B26');
    content += pdfText(340, y - 4, whole.format(completedCount), 8, 'F2', '173B26');
    content += pdfText(455, y - 4, amountLabel(completedValue), 8, 'F2', '173B26');
  }
  content += pdfLine(38, 44, 574, 44, 'D5E0D8', 0.6);
  content += pdfText(38, 29, 'Item value reflects the listing price and is paid directly to the seller.', 7, 'F1', '6A7D70');
  content += pdfText(520, 29, `Page ${page + 1} of ${pageCount}`, 7, 'F1', '6A7D70');
  return content;
}

function encodePdf(contents, logo) {
  const pageCount = contents.length;
  const regularFontId = 3 + pageCount * 2;
  const boldFontId = regularFontId + 1;
  const logoId = boldFontId + 1;
  const objects = [];
  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  const pageIds = contents.map((_, index) => 3 + index * 2);
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageCount} >>`;
  contents.forEach((stream, index) => {
    const pageId = 3 + index * 2;
    const streamId = pageId + 1;
    const length = encoder.encode(stream).length;
    objects[pageId] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${regularFontId} 0 R /F2 ${boldFontId} 0 R >> /XObject << /Logo ${logoId} 0 R >> >> /Contents ${streamId} 0 R >>`;
    objects[streamId] = `<< /Length ${length} >>\nstream\n${stream}endstream`;
  });
  objects[regularFontId] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  objects[boldFontId] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
  objects[logoId] = { prefix: `<< /Type /XObject /Subtype /Image /Width ${logo.width} /Height ${logo.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logo.bytes.length} >>\nstream\n`, bytes: logo.bytes, suffix: '\nendstream' };
  const parts = [];
  let offset = 0;
  const offsets = [0];
  const append = (textOrBytes) => {
    const bytes = typeof textOrBytes === 'string' ? encoder.encode(textOrBytes) : textOrBytes;
    parts.push(bytes);
    offset += bytes.length;
  };
  append('%PDF-1.4\n');
  for (let id = 1; id < objects.length; id += 1) {
    offsets[id] = offset;
    append(`${id} 0 obj\n`);
    if (objects[id]?.bytes) {
      append(objects[id].prefix);
      append(objects[id].bytes);
      append(objects[id].suffix);
      append('\n');
    } else append(`${objects[id]}\n`);
    append('endobj\n');
  }
  const xrefOffset = offset;
  let trailer = `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objects.length; id += 1) trailer += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  trailer += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  append(trailer);
  return joinBytes(parts);
}

export async function exportEarningsPdf({ report, days }) {
  const rawRows = report?.daily || [];
  const rows = reportRowsForPdf(rawRows, days);
  const chartRows = days === 365
    ? [...new Map(rawRows.map((item) => [monthKey(item.date), monthKey(item.date)])).keys()].map((key) => {
      const month = rawRows.filter((item) => monthKey(item.date) === key);
      return { date: `${key}-01`, amount: month.reduce((sum, item) => sum + (Number(item.amount) || 0), 0) };
    })
    : rawRows;
  const firstPageCapacity = 15;
  const nextPageCapacity = 25;
  const pageRanges = [];
  let cursor = 0;
  pageRanges.push({ start: cursor, end: Math.min(rows.length, firstPageCapacity) });
  cursor = pageRanges[0].end;
  while (cursor < rows.length) {
    const end = Math.min(rows.length, cursor + nextPageCapacity);
    pageRanges.push({ start: cursor, end });
    cursor = end;
  }
  const generated = new Date().toLocaleString('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short' });
  const pages = pageRanges.map((range, index) => makePdfPage({
    page: index,
    pageCount: pageRanges.length,
    rows: { items: rows, chart: chartRows },
    ...range,
    report,
    days,
    generated,
  }));
  const logo = await loadLogoJpeg();
  downloadBlob(new Blob([encodePdf(pages, { bytes: logo, width: 975, height: 256 })], { type: 'application/pdf' }), filenameFor(days, 'pdf'));
}
