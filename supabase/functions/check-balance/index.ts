import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { Client } from "https://deno.land/x/mysql@v2.12.1/mod.ts";
import { verify } from "https://deno.land/x/djwt@v3.0.2/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function esc(val: string | number): string {
  if (typeof val === "number") return String(val);
  return "'" + String(val).replace(/'/g, "''").replace(/\\/g, "\\\\") + "'";
}

async function getClient() {
  const client = await new Client().connect({
    hostname: Deno.env.get("MYSQL_HOST")!,
    port: Number(Deno.env.get("MYSQL_PORT")),
    username: Deno.env.get("MYSQL_USER")!,
    password: Deno.env.get("MYSQL_PASSWORD"),
    db: Deno.env.get("MYSQL_DATABASE"),
    tls: { mode: "disabled" },
  });
  return client;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  let client;
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.replace("Bearer ", "");
    const secret = Deno.env.get("JWT_SECRET") || "fallback-secret";
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign", "verify"]
    );

    const payload = await verify(token, key);
    const userId = payload.sub;

    client = await getClient();
    const rows = await client.query(`SELECT balance FROM users WHERE id = ${esc(Number(userId))}`);

    if (rows.length === 0) {
      return new Response(JSON.stringify({ error: "User not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ balance: rows[0].balance }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Check balance error:", error);
    return new Response(JSON.stringify({ error: "Unauthorized or server error" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } finally {
    if (client) await client.close();
  }
});
