import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { SmtpClient } from "https://deno.land/x/smtp@v0.7.0/mod.ts";

const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
    if (req.method === "OPTIONS") {
        return new Response("ok", { headers: corsHeaders });
    }

    try {
        const { to, subject, html, text } = await req.json();

        if (!to || !subject) {
            throw new Error("Missing recipient or subject");
        }

        const host = Deno.env.get("SMTP_HOST") || "smtp.zoho.in";
        const port = parseInt(Deno.env.get("SMTP_PORT") || "465");
        const user = Deno.env.get("SMTP_USER");
        const password = Deno.env.get("SMTP_PASS");

        if (!user || !password) {
            throw new Error("SMTP credentials not configured. Set SMTP_USER and SMTP_PASS as Supabase secrets.");
        }

        const client = new SmtpClient();

        await client.connectTLS({
            hostname: host,
            port: port,
            username: user,
            password: password,
        });

        await client.send({
            from: user,
            to: to,
            subject: subject,
            content: text || html.replace(/<[^>]*>?/gm, ''),
            html: html,
        });

        await client.close();

        return new Response(
            JSON.stringify({ success: true, message: "Email dispatched successfully" }),
            { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );

    } catch (err: any) {
        return new Response(
            JSON.stringify({ error: err.message || "Email dispatch failed" }),
            { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }
});
