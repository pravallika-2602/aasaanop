import { supabase } from "@/lib/supabase/client";

export const commissionService = {
    async getRevenueLogs(entityId: string) {
        const { data, error } = await supabase
            .from('revenue_logs')
            .select('*')
            .eq('entity_id', entityId)
            .order('created_at', { ascending: false });
        if (error) throw error;
        return data || [];
    },

    async getMonthlySettlements(entityId: string) {
        const { data, error } = await supabase
            .from('payout_logs')
            .select('*')
            .eq('entity_id', entityId)
            .order('period_year', { ascending: false })
            .order('period_month', { ascending: false });
        if (error) throw error;
        return data || [];
    }
};
