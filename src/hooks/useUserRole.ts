import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

type AppRole = 'super_admin' | 'admin' | 'user';

export const useUserRole = () => {
  const { user } = useAuth();
  const userId = user?.id;
  const { data, isLoading, isError } = useQuery({
    queryKey: ['user-role', userId],
    enabled: Boolean(userId),
    retry: false,
    staleTime: 30_000,
    queryFn: async (): Promise<AppRole> => {
      if (!userId) return 'user';

      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      const role = data?.role;
      return role === 'super_admin' || role === 'admin' ? role : 'user';
    },
  });

  const role = userId ? (isError ? 'user' : data ?? null) : null;
  return {
    role,
    isSuperAdmin: role === 'super_admin',
    isAdmin: role === 'super_admin' || role === 'admin',
    loading: isLoading,
  };
};
