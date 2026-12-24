import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { SetEditForm, type SetEditFormProps } from './SetEditForm'

function renderForm(overrides: Partial<SetEditFormProps> = {}): {
  onSave: ReturnType<typeof vi.fn<SetEditFormProps['onSave']>>
  onClose: ReturnType<typeof vi.fn<() => void>>
} {
  const onSave = vi.fn<SetEditFormProps['onSave']>().mockResolvedValue(true)
  const onClose = vi.fn<() => void>()
  render(
    <SetEditForm
      set={{ reps: 25, weight_lbs: 15 }}
      label="Edit set of 25 Shrugs"
      onSave={onSave}
      onClose={onClose}
      {...overrides}
    />
  )
  return { onSave, onClose }
}

describe('SetEditForm', () => {
  it('opens with the set’s current values', () => {
    renderForm({ set: { reps: 8, weight_lbs: 25, variant: 'wide' }, showVariant: true })
    expect(screen.getByLabelText('reps')).toHaveValue('8')
    expect(screen.getByLabelText('lb')).toHaveValue('25')
    expect(screen.getByLabelText('grip')).toHaveValue('wide')
  })

  it('saves only the changed field and closes once the write is confirmed', async () => {
    const { onSave, onClose } = renderForm()
    const reps = screen.getByLabelText('reps')
    await userEvent.clear(reps)
    await userEvent.type(reps, '15')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(onSave).toHaveBeenCalledWith({ reps: 15 })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('stays open with the typed values when the save fails', async () => {
    const { onSave, onClose } = renderForm()
    onSave.mockResolvedValue(false)
    const weight = screen.getByLabelText('lb')
    await userEvent.clear(weight)
    await userEvent.type(weight, '20')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(onSave).toHaveBeenCalledWith({ weight_lbs: 20 })
    expect(onClose).not.toHaveBeenCalled()
    expect(screen.getByLabelText('lb')).toHaveValue('20')
  })

  it('clears the weight when the field is emptied', async () => {
    const { onSave } = renderForm()
    await userEvent.clear(screen.getByLabelText('lb'))
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSave).toHaveBeenCalledWith({ weight_lbs: null })
  })

  it('closes without a request when nothing changed', async () => {
    const { onSave, onClose } = renderForm()
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSave).not.toHaveBeenCalled()
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('rejects blank reps inline instead of sending them', async () => {
    const { onSave, onClose } = renderForm()
    await userEvent.clear(screen.getByLabelText('reps'))
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(screen.getByRole('alert')).toHaveTextContent(/enter the reps/i)
    expect(onSave).not.toHaveBeenCalled()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('rejects a mistyped weight instead of reading it as cleared', async () => {
    const { onSave, onClose } = renderForm()
    const weight = screen.getByLabelText('lb')
    await userEvent.clear(weight)
    await userEvent.type(weight, '27..5')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(screen.getByRole('alert')).toHaveTextContent(/weight must be/i)
    expect(screen.getByLabelText('lb')).toHaveValue('27..5')
    expect(onSave).not.toHaveBeenCalled()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('diffs against the set as it was when the form opened', async () => {
    const onSave = vi.fn<SetEditFormProps['onSave']>().mockResolvedValue(true)
    const props = { label: 'Edit set', onSave, onClose: vi.fn() }
    const { rerender } = render(<SetEditForm set={{ reps: 5, weight_lbs: 25 }} {...props} />)
    // The same set is corrected elsewhere while this form is open.
    rerender(<SetEditForm set={{ reps: 8, weight_lbs: 25 }} {...props} />)

    const weight = screen.getByLabelText('lb')
    await userEvent.clear(weight)
    await userEvent.type(weight, '30')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    // Only what was typed here: the reps field still shows 5 but is not sent.
    expect(onSave).toHaveBeenCalledWith({ weight_lbs: 30 })
  })

  it('submits from the keyboard', async () => {
    const { onSave } = renderForm()
    const reps = screen.getByLabelText('reps')
    await userEvent.clear(reps)
    await userEvent.type(reps, '12{Enter}')
    expect(onSave).toHaveBeenCalledWith({ reps: 12 })
  })

  it('hides the grip field unless asked, and never patches it then', async () => {
    const { onSave } = renderForm({ set: { reps: 8, variant: 'wide' } })
    expect(screen.queryByLabelText('grip')).not.toBeInTheDocument()
    const reps = screen.getByLabelText('reps')
    await userEvent.clear(reps)
    await userEvent.type(reps, '9')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSave).toHaveBeenCalledWith({ reps: 9 })
  })

  it('cancels without saving, and offers Remove only when given a handler', async () => {
    const onRemove = vi.fn()
    const { onSave, onClose } = renderForm({ onRemove })
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(onRemove).toHaveBeenCalledTimes(1)
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(onSave).not.toHaveBeenCalled()
  })

  it('has no Remove button by default', () => {
    renderForm()
    expect(screen.queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument()
  })
})
