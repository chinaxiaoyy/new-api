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
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { SignUp } from '..'

const statusState = vi.hoisted(() => ({
  status: {} as Record<string, unknown> | null,
}))

vi.mock('@/hooks/use-status', () => ({
  useStatus: () => ({ status: statusState.status, loading: false }),
}))

vi.mock('@/features/auth/auth-layout', () => ({
  AuthLayout: (props: { children: React.ReactNode }) => (
    <div>{props.children}</div>
  ),
}))

vi.mock('@/features/auth/components/terms-footer', () => ({
  TermsFooter: () => null,
}))

vi.mock('@/features/auth/sign-up/components/sign-up-form', () => ({
  SignUpForm: () => <div>Registration form</div>,
}))

async function renderSignUp() {
  const root = createRootRoute({ component: Outlet })
  const router = createRouter({
    routeTree: root.addChildren([
      createRoute({
        getParentRoute: () => root,
        path: '/sign-up',
        component: SignUp,
      }),
      createRoute({
        getParentRoute: () => root,
        path: '/sign-in',
        component: () => <div>Sign-in page</div>,
      }),
    ]),
    history: createMemoryHistory({ initialEntries: ['/sign-up'] }),
  })
  await router.load()
  return render(<RouterProvider router={router} />)
}

beforeEach(() => {
  statusState.status = {}
})

afterEach(() => {
  statusState.status = null
})

describe('sign-up registration gate', () => {
  it('shows the registration form when registration is enabled', async () => {
    statusState.status = { register_enabled: true }
    await renderSignUp()

    expect(screen.getByText('Create an account')).toBeVisible()
    expect(screen.getByText('Registration form')).toBeVisible()
  })

  it('replaces the form with a closed notice when registration is disabled', async () => {
    statusState.status = { register_enabled: false }
    await renderSignUp()

    expect(screen.getByText('Registration is closed')).toBeVisible()
    expect(screen.queryByText('Registration form')).not.toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Back to sign in' })
    ).toHaveAttribute('href', '/sign-in')
  })
})
