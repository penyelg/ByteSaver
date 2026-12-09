export function reservationFee(price) {
  return Math.round(Math.round(Number(price) * 100) / 20) / 100;
}

export function sellerPayout(price) {
  const amount = Number(price);
  return Number.isFinite(amount) ? Math.max(0, amount - reservationFee(amount)) : 0;
}
