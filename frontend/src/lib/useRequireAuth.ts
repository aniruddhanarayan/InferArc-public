"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

/**
 * Client-side auth guard. Redirects to /login?redirect=<current path>
 * if the user is not authenticated. Returns { loading, authenticated }.
 */
export function useRequireAuth() {
  const router = useRouter();
  const pathname = usePathname();
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setAuthenticated(true);
      } else {
        router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
      }
      setLoading(false);
    });
  }, [router, pathname]);

  return { loading, authenticated };
}
