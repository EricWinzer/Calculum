'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { aufloesen, DARSTELLUNG_SCHLUESSEL, wahlLesen, type Darstellung, type Wahl } from './darstellung.rules'

type Wert = { wahl: Wahl; darstellung: Darstellung; waehlen: (wahl: Wahl) => void }

const Kontext = createContext<Wert | null>(null)
const GERAET = '(prefers-color-scheme: dark)'

function geraetDunkel() {
  try {
    return window.matchMedia(GERAET).matches
  } catch {
    return false
  }
}

function gespeicherteWahl(): Wahl {
  try {
    return wahlLesen(localStorage.getItem(DARSTELLUNG_SCHLUESSEL))
  } catch {
    return 'system' // Speicher gesperrt (EC-6)
  }
}

function klasseSetzen(darstellung: Darstellung) {
  document.documentElement.classList.toggle('dark', darstellung === 'dunkel')
}

export function DarstellungAnbieter({ children }: { children: ReactNode }) {
  const [wahl, setWahl] = useState<Wahl>('system')
  // Erst nach dem Lesen des Speichers gilt die Wahl; vorher bleibt die Klasse vom Head-Skript stehen.
  const [bereit, setBereit] = useState(false)
  const [darstellung, setDarstellung] = useState<Darstellung>('hell')

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Speicher gibt es erst im Browser
    setWahl(gespeicherteWahl())
    setBereit(true)
  }, [])

  // Setzt die Klasse auch nach einem Neuaufbau im Entwicklungsmodus erneut und folgt bei „System“
  // einem Wechsel der Geräteeinstellung.
  useEffect(() => {
    if (!bereit) return
    const anwenden = () => {
      const neu = aufloesen(wahl, geraetDunkel())
      setDarstellung(neu)
      klasseSetzen(neu)
    }
    anwenden()
    let geraet: MediaQueryList | undefined
    try {
      geraet = window.matchMedia(GERAET)
      geraet.addEventListener('change', anwenden)
    } catch {
      geraet = undefined
    }
    return () => geraet?.removeEventListener('change', anwenden)
  }, [wahl, bereit])

  const waehlen = useCallback((neu: Wahl) => {
    const aufgeloest = aufloesen(neu, geraetDunkel())
    klasseSetzen(aufgeloest) // sofort, ohne auf den Neuaufbau zu warten (AC-13)
    setDarstellung(aufgeloest)
    setWahl(neu)
    try {
      localStorage.setItem(DARSTELLUNG_SCHLUESSEL, neu)
    } catch {
      // Gilt bis zum Neuladen (EC-6).
    }
  }, [])

  const wert = useMemo(() => ({ wahl, darstellung, waehlen }), [wahl, darstellung, waehlen])
  return <Kontext.Provider value={wert}>{children}</Kontext.Provider>
}

export function useDarstellung(): Wert {
  const wert = useContext(Kontext)
  if (!wert) throw new Error('useDarstellung braucht den DarstellungAnbieter.')
  return wert
}
