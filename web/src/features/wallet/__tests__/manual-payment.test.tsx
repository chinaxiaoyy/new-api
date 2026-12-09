/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createInstance } from 'i18next'
import { I18nextProvider, initReactI18next } from 'react-i18next'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import en from '@/i18n/locales/en.json'

import { ManualPaymentDialog } from '../components/dialogs/manual-payment-dialog'
import { RechargeFormCard } from '../components/recharge-form-card'

const i18n = createInstance()

beforeEach(async () => {
  await i18n.use(initReactI18next).init({
    lng: 'en',
    fallbackLng: false,
    nsSeparator: false,
    resources: { en },
    interpolation: { escapeValue: false },
  })
})

const payee = {
  payee_name: '天睿海思',
  payee_account: '6222020000000000000',
  payee_bank: 'Example Bank',
  payee_qrcode_url: 'https://example.com/qrcode.png',
  payee_note: 'Send the order number with the transfer.',
}

describe('manual transfer', () => {
  it('shows the receiving account and order number for an offline transfer', () => {
    render(
      <I18nextProvider i18n={i18n}>
        <ManualPaymentDialog
          open
          onOpenChange={vi.fn()}
          order={{ trade_no: 'MAN42NO123456', amount: 10, money: 73 }}
          payee={payee}
        />
      </I18nextProvider>
    )

    expect(screen.getByText('MAN42NO123456')).toBeVisible()
    expect(screen.getByText('天睿海思')).toBeVisible()
    expect(screen.getByText('6222020000000000000')).toBeVisible()
    expect(screen.getByText('Example Bank')).toBeVisible()
    expect(screen.getByAltText('Payment QR code')).toHaveAttribute(
      'src',
      'https://example.com/qrcode.png'
    )
  })

  it('offers the manual transfer method on the wallet form', async () => {
    const user = userEvent.setup()
    const onManualPaymentSelect = vi.fn()
    render(
      <I18nextProvider i18n={i18n}>
        <RechargeFormCard
          topupInfo={{
            enable_online_topup: false,
            enable_stripe_topup: false,
            enable_manual_topup: true,
            manual_payment: payee,
            pay_methods: [],
            min_topup: 1,
            stripe_min_topup: 1,
            amount_options: [10, 20],
            discount: {},
          }}
          presetAmounts={[{ value: 10 }, { value: 20 }]}
          selectedPreset={null}
          topupAmount={10}
          paymentAmount={73}
          calculating={false}
          paymentLoading={null}
          redemptionCode=''
          redeeming={false}
          enableManualTopup
          onManualPaymentSelect={onManualPaymentSelect}
          onSelectPreset={vi.fn()}
          onTopupAmountChange={vi.fn()}
          onPaymentMethodSelect={vi.fn()}
          onRedemptionCodeChange={vi.fn()}
          onRedeem={vi.fn()}
        />
      </I18nextProvider>
    )

    await user.click(screen.getByRole('button', { name: /Manual transfer/ }))
    expect(onManualPaymentSelect).toHaveBeenCalledOnce()
  })
})
