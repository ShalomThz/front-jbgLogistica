/** Emoji de bandera de un código ISO de 2 letras ("MX" → 🇲🇽): cada letra pasa
 * a su "regional indicator". `""` si el código no tiene esa forma. Algunos
 * navegadores en Windows muestran las dos letras en vez de la bandera. */
export function countryFlag(code: string): string {
  const upper = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(upper)) return "";
  return String.fromCodePoint(
    ...[...upper].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65),
  );
}
