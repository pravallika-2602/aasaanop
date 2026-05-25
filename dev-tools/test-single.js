const urlOtp = 'https://djpihxmlawigeyqrojgq.supabase.co/functions/v1/verify-otp';
const urlBooking = 'https://djpihxmlawigeyqrojgq.supabase.co/functions/v1/api-booking';
const slotId = 'd7f5b956-e6bd-4145-9046-5b29e92d1e07'; // Using the slot we verified is empty
const anonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRqcGloeG1sYXdpZ2V5cXJvamdxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI0NTg1MTMsImV4cCI6MjA4ODAzNDUxM30.gWZx6Il434haMAfgQ_5f4LBGJJLoSHFPMGBoHysQRL8';

async function testSingle() {
    console.log('1. Fetching valid JWT...');
    let otpRes = await fetch(urlOtp, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'apikey': anonKey },
        body: JSON.stringify({ phone: '8888888888', otp: '123456', role: 'patient' })
    });

    const otpData = await otpRes.json();
    const token = otpData.token;

    console.log('2. Firing 1 booking requests...');
    let r = await fetch(urlBooking, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}`, 'apikey': anonKey },
        body: JSON.stringify({ slotId: slotId, type: 'op' })
    });
    console.log(await r.json());
}

testSingle();
