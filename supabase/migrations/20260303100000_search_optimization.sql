-- Search Optimization with Full Text Search (FTS)
-- Handles typos and prefix matching for doctors and hospitals

-- 1. Add search_vector to doctors
ALTER TABLE public.doctors ADD COLUMN IF NOT EXISTS search_vector tsvector;
CREATE INDEX IF NOT EXISTS idx_doctors_search ON public.doctors USING gin(search_vector);

-- 2. Add search_vector to hospitals
ALTER TABLE public.hospitals ADD COLUMN IF NOT EXISTS search_vector tsvector;
CREATE INDEX IF NOT EXISTS idx_hospitals_search ON public.hospitals USING gin(search_vector);

-- 3. Trigger function to update search_vector
CREATE OR REPLACE FUNCTION public.update_search_vector()
RETURNS trigger AS $$
BEGIN
  IF TG_TABLE_NAME = 'doctors' THEN
    NEW.search_vector := 
      setweight(to_tsvector('english', coalesce(NEW.name, '')), 'A') ||
      setweight(to_tsvector('english', coalesce(NEW.specialty, '')), 'B');
  ELSIF TG_TABLE_NAME = 'hospitals' THEN
    NEW.search_vector := 
      setweight(to_tsvector('english', coalesce(NEW.name, '')), 'A') ||
      setweight(to_tsvector('english', coalesce(NEW.address, '')), 'B');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 4. Attach triggers
DROP TRIGGER IF EXISTS tr_doctors_search ON public.doctors;
CREATE TRIGGER tr_doctors_search BEFORE INSERT OR UPDATE ON public.doctors
FOR EACH ROW EXECUTE FUNCTION public.update_search_vector();

DROP TRIGGER IF EXISTS tr_hospitals_search ON public.hospitals;
CREATE TRIGGER tr_hospitals_search BEFORE INSERT OR UPDATE ON public.hospitals
FOR EACH ROW EXECUTE FUNCTION public.update_search_vector();

-- 5. Backfill existing data
UPDATE public.doctors SET name = name;
UPDATE public.hospitals SET name = name;
