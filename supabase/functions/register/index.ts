import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { Client } from "https://deno.land/x/mysql@v2.12.1/mod.ts";
import { hashSync } from "https://deno.land/x/bcrypt@v0.4.1/mod.ts";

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
    const { name, email, password, initial_balance } = await req.json();

    if (!name || !email || !password) {
      return new Response(JSON.stringify({ error: "Name, email, and password are required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    client = await getClient();

    await client.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        balance DECIMAL(15,2) DEFAULT 0.00,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    const existing = await client.query(`SELECT id FROM users WHERE email = ${esc(email)}`);
    if (existing.length > 0) {
      return new Response(JSON.stringify({ error: "Email already registered" }), {
        status: 409,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const hashedPassword = hashSync(password);
    const balance = initial_balance || 100000;

    await client.execute(
      `INSERT INTO users (name, email, password, balance) VALUES (${esc(name)}, ${esc(email)}, ${esc(hashedPassword)}, ${esc(balance)})`
    );

    return new Response(JSON.stringify({ message: "Registration successful" }), {
      status: 201,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Register error:", error);
    return new Response(JSON.stringify({ error: "Internal server error: " + error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } finally {
    if (client) await client.close();
  }
});
