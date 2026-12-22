import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useUserRole } from '@/hooks/useUserRole';
import { receiptService } from '@/services/receiptService';

const { from, getSession } = vi.hoisted(() => ({ from: vi.fn(), getSession: vi.fn() }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'staff-user' } }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from, auth: { getSession } } }));

it('shares the role request and uses regular access when no role row is visible', async () => {
  const maybeSingle = vi.fn().mockResolvedValue({ data: null, error: null });
  from.mockReturnValue({
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    maybeSingle,
  });
  const queryClient = new QueryClient();

  function Role() {
    const { role, isAdmin, loading } = useUserRole();
    return <span>{loading ? 'Loading role' : `${role} ${isAdmin ? 'admin' : 'regular'}`}</span>;
  }

  render(<QueryClientProvider client={queryClient}><Role /><Role /></QueryClientProvider>);
  await waitFor(() => expect(screen.getAllByText('user regular')).toHaveLength(2));
  expect(maybeSingle).toHaveBeenCalledOnce();
});

it('preserves a rate-limited session error instead of claiming no user is signed in', async () => {
  from.mockClear();
  const error = { status: 429, message: 'Too many requests' };
  getSession.mockResolvedValueOnce({ data: { session: null }, error });
  await expect(receiptService.getReceiptsByMonth(2026, 11)).rejects.toEqual(error);
  expect(from).not.toHaveBeenCalled();
});

it('loads receipts using an existing session and the database access rules', async () => {
  getSession.mockResolvedValueOnce({ data: { session: { user: { id: 'staff-user' } } }, error: null });
  from.mockReturnValue({
    select: vi.fn().mockReturnThis(),
    gte: vi.fn().mockReturnThis(),
    lt: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue({ data: [], error: null }),
  });
  await expect(receiptService.getReceiptsByMonth(2026, 11)).resolves.toEqual([]);
  expect(from).toHaveBeenCalledWith('receipts');
});
