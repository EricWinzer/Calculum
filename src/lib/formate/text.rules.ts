// Länge eines Textes in Zeichen (Unicode-Codepunkten), wie die Datenbank sie mit char_length zählt.
// `.length` zählt UTF-16-Einheiten: Ein Emoji wäre dort 2 und eine Grenze von 200 zu früh erreicht.
export function zeichenAnzahl(text: string): number {
  return Array.from(text).length
}
