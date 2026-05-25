-- ===================================================
-- AASAANOP - Scalable Tenant Membership Model
-- Implementation of YC-style Multi-Tenancy
-- ===================================================

-- 1. UNIFIED USERS TABLE
-- This acts as the central profile for all humans in the system
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    phone TEXT UNIQUE NOT NULL,
    full_name TEXT,
    avatar_url TEXT,
    role TEXT NOT NULL DEFAULT 'patient', -- 'patient', 'doctor', 'staff', 'admin'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 2. UNIFIED TENANTS TABLE
-- Unifies Hospitals, Clinics, and Diagnostic Centers
CREATE TABLE IF NOT EXISTS public.tenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('hospital', 'clinic', 'diagnostic')),
    city TEXT,
    is_active BOOLEAN DEFAULT true,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 3. MEMBERSHIPS (The Glue)
-- Connects users to one or more tenants
CREATE TABLE IF NOT EXISTS public.memberships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    role TEXT NOT NULL, -- 'admin', 'doctor', 'receptionist', 'manager'
    is_primary BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE(user_id, tenant_id)
);

-- 4. LINK EXISTING DATA (Migration Logic)
-- a. Migrate existing Hospitals to Tenants
INSERT INTO public.tenants (id, name, type, city, is_active)
SELECT id, name, 'hospital', (SELECT name FROM public.cities WHERE id = city_id), is_active
FROM public.hospitals
ON CONFLICT (id) DO NOTHING;

-- b. Migrate existing Clinics to Tenants
INSERT INTO public.tenants (id, name, type, city, is_active)
SELECT id, name, 'clinic', (SELECT name FROM public.cities WHERE id = city_id), is_active
FROM public.clinics
ON CONFLICT (id) DO NOTHING;

-- c. Create memberships for existing doctors
-- (Note: This assumes we eventually sync auth.users to profiles)

-- 5. UPDATE CORE TABLES WITH tenant_id
-- We add tenant_id to bookings and other shared assets for faster RLS
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES public.tenants(id);
UPDATE public.bookings SET tenant_id = hospital_id WHERE tenant_id IS NULL;

-- 6. RLS POLICIES (Tenant Isolation)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memberships ENABLE ROW LEVEL SECURITY;

-- Profiles: View own or by tenant membership
CREATE POLICY "Users can view their own profile" ON public.profiles
    FOR SELECT USING (auth.uid() = id);

-- Memberships: View members of your own tenants
CREATE POLICY "Users can view members of their own tenants" ON public.memberships
    FOR SELECT USING (
        tenant_id IN (SELECT tenant_id FROM public.memberships WHERE user_id = auth.uid())
        OR is_platform_admin()
    );

-- Tenants: Public can view active, members can manage
CREATE POLICY "Public can view active tenants" ON public.tenants
    FOR SELECT USING (is_active = true);

-- 7. SCALABLE SHARED DATA POLICIES
-- Bookings isolation via membership
DROP POLICY IF EXISTS "Hospital admins can view hospital bookings" ON public.bookings;
CREATE POLICY "Tenant members can view tenant bookings" ON public.bookings
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM public.memberships WHERE user_id = auth.uid() AND tenant_id = bookings.tenant_id)
        OR is_platform_admin()
        OR patient_id = auth.uid()
    );

-- Medical Reports isolation via membership
DROP POLICY IF EXISTS "Hospital Admin view tenant medical reports" ON public.medical_reports;
CREATE POLICY "Tenant members can view tenant medical reports" ON public.medical_reports
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.memberships m 
            JOIN public.bookings b ON b.tenant_id = m.tenant_id
            WHERE m.user_id = auth.uid() AND b.id = booking_id
        )
        OR is_platform_admin()
        OR patient_id = auth.uid()
    );

-- 8. HELPER FUNCTION: Get Active Tenant from JWT
-- This makes RLS extremely fast when tenant_id is in JWT
CREATE OR REPLACE FUNCTION public.get_auth_tenant_id() RETURNS UUID AS $$
  SELECT (auth.jwt() -> 'user_metadata' ->> 'tenant_id')::uuid;
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;
