import { supabase } from "@/integrations/supabase/client";

// Calls the app's receipt endpoint with the same { data, error } shape the screens already expect.
// error.context.json() returns the server's JSON body so existing error extraction keeps working.
export async function invokeManageReceipt<T = any>(
  body: Record<string, unknown>,
): Promise<{ data: T | null; error: any }> {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  try {
    const res = await fetch("/api/manage-receipt", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    let json: any = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    if (!res.ok) {
      return {
        data: null,
        error: {
          message: json?.error || `Request failed (${res.status})`,
          context: { json: async () => json ?? {}, text: async () => text },
        },
      };
    }
    return { data: json as T, error: null };
  } catch (e) {
    return { data: null, error: { message: (e as Error).message } };
  }
}
