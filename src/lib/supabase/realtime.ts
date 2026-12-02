import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";

import { createClient } from "@/lib/supabase/client";

/**
 * Subscribes only after the session token is loaded, so Realtime checks RLS as the signed-in
 * user. Subscribing straight away races the cookie session and joins as anon, which the server
 * rejects ("invalid column for filter"). Returns a cleanup function for useEffect.
 */
export function subscribeAsUser(build: (supabase: SupabaseClient) => RealtimeChannel): () => void {
  const supabase = createClient();
  let channel: RealtimeChannel | null = null;
  let cancelled = false;
  void (async () => {
    const { data } = await supabase.auth.getSession();
    if (cancelled) return;
    if (data.session) await supabase.realtime.setAuth(data.session.access_token);
    if (cancelled) return;
    channel = build(supabase).subscribe();
  })();
  return () => {
    cancelled = true;
    if (channel) void supabase.removeChannel(channel);
  };
}
