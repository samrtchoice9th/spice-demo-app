import { act, render, screen } from '@testing-library/react';
import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import { expect, it, vi } from 'vitest';
import { AuthProvider } from '@/contexts/AuthContext';
import { ProtectedRoute } from '@/components/ProtectedRoute';

const { onAuthStateChange, getSession, unsubscribe } = vi.hoisted(() => ({
  onAuthStateChange: vi.fn(),
  getSession: vi.fn(),
  unsubscribe: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({ supabase: { auth: { onAuthStateChange, getSession } } }));
vi.mock('@/lib/router-compat', () => ({ Navigate: () => <div>Sign in</div> }));

it('restores protected routes through the auth listener without a second session read', () => {
  let onSession: ((event: AuthChangeEvent, session: Session | null) => void) | undefined;
  onAuthStateChange.mockImplementation(callback => {
    onSession = callback;
    return { data: { subscription: { unsubscribe } } };
  });

  const { unmount } = render(
    <AuthProvider>
      <ProtectedRoute><div>Sales</div></ProtectedRoute>
    </AuthProvider>,
  );
  expect(screen.getByText('Loading...')).toBeInTheDocument();
  expect(screen.queryByText('Sales')).not.toBeInTheDocument();
  expect(getSession).not.toHaveBeenCalled();

  act(() => onSession?.('INITIAL_SESSION', { user: { id: 'user-1' } } as Session));
  expect(screen.getByText('Sales')).toBeInTheDocument();

  act(() => onSession?.('SIGNED_OUT', null));
  expect(screen.getByText('Sign in')).toBeInTheDocument();
  expect(screen.queryByText('Sales')).not.toBeInTheDocument();

  unmount();
  expect(unsubscribe).toHaveBeenCalledOnce();
});
