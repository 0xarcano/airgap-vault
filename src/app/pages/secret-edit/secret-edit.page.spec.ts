import { of } from 'rxjs'

import { SecretEditPage } from './secret-edit.page'

describe('SecretEditPage recovery password alert (L-5)', () => {
  it('enables screenshot protection before the alert is shown and clears it on dismiss', async () => {
    const events: string[] = []
    let dismiss: () => void = () => undefined
    const alertCtrl = {
      create: async () => ({
        onDidDismiss: () =>
          new Promise<void>((resolve) => {
            dismiss = () => resolve()
          }),
        present: async () => {
          events.push('present')
        }
      })
    }
    const deviceService = {
      enableScreenshotProtection: (options: { routeBack: string }) => {
        expect(options.routeBack).toBe('secret-edit')
        events.push('enable')
      },
      disableScreenshotProtection: () => {
        events.push('disable')
      }
    }
    const page = new SecretEditPage(
      {} as never,
      alertCtrl as never,
      { instant: (key: string) => key } as never,
      {} as never,
      {} as never,
      { getState: () => undefined } as never,
      { subscribe: () => of(undefined) } as never,
      {} as never,
      { is: () => false } as never,
      {} as never,
      {} as never,
      deviceService as never
    )

    await (page as unknown as { showRecoveryKeyAlert(recoveryKey: string): Promise<void> }).showRecoveryKeyAlert(
      'synthetic-recovery-password'
    )

    expect(events).toEqual(['enable', 'present'])
    dismiss()
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(events).toEqual(['enable', 'present', 'disable'])
  })
})
