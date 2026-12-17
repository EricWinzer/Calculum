import 'server-only'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { istDienstfehler } from '@/lib/supabase/sitzung'

export class DienstNichtErreichbar extends Error {
  constructor() {
    super('Der Dienst ist nicht erreichbar.')
    this.name = 'DienstNichtErreichbar'
  }
}

// Jede geschützte Seite und Action ruft diese Funktion auf. getUser() fragt bei Supabase nach,
// eine beendete Sitzung gilt damit sofort als abgemeldet.
export async function angemeldetenNutzerHolen() {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.getUser()
  if (data.user) return data.user
  if (error && istDienstfehler(error)) throw new DienstNichtErreichbar()
  redirect('/anmelden')
}
