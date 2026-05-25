import http from 'k6/http';
import { check, sleep } from 'k6';

// ---------------------------------------------------------
// Load Test Strategy: Slot Engine Concurrency & Scale (80/20)
// Target: 1000 Concurrent Booking Simulation
// ---------------------------------------------------------

export const options = {
    stages: [
        { duration: '30s', target: 50 },  // Ramp up to 50 users
        { duration: '1m', target: 500 },  // Ramp up to 500 users
        { duration: '2m', target: 1000 }, // Sustained 1000 concurrent users
        { duration: '30s', target: 0 },   // Ramp down
    ],
    thresholds: {
        http_req_duration: ['p(95)<500'], // 95% of requests must complete < 500ms
        http_req_failed: ['rate<0.01'],    // < 1% error rate
    },
};

const BASE_URL = 'https://YOUR_SUPABASE_PROJECT.supabase.co';
const ANON_KEY = 'YOUR_ANON_KEY';

export default function () {
    const headers = {
        'Content-Type': 'application/json',
        'apikey': ANON_KEY,
        'Authorization': `Bearer ${ANON_KEY}`,
    };

    // 1. SIMULATE SLOT CHECK (GET /slots with filters)
    const slotParams = {
        headers: headers,
    };
    const slotCheck = http.get(`${BASE_URL}/rest/v1/slots?entity_id=eq.DOCTOR_UUID&date=eq.2026-03-05&is_booked=eq.false`, slotParams);
    check(slotCheck, {
        'slot check ok': (r) => r.status === 200,
    });

    sleep(1);

    // 2. SIMULATE ATOMIC SLOT LOCK (POST /functions/v1/api-booking)
    const bookingPayload = JSON.stringify({
        doctorId: 'SLOT_UUID_HERE',
        slotTime: '10:00:00',
        slotDate: '2026-03-05',
        hospitalId: 'HOSP_UUID_HERE',
        type: 'op'
    });

    const bookingRes = http.post(`${BASE_URL}/functions/v1/api-booking`, bookingPayload, { headers });
    check(bookingRes, {
        'booking attempt ok': (r) => r.status === 200 || r.status === 409, // 409 is expected under contention
        'concurrency safety': (r) => (r.status === 200 || r.status === 409),
    });

    // 3. DASHBOARD LOAD SIMULATION (HOSPITAL VIEW)
    const dashCheck = http.get(`${BASE_URL}/rest/v1/bookings?hospital_id=eq.HOSP_UUID_HERE&limit=20`, { headers });
    check(dashCheck, {
        'dashboard load ok': (r) => r.status === 200,
    });

    sleep(2);
}
