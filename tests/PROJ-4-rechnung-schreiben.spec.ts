import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'

// Anmeldestand des Testkontos. Die Anmeldung verlangt Turnstile (von Hand zu lösen), deshalb wird der
// Stand einmal von Hand gespeichert (Anleitung im QA-Bericht). Die Datei liegt in einem ignorierten Ordner.
const ANMELDESTAND = join(process.cwd(), 'tests', '.auth', 'konto.json')
const hatAnmeldestand = existsSync(ANMELDESTAND)

// Journey 1 schreibt eine echte, nicht löschbare Rechnung in die einzige Datenbank (ADR-001).
// Deshalb läuft sie nur auf ausdrückliche Anweisung: E2E_RECHNUNG_ERSTELLEN=1.
const rechnungErstellen = process.env.E2E_RECHNUNG_ERSTELLEN === '1'

// Öffnet eine Seite und meldet klar, wenn der Anmeldestand nicht (mehr) gilt. Sonst wirkt eine
// Umleitung auf „/anmelden“ wie ein fehlendes Formular.
async function oeffne(page: Page, pfad: string) {
  await page.goto(pfad)
  if (new URL(page.url()).pathname.startsWith('/anmelden')) {
    throw new Error(
      'Nicht angemeldet: Anmeldestand tests/.auth/konto.json fehlt oder ist abgelaufen. Testkonto von Hand neu anmelden (Anleitung im QA-Bericht).',
    )
  }
}

test.describe('PROJ-4 Rechnung schreiben: kritische Abläufe', () => {
  test.skip(
    !hatAnmeldestand,
    'Kein Anmeldestand tests/.auth/konto.json: Testkonto von Hand anmelden und speichern (Anleitung im QA-Bericht).',
  )
  test.use({ storageState: hatAnmeldestand ? ANMELDESTAND : undefined })

  test('AC-6: Ungültige Eingabe öffnet keinen Bestätigungsdialog und speichert nichts', async ({ page }) => {
    await oeffne(page, '/rechnungen/neu')
    const knopf = page.getByRole('button', { name: 'Rechnung erstellen' })
    await expect(
      knopf,
      'Das Formular ist nicht offen: Firmendaten oder ein Kunde fehlen im Testkonto (AC-2).',
    ).toBeVisible()

    await page.getByLabel('Beschreibung').first().fill('')
    await knopf.click()

    await expect(page.getByRole('alertdialog'), 'Der Bestätigungsdialog darf bei Fehlern nicht erscheinen.').toHaveCount(0)
    await expect(page.getByLabel('Beschreibung').first()).toHaveAttribute('aria-invalid', 'true')
    await expect(page).toHaveURL(/\/rechnungen\/neu$/)
  })

  test('AC-1, AC-10: Rechnungsliste zeigt eine Rechnung, Druckansicht ohne Navigation', async ({ page }) => {
    await oeffne(page, '/rechnungen')
    const zeile = page.getByRole('table').locator('tbody tr').first()
    await expect(
      zeile,
      'Keine Rechnung im Testkonto: Journey 1 einmal von Hand ausführen (siehe Anleitung im QA-Bericht).',
    ).toBeVisible()

    const href = await zeile.locator('a').first().getAttribute('href')
    expect(href, 'Die Zeile hat keinen Link zur Rechnung').toMatch(/^\/rechnungen\/[0-9a-f-]{36}$/)

    await oeffne(page, `${href}/druck`)
    await expect(page.getByRole('button', { name: 'Drucken' })).toBeVisible()
    await expect(page.getByRole('navigation'), 'Die Druckansicht darf keine Navigation haben.').toHaveCount(0)
    await expect(page.getByText(/\b\d{8}\b/).first(), 'Die Rechnungsnummer fehlt in der Druckansicht.').toBeVisible()
  })

  test('AC-11: Kunde mit Rechnung lässt sich nicht löschen, der Grund wird gezeigt', async ({ page }) => {
    await oeffne(page, '/rechnungen')
    const zelle = page.getByRole('table').locator('tbody tr').first().locator('td').nth(1)
    await expect(zelle, 'Keine Rechnung im Testkonto (siehe Journey 1 und die Anleitung).').toBeVisible()
    const name = (await zelle.innerText()).trim()

    await oeffne(page, '/kunden')
    await page.getByRole('link', { name, exact: true }).first().click()

    await page.getByRole('button', { name: 'Löschen' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Löschen' }).click()

    await expect(
      page.getByText('Dieser Kunde hat Rechnungen und kann nicht gelöscht werden.'),
      'Der Grund für die Sperre fehlt.',
    ).toBeVisible()
    // Der Kunde muss noch da sein.
    await oeffne(page, '/kunden')
    await expect(page.getByRole('link', { name, exact: true }).first()).toBeVisible()
  })

  test('AC-3 bis AC-7: Rechnung schreiben, Summen und Bestätigung', async ({ page }) => {
    test.skip(!rechnungErstellen, 'Schreibt eine echte Rechnung: nur mit E2E_RECHNUNG_ERSTELLEN=1 ausführen.')

    await oeffne(page, '/rechnungen/neu')
    const knopf = page.getByRole('button', { name: 'Rechnung erstellen' })
    await expect(knopf, 'Das Formular ist nicht offen: Firmendaten oder ein Kunde fehlen (AC-2).').toBeVisible()

    await page.getByLabel('Kunde').click()
    await page.getByRole('option').first().click()

    await page.getByLabel('Beschreibung').first().fill('E2E Testposition')
    await page.getByLabel('Menge').first().fill('2')
    await page.getByLabel('Einzelpreis netto (€)').first().fill('10,00')

    // 2 × 10,00 € netto, 19 % USt = 3,80 €, brutto 23,80 €.
    await expect(page.getByText(/23,80\s*€/).first(), 'Die Bruttosumme stimmt nicht (AC-5).').toBeVisible()

    await knopf.click()
    const dialog = page.getByRole('alertdialog')
    await expect(dialog.getByRole('heading', { name: 'Rechnung erstellen?' })).toBeVisible()
    await dialog.getByRole('button', { name: 'Rechnung erstellen' }).click()

    await expect(page, 'Nach dem Erstellen fehlt die Weiterleitung zur Rechnung (AC-7).').toHaveURL(
      /\/rechnungen\/[0-9a-f-]{36}$/,
    )
  })
})
