-- ===================================================
-- AASAANOP Wave 5: Advanced Analytics & Predictions
-- ===================================================

-- 1. VIEW: HOSPITAL REVENUE ANALYTICS (Real-time rollup)
CREATE OR REPLACE VIEW public.v_hospital_performance AS
SELECT 
    h.id AS hospital_id,
    h.name AS hospital_name,
    COUNT(b.id) AS total_bookings,
    SUM(CASE WHEN b.status = 'confirmed' THEN b.amount ELSE 0 END) AS gross_revenue,
    SUM(CASE WHEN b.status = 'cancelled' THEN 1 ELSE 0 END)::FLOAT / NULLIF(COUNT(b.id), 0) AS cancellation_rate,
    AVG(r.rating) AS avg_rating
FROM public.hospitals h
LEFT JOIN public.bookings b ON h.id = b.hospital_id
LEFT JOIN public.reviews r ON h.id = r.hospital_id
GROUP BY h.id, h.name;

-- 2. VIEW: REVENUE TRENDS (3-Month Rolling Average Window)
-- This facilitates the user requested 3-month moving average prediction
CREATE OR REPLACE VIEW public.v_revenue_trends AS
WITH monthly_stats AS (
    SELECT 
        hospital_id,
        date_trunc('month', created_at) AS month,
        SUM(amount) AS monthly_revenue,
        COUNT(id) AS monthly_bookings
    FROM public.bookings
    WHERE status = 'confirmed'
    GROUP BY 1, 2
)
SELECT 
    hospital_id,
    month,
    monthly_revenue,
    monthly_bookings,
    AVG(monthly_revenue) OVER (
        PARTITION BY hospital_id 
        ORDER BY month 
        ROWS BETWEEN 2 PRECEDING AND CURRENT ROW -- 3-Month Moving Average
    ) AS rolling_avg_revenue
FROM monthly_stats;

-- 3. ANALYTICS FUNCTION: FORECASTING SIMPLE TREND (Linear Projection)
-- Returns predicted next month revenue based on last 3 months
CREATE OR REPLACE FUNCTION public.forecast_next_month_revenue(p_hospital_id UUID)
RETURNS NUMERIC AS $$
DECLARE
    v_last_revenue NUMERIC;
    v_prev_revenue NUMERIC;
    v_growth_rate NUMERIC;
BEGIN
    -- 1. Simple Linear Growth Logic: (ThisMonth - PrevMonth) / PrevMonth
    SELECT monthly_revenue INTO v_last_revenue FROM public.v_revenue_trends 
    WHERE hospital_id = p_hospital_id ORDER BY month DESC LIMIT 1;
    
    SELECT monthly_revenue INTO v_prev_revenue FROM public.v_revenue_trends 
    WHERE hospital_id = p_hospital_id ORDER BY month DESC LIMIT 1 OFFSET 1;
    
    IF v_prev_revenue IS NULL OR v_prev_revenue = 0 THEN
        RETURN v_last_revenue; 
    END IF;

    v_growth_rate := (v_last_revenue - v_prev_revenue) / v_prev_revenue;
    
    RETURN v_last_revenue * (1 + v_growth_rate); -- Projected revenue
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. VIEW: ADMIN GLOBAL HEATMAP (Aggregation for growth centers)
CREATE OR REPLACE VIEW public.v_admin_city_heatmap AS
SELECT 
    c.name AS city_name,
    c.state AS state_name,
    COUNT(b.id) AS booking_volume,
    SUM(b.amount) AS total_city_revenue,
    COUNT(DISTINCT b.hospital_id) AS active_hospitals
FROM public.cities c
JOIN public.hospitals h ON c.id = h.city_id
JOIN public.bookings b ON h.id = b.hospital_id
WHERE b.status = 'confirmed'
GROUP BY 1, 2;
