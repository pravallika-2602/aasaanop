import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

// Use a real number for testing if you want, or just check API response
const TEST_PHONE = "9640922881"; // User's likely number or a test one

async function testMsg91() {
    const authKey = Deno.env.get("MSG91_AUTH_KEY");
    const templateId = Deno.env.get("MSG91_TEMPLATE_ID");

    console.log("Testing MSG91 with Template ID:", templateId);

    const msg91Payload = {
        template_id: templateId,
        mobile: `91${TEST_PHONE}`,
        otp_length: 6,
        otp_expiry: 2,
        var1: "123456" // Generic variable test
    };

    const res = await fetch("https://control.msg91.com/api/v5/otp", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "authkey": authKey!
        },
        body: JSON.stringify(msg91Payload)
    });

    const data = await res.json();
    console.log("MSG91 Response:", JSON.stringify(data, null, 2));
}

testMsg91();
