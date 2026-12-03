/** 197112 -> "₹1.97L", 12500000 -> "₹1.25Cr", below a lakh -> "₹34,612". */
export function compactInr(n: number): string {
  if (n >= 1e7) return `₹${(n / 1e7).toFixed(2)}Cr`;
  if (n >= 1e5) return `₹${(n / 1e5).toFixed(2)}L`;
  return '₹' + n.toLocaleString('en-IN');
}
