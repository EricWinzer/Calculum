import { render } from '@testing-library/react'
import { Seitenkopf } from './seitenkopf'

describe('Seitenkopf', () => {
  it('erlaubt langem Titel und langer Beschreibung ohne Leerzeichen, umzubrechen (BUG-8)', () => {
    const { container } = render(<Seitenkopf titel={'A'.repeat(100)} beschreibung={'B'.repeat(100)} />)
    expect(container.querySelector('.min-w-0')?.className).toContain('[overflow-wrap:anywhere]')
  })
})
