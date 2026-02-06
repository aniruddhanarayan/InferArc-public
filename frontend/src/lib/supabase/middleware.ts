import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  // Auth is handled client-side via localStorage-based Supabase client.
  // Navbar and Footer redirect unauthenticated users to /login?redirect=<path>.
  return NextResponse.next({ request });
}
