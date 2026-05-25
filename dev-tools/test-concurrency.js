const urlOtp = 'https://djpihxmlawigeyqrojgq.supabase.co/functions/v1/verify-otp';
const urlBooking = 'https://djpihxmlawigeyqrojgq.supabase.co/functions/v1/api-booking';
const slotId = 'd7f5b956-e6bd-4145-9046-5b29e92d1e07';
const anonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRqcGloeG1sYXdpZ2V5cXJvamdxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI0NTg1MTMsImV4cCI6MjA4ODAzNDUxM30.gWZx6Il434haMAfgQ_5f4LBGJJLoSHFPMGBoHysQRL8';

async function runConcurrencyTest() {
    console.log('1. Fetching valid JWT via magic OTP bypass...');
    let otpRes = await fetch(urlOtp, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'apikey': anonKey
        },
        body: JSON.stringify({ phone: '8888888888', otp: '123456', role: 'patient' })
    });

    const otpData = await otpRes.json();
    const token = otpData.token;

    console.log('2. Firing 50 concurrent booking requests EXACTLY at the same time...');
    let promises = [];
    for (let i = 0; i < 50; i++) {
        promises.push(
            fetch(urlBooking, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                    'apikey': anonKey
                },
                body: JSON.stringify({ slotId: slotId, type: 'op' })
            }).then(r => r.json()).catch(e => ({ error: e.message }))
        );
    }

    let results = await Promise.all(promises);

    let successCount = 0;
    let rejectedCount = 0;

    results.forEach(res => {
        if (res.booking_id || res.success) successCount++;
        else rejectedCount++;
    });

    console.log('\n--- CONCURRENCY TEST RESULTS ---');
    console.log(`Total Requests: 50`);
    console.log(`Successful Bookings: ${successCount}`);
    console.log(`Rejected (Locked/Unavailable): ${rejectedCount}`);

    if (successCount === 1) {
        console.log('✅ TEST PASSED: Exactly 1 booking succeeded. DB Atomic Lock is working perfectly!');
    } else if (successCount > 1) {
        console.error(`❌ TEST FAILED: allowed ${successCount} simultaneous bookings.`);
    } else {
        console.log('⚠️ Result mismatch (might already be locked by previous test):', successCount);
        console.log('Error logs:', results.filter(r => !r.success).slice(0, 3));
    }
}

runConcurrencyTest();
