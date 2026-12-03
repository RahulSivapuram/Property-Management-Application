/** Returns the 10-digit Indian mobile number inside `raw` ("+91 97667 91912", "09766791912"),
 *  or null when it is not a valid one. */
export function tenDigitMobile(raw: string): string | null {
  let digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

/** wa.me link that opens WhatsApp with the message ready to send. Null for a bad number. */
export function whatsappUrl(mobile: string, message: string): string | null {
  const ten = tenDigitMobile(mobile);
  return ten ? `https://wa.me/91${ten}?text=${encodeURIComponent(message)}` : null;
}
