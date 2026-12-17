import { DARSTELLUNG_SCHLUESSEL } from './darstellung.rules'

// Läuft im <head> vor dem ersten Zeichnen und setzt die Klasse „dark“, damit nichts aufblitzt
// (AC-13). Die Logik steht hier noch einmal als Text, weil das Skript allein im Browser läuft und
// keine Module laden kann; der Test hält sie mit den Regeln zusammen. Jeder Fehler (z. B. gesperrter
// Speicher) führt zu „system“ (EC-6).
export const DARSTELLUNG_SKRIPT = `(function(){var w=null;try{w=localStorage.getItem(${JSON.stringify(DARSTELLUNG_SCHLUESSEL)})}catch(e){}var d=false;try{d=w==='dunkel'||(w!=='hell'&&window.matchMedia('(prefers-color-scheme: dark)').matches)}catch(e){}document.documentElement.classList.toggle('dark',d)})()`

// Serverkomponente (kein 'use client'): React warnt nur bei Skripten in Clientkomponenten.
export function DarstellungSkript() {
  return <script dangerouslySetInnerHTML={{ __html: DARSTELLUNG_SKRIPT }} />
}
