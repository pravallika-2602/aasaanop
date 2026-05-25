// DUMMY CHANGE: This comment is for a test commit.
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

async function sed() {
    const env = fs.readFileSync('.env', 'utf8');
    const url = env.match(/VITE_SUPABASE_URL\s*=\s*["']?(.*?)["']?(\r?\n|$)/)?.[1]?.trim();
    const key = env.match(/SUPABASE_SERVICE_ROLE_KEY\s*=\s*["']?(.*?)["']?(\r?\n|$)/)?.[1]?.trim();

    if (!url || !key) {
        console.error("Missing URL or Key");
        process.exit(1);
    }

    const supabase = createClient(url, key);

    console.log("Seeding Vizag Data...");

    // 1. Create/Update City
    const { data: city, error: cityError } = await supabase.from('cities').upsert({
        id: '77777777-7777-7777-7777-777777777777',
        name: 'Visakhapatnam',
        state: 'Andhra Pradesh',
        is_active: true
    }).select().single();

    if (cityError) console.error("City error:", cityError);
    else console.log("City seeded.");

    // 2. Create Hospital
    const { data: hospital, error: hospitalError } = await supabase.from('hospitals').upsert({
        id: '88888888-8888-8888-8888-888888888888',
        city_id: '77777777-7777-7777-7777-777777777777',
        name: 'Care Hospitals, Vizag',
        address: 'Maharani Peta, Zilla Parishad Junction, Visakhapatnam, AP 530002',
        specialties: ['Cardiology', 'Neurology', 'Orthopedics', 'Pediatrics'],
        rating: 4.5,
        is_active: true
    }).select().single();

    if (hospitalError) console.error("Hospital error:", hospitalError);
    else console.log("Hospital seeded.");

    // 3. Admin Account
    const { error: adminError } = await supabase.from('admin_accounts').upsert({
        email: 'vizag.care@aasaanop.in',
        role: 'hospital_admin',
        hospital_id: '88888888-8888-8888-8888-888888888888',
        is_active: true
    }, { onConflict: 'email' });

    if (adminError) console.error("Admin Account error:", adminError);
    else console.log("Admin Account seeded.");

    // 4. Doctors
    const doctors = [
        {
            id: '11111111-1111-1111-1111-111111111111',
            hospital_id: '88888888-8888-8888-8888-888888888888', // Backwards compatibility if needed
            city_id: '77777777-7777-7777-7777-777777777777',
            name: 'Dr. Ravichandran Teja',
            specialty: 'Cardiologist',
            experience_years: 15,
            rating: 4.9,
            consultation_fee: 800,
            is_active: true,
            bio: 'Experienced cardiologist with 15+ years in interventional cardiology.'
        },
        {
            id: '22222222-2222-2222-2222-222222222222',
            hospital_id: '88888888-8888-8888-8888-888888888888',
            city_id: '77777777-7777-7777-7777-777777777777',
            name: 'Dr. Srilatha Varma',
            specialty: 'Pediatrician',
            experience_years: 8,
            rating: 4.7,
            consultation_fee: 500,
            is_active: true,
            bio: 'Specialist in child health and vaccinations.'
        }
    ];

    const { error: docError } = await supabase.from('doctors').upsert(doctors);
    if (docError) console.error("Doctor error:", docError);
    else console.log("Doctors seeded.");

    // 5. Map to Hospital (Junction)
    const mappings = [
        { hospital_id: '88888888-8888-8888-8888-888888888888', doctor_id: '11111111-1111-1111-1111-111111111111', is_active: true },
        { hospital_id: '88888888-8888-8888-8888-888888888888', doctor_id: '22222222-2222-2222-2222-222222222222', is_active: true }
    ];

    const { error: mapError } = await supabase.from('hospital_doctors').upsert(mappings, { onConflict: 'hospital_id, doctor_id' });
    if (mapError) console.error("Mapping error:", mapError);
    else console.log("Hospital mappings seeded.");

    // 6. Slot Templates
    const templates = [];
    // Ravi: Mon-Sat (1-6)
    for (let day = 1; day <= 6; day++) {
        templates.push({
            hospital_id: '88888888-8888-8888-8888-888888888888',
            doctor_id: '11111111-1111-1111-1111-111111111111',
            day_of_week: day,
            start_time: '09:00',
            end_time: '13:00',
            duration_minutes: 15,
            max_patients: 20
        });
    }
    // Srilatha: Mon-Fri (1-5)
    for (let day = 1; day <= 5; day++) {
        templates.push({
            hospital_id: '88888888-8888-8888-8888-888888888888',
            doctor_id: '22222222-2222-2222-2222-222222222222',
            day_of_week: day,
            start_time: '16:00',
            end_time: '19:00',
            duration_minutes: 20,
            max_patients: 15
        });
    }

    const { error: slotError } = await supabase.from('doctor_slot_templates').upsert(templates);
    if (slotError) console.error("Slot template error:", slotError);
    else console.log("Slot templates seeded.");

    console.log("\nSEEDING COMPLETE.");
    console.log("Hospital Admin Email: vizag.care@aasaanop.in");
    console.log("Login via /hospital/login");
}

sed();
