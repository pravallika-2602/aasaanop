-- ==========================================
-- AASAANOP SUPABASE POSTGRESQL SCHEMA
-- ==========================================

-- Enable extensions if needed
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. DOCTORS TABLE
CREATE TABLE IF NOT EXISTS public.doctors (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    specialty TEXT NOT NULL,
    degree TEXT NOT NULL,
    experience INTEGER NOT NULL,
    photo TEXT,
    bio TEXT,
    mci_number TEXT,
    rating NUMERIC(2,1) DEFAULT 5.0,
    review_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. PRACTICE LOCATIONS TABLE
CREATE TABLE IF NOT EXISTS public.practice_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    doctor_id TEXT REFERENCES public.doctors(id) ON DELETE CASCADE,
    facility_name TEXT NOT NULL,
    address TEXT NOT NULL,
    map_link TEXT,
    fee INTEGER NOT NULL,
    timings TEXT NOT NULL,
    next_slot TEXT NOT NULL
);

-- 3. USER PROFILES TABLE (Linked with Supabase Auth)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY, -- References auth.users(id)
    phone TEXT UNIQUE NOT NULL,
    name TEXT,
    age TEXT,
    gender TEXT,
    language TEXT DEFAULT 'English',
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. REVIEWS TABLE
CREATE TABLE IF NOT EXISTS public.reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    doctor_id TEXT REFERENCES public.doctors(id) ON DELETE CASCADE,
    reviewer_name TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    date DATE DEFAULT current_date
);

-- 5. BOOKINGS TABLE (Patient Queue System)
CREATE TABLE IF NOT EXISTS public.bookings (
    id TEXT PRIMARY KEY, -- Unique ID (e.g. AAP-2026-9042)
    doctor_id TEXT REFERENCES public.doctors(id) ON DELETE SET NULL,
    doctor_name TEXT NOT NULL,
    facility_name TEXT NOT NULL,
    address TEXT NOT NULL,
    date TEXT NOT NULL,
    time_slot TEXT NOT NULL,
    patient_name TEXT NOT NULL,
    patient_phone TEXT NOT NULL,
    patient_age TEXT NOT NULL,
    patient_gender TEXT NOT NULL,
    reason TEXT,
    companion_selected BOOLEAN DEFAULT false,
    companion_fee INTEGER DEFAULT 0,
    consultation_fee INTEGER NOT NULL,
    platform_fee INTEGER NOT NULL, -- 4% Platform fee
    total_payable INTEGER NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('Waiting', 'In Consultation', 'Completed', 'No-Show', 'Cancelled')),
    token TEXT NOT NULL, -- Token prefix, e.g. M-01 or W-01
    is_walk_in BOOLEAN DEFAULT false,
    notes TEXT,
    soap_notes JSONB, -- Stores { subjective, objective, assessment, plan, medicines: [] }
    prescription_images TEXT[] DEFAULT '{}', -- Storage bucket URLs
    audio_url TEXT,
    follow_up_date TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 6. DIAGNOSTICS BOOKINGS
CREATE TABLE IF NOT EXISTS public.diagnostics (
    id TEXT PRIMARY KEY,
    patient_phone TEXT NOT NULL,
    lab_id TEXT NOT NULL,
    lab_name TEXT NOT NULL,
    tests JSONB NOT NULL, -- Array of selected tests [{ id, name, category, price }]
    date TEXT NOT NULL,
    slot TEXT NOT NULL,
    home_collection BOOLEAN DEFAULT false,
    test_fee INTEGER NOT NULL,
    platform_fee INTEGER NOT NULL,
    home_collection_fee INTEGER DEFAULT 0,
    total_payable INTEGER NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('Confirmed', 'Sample Collected', 'Report Uploaded', 'Cancelled')),
    report_url TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 7. MEDICINE ORDERS
CREATE TABLE IF NOT EXISTS public.medicine_orders (
    id TEXT PRIMARY KEY,
    patient_phone TEXT NOT NULL,
    medicines JSONB NOT NULL, -- Array of items [{ id, name, price, quantity }]
    delivery_method TEXT NOT NULL CHECK (delivery_method IN ('Standard', 'Drone')),
    medicine_total INTEGER NOT NULL,
    platform_fee INTEGER NOT NULL,
    delivery_fee INTEGER NOT NULL,
    total_payable INTEGER NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('Order Placed', 'Confirmed', 'Packed', 'Out for Delivery', 'Delivered', 'Drone Dispatched', 'In Flight')),
    pharmacy_name TEXT NOT NULL,
    date TEXT NOT NULL,
    prescription_image TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 8. CLINIC WALLET TRANSACTIONS
CREATE TABLE IF NOT EXISTS public.wallet_transactions (
    id TEXT PRIMARY KEY,
    doctor_id TEXT REFERENCES public.doctors(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('topup', 'message_fee', 'monthly_fee')),
    amount INTEGER NOT NULL,
    description TEXT NOT NULL,
    timestamp TIMESTAMPTZ DEFAULT now()
);

-- 9. WHATSAPP CONVERSATIONS (Support Escalations)
CREATE TABLE IF NOT EXISTS public.chat_conversations (
    patient_phone TEXT PRIMARY KEY,
    patient_name TEXT NOT NULL,
    is_escalated BOOLEAN DEFAULT false,
    last_message_time TEXT NOT NULL,
    unread_count INTEGER DEFAULT 0
);

-- 10. CHAT MESSAGES
CREATE TABLE IF NOT EXISTS public.chat_messages (
    id TEXT PRIMARY KEY,
    patient_phone TEXT REFERENCES public.chat_conversations(patient_phone) ON DELETE CASCADE,
    patient_name TEXT NOT NULL,
    sender TEXT NOT NULL CHECK (sender IN ('patient', 'system', 'bot', 'human')),
    text TEXT NOT NULL,
    timestamp TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable Real-Time Publications for Instant Client Syncing
ALTER TABLE public.bookings REPLICA IDENTITY FULL;
ALTER TABLE public.chat_conversations REPLICA IDENTITY FULL;
ALTER TABLE public.chat_messages REPLICA IDENTITY FULL;

BEGIN;
  -- Add tables to real-time replication
  CREATE PUBLICATION supabase_realtime FOR ALL TABLES;
EXCEPTION
  WHEN duplicate_object THEN
    NULL; -- Already exists, ignore
END;

-- ==========================================
-- SEED DATA MIGRATION FOR TESTING
-- ==========================================

-- Seed Doctors
INSERT INTO public.doctors (id, name, specialty, degree, experience, photo, bio, mci_number, rating, review_count)
VALUES 
('doc-1', 'Dr. Rajesh Verma', 'Cardiologist', 'MBBS, MD (Cardiology)', 15, 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?q=80&w=250&auto=format&fit=crop', 'Dr. Rajesh Verma is a leading cardiologist in Udaipur with over 15 years of experience. He specializes in preventative cardiology, hypertension management, and non-invasive cardiac scans.', 'MCI-14392', 4.8, 3),
('doc-2', 'Dr. Sunita Sharma', 'Pediatrician', 'MBBS, DCH (Pediatrics)', 10, 'https://images.unsplash.com/photo-1594824813573-246434de83fb?q=80&w=250&auto=format&fit=crop', 'Dr. Sunita Sharma has been practicing pediatrics for a decade. She is highly praised by parents for her gentle approach to infant care, immunizations, and pediatric allergy treatment.', 'MCI-22049', 4.9, 2)
ON CONFLICT (id) DO NOTHING;

-- Seed Practice Locations
INSERT INTO public.practice_locations (doctor_id, facility_name, address, fee, timings, next_slot)
VALUES 
('doc-1', 'Care Clinic, Udaipur', '12, Shastri Circle, Opposite City Bank, Udaipur', 500, 'OPD: 10:00 AM - 01:00 PM (Mon-Sat)', 'Today 10:30 AM'),
('doc-1', 'Udaipur City Hospital', 'Sector 5, Hiran Magri, Udaipur', 600, 'OPD: 02:30 PM - 05:00 PM (Mon-Fri)', 'Today 03:00 PM'),
('doc-2', 'Healing Touch Clinic', '42, Residency Road, Near Sardarpura, Udaipur', 400, 'OPD: 09:30 AM - 12:30 PM (Mon-Sat)', 'Today 11:30 AM');

-- Seed Reviews
INSERT INTO public.reviews (doctor_id, reviewer_name, rating, comment)
VALUES
('doc-1', 'Ramesh K.', 5, 'Excellent diagnostic experience. Dr. Verma spent time explaining my reports clearly.'),
('doc-1', 'Sanjay P.', 4, 'Good clinical support. Long queue waiting, but care quality is premium.'),
('doc-1', 'Anil S.', 5, 'The companion helped me navigate the hospital OPD and diagnostic center easily!'),
('doc-2', 'Pooja G.', 5, 'Best pediatrician in Udaipur. My baby was very comfortable during checkup.'),
('doc-2', 'Vikram R.', 5, 'Highly recommended for seasonal child health guidance.');

-- Seed Wallet Ledgers
INSERT INTO public.wallet_transactions (id, doctor_id, type, amount, description)
VALUES 
('t-1', 'doc-1', 'topup', 1500, 'Initial Setup'),
('t-2', 'doc-1', 'monthly_fee', -300, 'WhatsApp Business Number Subscription Fee (May)'),
('t-3', 'doc-2', 'topup', 1100, 'Initial Setup'),
('t-4', 'doc-2', 'monthly_fee', -300, 'WhatsApp Business Number Subscription Fee (May)')
ON CONFLICT (id) DO NOTHING;

-- Seed a completed patient booking (Ramesh Kumar - Stage 1 Hypertension checkup)
INSERT INTO public.bookings (id, doctor_id, doctor_name, facility_name, address, date, time_slot, patient_name, patient_phone, patient_age, patient_gender, reason, companion_selected, companion_fee, consultation_fee, platform_fee, total_payable, status, token, is_walk_in, soap_notes, prescription_images)
VALUES 
(
  'AAP-2026-9042', 
  'doc-1', 
  'Dr. Rajesh Verma', 
  'Care Clinic, Udaipur', 
  '12, Shastri Circle, Opposite City Bank, Udaipur', 
  '2026-05-10', 
  '10:00 AM', 
  'Ramesh Kumar', 
  '9876543210', 
  '42', 
  'Male', 
  'Hypertension checkup', 
  false, 
  0, 
  500, 
  20, 
  520, 
  'Completed', 
  'M-01', 
  false,
  '{"subjective": "Patient reports occasional headache and tiredness. Self-monitored BP has been averaging 145/90.", "objective": "Sitting BP: 142/92 mmHg. Heart sounds normal.", "assessment": "Stage 1 Hypertension", "plan": "Recommended low salt diet. Re-check in 2 weeks.", "medicines": ["Aspirin 75mg (1 daily)", "Atorvastatin 10mg (1 daily)"]}'::jsonb,
  ARRAY['https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?q=80&w=400&auto=format&fit=crop']
)
ON CONFLICT (id) DO NOTHING;

-- Seed Initial Chat threads
INSERT INTO public.chat_conversations (patient_phone, patient_name, is_escalated, last_message_time, unread_count)
VALUES 
('9876543210', 'Ramesh Kumar', false, '14:30', 0)
ON CONFLICT (patient_phone) DO NOTHING;

INSERT INTO public.chat_messages (id, patient_phone, patient_name, sender, text, timestamp)
VALUES 
('m-seed-1', '9876543210', 'Ramesh Kumar', 'bot', 'Welcome to AasaanOp Sehat Suvidha! 🏥\nYour registration is verified. Any booking updates will appear in this thread instantly.', '14:30')
ON CONFLICT (id) DO NOTHING;
