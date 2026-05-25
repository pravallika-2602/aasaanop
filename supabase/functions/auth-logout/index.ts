import "jsr:@supabase/functions-js/edge-runtime.d.ts";

import { corsHeaders } from "../_shared/cors.ts";

Deno.serve(async (req) => {
  const headers = corsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response(null, { headers });
  }

  // Clear the auth cookie
  return new Response(
    JSON.stringify({ success: true }),
    {
      status: 200,
      headers: {
        ...headers,
        "Content-Type": "application/json",
        "Set-Cookie": "auth_token=; HttpOnly; Path=/; Max-Age=0; SameSite=None; Secure",
      },
    }
  );
});
