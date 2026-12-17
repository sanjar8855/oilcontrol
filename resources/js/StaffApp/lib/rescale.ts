/**
 * Mahsulotlar jamisini qo'lda kiritilgan summaga keltiradi: har bir qatorning narxi
 * o'z ulushiga qarab proporsional o'zgaradi (hamma narx 0 bo'lsa — miqdor ulushiga qarab).
 * Yaxlitlash qoldig'i miqdori 1 bo'lgan (bo'lmasa eng katta) qatorga qo'shiladi, shunda yig'indi aniq chiqadi.
 */
export function rescaleTotal(lines: { quantity: number; unitPrice: number }[], total: number): number[] {
    if (!lines.length) return [];
    const r2 = (x: number) => Math.round(x * 100) / 100;
    const sums = lines.map((l) => l.quantity * l.unitPrice);
    const base = sums.reduce((s, x) => s + x, 0);
    const weights = base > 0 ? sums : lines.map((l) => l.quantity);
    const wTotal = weights.reduce((s, x) => s + x, 0);
    if (!(wTotal > 0) || !(total > 0)) return lines.map(() => 0);

    const prices = lines.map((l, i) => (l.quantity > 0 ? r2((total * weights[i]) / wTotal / l.quantity) : 0));
    const diff = r2(total - lines.reduce((s, l, i) => s + l.quantity * prices[i], 0));
    if (diff !== 0) {
        const order = lines.map((_, i) => i).sort((a, b) => weights[b] - weights[a]);
        const k = order.find((i) => lines[i].quantity === 1) ?? order[0];
        prices[k] = Math.max(0, r2(prices[k] + diff / lines[k].quantity));
    }
    return prices;
}
