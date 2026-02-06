import { createClient as createSupabaseClient } from "@supabase/supabase-js";

let _client: ReturnType<typeof createSupabaseClient> | null = null;

// Module-level token cache updated by onAuthStateChange
let _accessToken: string | null = null;

// Promise that resolves once the initial session has been loaded from storage
let _sessionReady: Promise<void> | null = null;

export function getAccessToken(): string | null {
  return _accessToken;
}

/**
 * Returns a promise that resolves once the Supabase client has loaded
 * the initial session from localStorage. Safe to call multiple times.
 */
export function sessionReady(): Promise<void> {
  createClient(); // ensure initialized
  return _sessionReady!;
}

export function createClient() {
  if (!_client) {
    _client = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    let resolved = false;
    let resolveReady: (() => void) | undefined;
    _sessionReady = new Promise<void>((resolve) => {
      resolveReady = resolve;
    });

    // onAuthStateChange fires INITIAL_SESSION as its first event (v2.39+).
    // We cache the token and resolve the ready promise on that first event.
    _client.auth.onAuthStateChange((_event, session) => {
      _accessToken = session?.access_token ?? null;
      if (!resolved) {
        resolved = true;
        resolveReady?.();
      }
    });

    // Safety: resolve after 3 s even if onAuthStateChange never fires
    setTimeout(() => {
      if (!resolved) {
        resolved = true;
        resolveReady?.();
      }
    }, 3000);
  }
  return _client;
}
