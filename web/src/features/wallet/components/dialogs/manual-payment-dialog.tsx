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
import { Building2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { Dialog } from '@/components/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'

import { formatCurrency } from '../../lib'
import type { ManualPaymentInfo, ManualPaymentOrder } from '../../types'

interface ManualPaymentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  order: ManualPaymentOrder | null
  payee: ManualPaymentInfo | null
}

export function ManualPaymentDialog(props: ManualPaymentDialogProps) {
  const { t } = useTranslation()
  if (!props.order || !props.payee) {
    return null
  }

  const rows = [
    { label: t('Amount to pay'), value: formatCurrency(props.order.money) },
    { label: t('Order number'), value: props.order.trade_no },
    { label: t('Payee name'), value: props.payee.payee_name },
    { label: t('Payee account'), value: props.payee.payee_account },
  ]
  if (props.payee.payee_bank) {
    rows.push({ label: t('Payee bank'), value: props.payee.payee_bank })
  }

  return (
    <Dialog
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={t('Manual transfer')}
      description={t(
        'Transfer the exact amount to the account below and include the order number in the payment note.'
      )}
      contentClassName='max-w-lg'
      headerClassName='text-left'
      contentHeight='auto'
      footer={
        <Button type='button' onClick={() => props.onOpenChange(false)}>
          {t('Done')}
        </Button>
      }
    >
      <div className='space-y-4'>
        <div className='bg-muted/40 space-y-3 rounded-lg border p-3'>
          {rows.map((row) => (
            <div
              key={row.label}
              className='flex items-center justify-between gap-3'
            >
              <span className='text-muted-foreground shrink-0 text-sm'>
                {row.label}
              </span>
              <span className='flex min-w-0 items-center gap-1.5'>
                <span className='truncate font-mono text-sm font-semibold'>
                  {row.value}
                </span>
                <CopyButton
                  value={row.value}
                  size='sm'
                  tooltip={t('Copy')}
                  aria-label={`${t('Copy')}: ${row.label}`}
                />
              </span>
            </div>
          ))}
        </div>

        {props.payee.payee_qrcode_url && (
          <div className='space-y-2'>
            <Label>{t('Payment QR code')}</Label>
            <img
              src={props.payee.payee_qrcode_url}
              alt={t('Payment QR code')}
              className='mx-auto max-h-56 rounded-md border object-contain'
            />
          </div>
        )}

        {props.payee.payee_note && (
          <div className='space-y-1'>
            <Label>{t('Payment note')}</Label>
            <p className='text-muted-foreground text-sm whitespace-pre-wrap'>
              {props.payee.payee_note}
            </p>
          </div>
        )}

        <div className='text-muted-foreground flex items-start gap-2 text-xs'>
          <Building2 className='mt-0.5 size-4 shrink-0' aria-hidden='true' />
          <p>
            {t(
              'Keep the order number for support. The balance is credited after the administrator confirms the transfer.'
            )}
          </p>
        </div>
      </div>
    </Dialog>
  )
}
