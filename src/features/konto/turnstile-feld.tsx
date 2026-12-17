'use client'

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { DEFAULT_SCRIPT_ID, Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile'
import { Button } from '@/components/ui/button'

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
const WARTEZEIT_MS = 15_000

export type TurnstileSteuerung = { erneuern: () => void }

// Ein Token gilt nur einmal: nach jedem Absenden ruft das Formular erneuern() auf.
export function TurnstileFeld({
  ref,
  onToken,
}: {
  ref?: Ref<TurnstileSteuerung>
  onToken: (token: string) => void
}) {
  const widget = useRef<TurnstileInstance | undefined>(undefined)
  const [durchlauf, setDurchlauf] = useState(0)
  const [geladen, setGeladen] = useState(false)
  const [problem, setProblem] = useState<'laden' | 'abgelaufen' | null>(null)

  // Meldet sich das Feld gar nicht (Skript blockiert, keine Verbindung), erscheint der Hinweis.
  useEffect(() => {
    if (geladen) return
    const uhr = setTimeout(() => setProblem('laden'), WARTEZEIT_MS)
    return () => clearTimeout(uhr)
  }, [geladen, durchlauf])

  useImperativeHandle(ref, () => ({
    erneuern: () => {
      onToken('')
      widget.current?.reset()
    },
  }))

  function neuLaden() {
    onToken('')
    setProblem(null)
    setGeladen(false)
    // Ein fehlgeschlagenes Skript entfernen, damit es erneut geladen wird.
    if (!('turnstile' in window)) document.getElementById(DEFAULT_SCRIPT_ID)?.remove()
    setDurchlauf((n) => n + 1)
  }

  function gescheitert(grund: 'laden' | 'abgelaufen') {
    onToken('')
    setProblem(grund)
  }

  if (!SITE_KEY) {
    return (
      <p role="alert" className="text-sm text-destructive">
        Die Sicherheitsprüfung ist nicht eingerichtet.
      </p>
    )
  }

  return (
    <div className="flex min-h-[65px] flex-col gap-2">
      <Turnstile
        key={durchlauf}
        ref={widget}
        siteKey={SITE_KEY}
        options={{ language: 'de', size: 'flexible', theme: 'light' }}
        scriptOptions={{ onError: () => gescheitert('laden') }}
        onWidgetLoad={() => {
          setGeladen(true)
          setProblem(null)
        }}
        onSuccess={(token) => {
          setProblem(null)
          onToken(token)
        }}
        onExpire={() => gescheitert('abgelaufen')}
        onError={() => gescheitert('laden')}
      />
      {problem && (
        <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-destructive">
          <span>
            {problem === 'laden'
              ? 'Die Sicherheitsprüfung konnte nicht geladen werden.'
              : 'Die Sicherheitsprüfung ist abgelaufen.'}
          </span>
          <Button type="button" variant="outline" size="lg" onClick={neuLaden}>
            Neu laden
          </Button>
        </div>
      )}
    </div>
  )
}
