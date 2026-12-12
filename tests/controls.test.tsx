// @vitest-environment jsdom
import { expect, test, vi } from 'vitest'
import { fireEvent, render } from '@testing-library/react'
import { Field } from '../apps/web/Controls'
test('numeric fields commit once in millimeters', () => {
  const change = vi.fn(),
    ui = render(<Field label="Width" value={451} change={change} />)
  const field = ui.getByLabelText('Width')
  fireEvent.change(field, { target: { value: '83.4' } })
  expect(change).not.toHaveBeenCalled()
  fireEvent.blur(field)
  expect(change).toHaveBeenCalledWith(834)
})
