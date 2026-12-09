import wordmarkAsset from '../../assets/bytesaver-wordmark-primary.png';
import { sellerPayout } from './pricing';

function roundedRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

function loadWordmark() {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = wordmarkAsset;
  });
}

function wrapText(context, text, maxWidth) {
  const words = String(text ?? '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';

  for (const word of words) {
    if (context.measureText(word).width > maxWidth) {
      if (line) lines.push(line);
      line = '';
      let fragment = '';
      for (const character of word) {
        if (fragment && context.measureText(`${fragment}${character}`).width > maxWidth) {
          lines.push(fragment);
          fragment = character;
        } else fragment += character;
      }
      line = fragment;
      continue;
    }
    if (line && context.measureText(`${line} ${word}`).width > maxWidth) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines.length ? lines : ['-'];
}

function drawCheck(context, x, y) {
  context.beginPath();
  context.arc(x, y, 34, 0, Math.PI * 2);
  context.strokeStyle = '#71e681';
  context.lineWidth = 6;
  context.stroke();
  context.beginPath();
  context.moveTo(x - 15, y);
  context.lineTo(x - 4, y + 11);
  context.lineTo(x + 17, y - 13);
  context.strokeStyle = '#71e681';
  context.lineWidth = 7;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.stroke();
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadReservationReceiptImage(reservation, formatMoney, formatDate) {
  const [, wordmark] = await Promise.all([document.fonts?.ready, loadWordmark()]);

  const width = 1080;
  const cardX = 40;
  const cardWidth = width - cardX * 2;
  const innerX = cardX + 72;
  const innerWidth = cardWidth - 144;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = 10;
  let context = canvas.getContext('2d');
  if (!context) throw new Error('Receipt image could not be created in this browser.');

  const holdEnded = reservation.status === 'expired' || Date.parse(reservation.expires_at) <= Date.now();
  const rows = [
    ['Item', reservation.item_name || 'Hardware listing'],
    ['Reservation fee paid', formatMoney(reservation.fee)],
    ['Payment reference', reservation.xendit_payment_id],
    ['Paid at · Philippine time', formatDate(new Date(reservation.paid_at))],
    ['Hold expiry · Philippine time', formatDate(new Date(reservation.expires_at))],
    ...(reservation.status === 'reserved' && !holdEnded ? [['Pay seller directly (95%)', formatMoney(sellerPayout(reservation.item_price))]] : []),
    ['Reservation ID', reservation.id],
  ];
  const confirmationMessage = holdEnded
    ? 'Your reservation hold has ended.'
    : reservation.status === 'sold'
      ? 'The seller marked this item sold.'
      : 'Your item is reserved.';
  context.font = '600 28px Manrope, Arial, sans-serif';
  const layout = rows.map(([label, value]) => ({
    label,
    lines: wrapText(context, value, innerWidth),
  }));
  let y = 592;
  layout.forEach((row) => { row.top = y; row.height = 112 + Math.max(0, row.lines.length - 1) * 40; y += row.height; });
  const cardBottom = y + 140;
  canvas.height = cardBottom + 48;
  context = canvas.getContext('2d');

  context.fillStyle = '#0b1410';
  context.fillRect(0, 0, canvas.width, canvas.height);
  roundedRect(context, cardX, 40, cardWidth, cardBottom - 40, 28);
  context.fillStyle = '#101a14';
  context.fill();
  context.strokeStyle = '#35483b';
  context.lineWidth = 2;
  context.stroke();

  context.textAlign = 'left';
  context.textBaseline = 'alphabetic';
  if (wordmark) {
    const logoWidth = 528;
    const logoHeight = logoWidth * wordmark.height / wordmark.width;
    context.drawImage(wordmark, innerX, 80, logoWidth, logoHeight);
  } else {
    context.font = '700 42px Manrope, Arial, sans-serif';
    context.fillStyle = '#f5f7f5';
    context.fillText('BYTESAVER', innerX, 142);
  }

  drawCheck(context, innerX + 36, 286);
  context.font = '700 58px "Barlow Condensed", Arial, sans-serif';
  context.fillStyle = '#f5f7f5';
  context.fillText('PAYMENT SUCCESSFUL', innerX, 396);
  context.font = '400 25px Manrope, Arial, sans-serif';
  context.fillStyle = '#a7b5ac';
  context.fillText(confirmationMessage, innerX, 442);

  context.fillStyle = '#71e681';
  context.fillRect(innerX, 496, innerWidth, 2);
  context.font = '700 18px Manrope, Arial, sans-serif';
  context.fillStyle = '#a7b5ac';
  context.fillText('PAYMENT DETAILS', innerX, 548);

  layout.forEach((row) => {
    context.font = '500 20px Manrope, Arial, sans-serif';
    context.fillStyle = '#a7b5ac';
    context.fillText(row.label.toUpperCase(), innerX, row.top + 25);
    context.font = '600 28px Manrope, Arial, sans-serif';
    context.fillStyle = '#f5f7f5';
    row.lines.forEach((line, index) => context.fillText(line, innerX, row.top + 68 + index * 40));
    context.fillStyle = '#35483b';
    context.fillRect(innerX, row.top + row.height - 1, innerWidth, 1);
  });

  context.font = '500 17px Manrope, Arial, sans-serif';
  context.fillStyle = '#a7b5ac';
  context.fillText('Keep this receipt for your records.', innerX, cardBottom - 48);

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob((result) => result ? resolve(result) : reject(new Error('Receipt image could not be downloaded.')), 'image/png');
  });
  downloadBlob(blob, `ByteSaver-Receipt-${String(reservation.id).slice(0, 8)}.png`);
}
