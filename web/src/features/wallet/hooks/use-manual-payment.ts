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
import i18next from 'i18next'
import { useCallback, useState } from 'react'

import { handleServerError } from '@/lib/handle-server-error'

import { isApiSuccess, requestManualPayment } from '../api'
import type { ManualPaymentOrder } from '../types'

export function useManualPayment() {
  const [processing, setProcessing] = useState(false)

  const createManualPayment = useCallback(async (amount: number) => {
    setProcessing(true)
    try {
      const response = await requestManualPayment({ amount })
      if (!isApiSuccess(response) || !response.data) {
        handleServerError(
          response,
          i18next.t('Failed to create manual payment order')
        )
        return null
      }
      return response.data as ManualPaymentOrder
    } catch (error) {
      handleServerError(
        error,
        i18next.t('Failed to create manual payment order')
      )
      return null
    } finally {
      setProcessing(false)
    }
  }, [])

  return { processing, createManualPayment }
}
