export function toNationalMobile(
  input: string | null | undefined,
): string | null {
  const d = (input ?? '').replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}
