'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Building2Icon, FileTextIcon, UsersIcon, type LucideIcon } from 'lucide-react'
import { Logo } from '@/components/marke/logo'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'
import { Kontomenue } from './kontomenue'
import { aktiverBereich, BEREICHE } from './navigation.rules'

const SYMBOLE: Record<string, LucideIcon> = {
  '/rechnungen': FileTextIcon,
  '/kunden': UsersIcon,
  '/firmendaten': Building2Icon,
}

// Ab 768 px fest sichtbar, darunter eine Schublade von links (AC-14).
export function Seitenleiste({ email }: { email: string }) {
  const aktiv = aktiverBereich(usePathname())
  const { setOpenMobile } = useSidebar()

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <Link href="/" aria-label="Calculum, zur Startseite" onClick={() => setOpenMobile(false)}>
          <Logo className="items-start" />
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu aria-label="Bereiche">
            {BEREICHE.map(({ bezeichnung, pfad }) => {
              const Symbol = SYMBOLE[pfad]
              return (
                <SidebarMenuItem key={pfad}>
                  <SidebarMenuButton
                    isActive={aktiv === pfad}
                    aria-current={aktiv === pfad ? 'page' : undefined}
                    render={<Link href={pfad} />}
                    onClick={() => setOpenMobile(false)} // gewählter Eintrag schließt die Schublade (AC-15)
                  >
                    <Symbol aria-hidden />
                    <span>{bezeichnung}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <Kontomenue email={email} />
      </SidebarFooter>
    </Sidebar>
  )
}
