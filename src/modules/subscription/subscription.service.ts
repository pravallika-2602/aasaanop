import { supabase } from "@/lib/supabase/client";

export const subscriptionService = {
    async getCurrentSubscription(entityId: string, entityType: 'hospital' | 'clinic') {
        const table = entityType === 'hospital' ? 'hospital_subscriptions' : 'clinic_subscriptions';
        const { data, error } = await supabase
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .from(table as any)
            .select('*')
            .eq(entityType === 'hospital' ? 'hospital_id' : 'clinic_id', entityId)
            .eq('status', 'active')
            .maybeSingle();
        if (error) throw error;
        return data;
    },

    async getHospitalSubscription(hospitalId: string) {
        return supabase
            .from('hospital_subscriptions')
            .select('*')
            .eq('hospital_id', hospitalId)
            .single();
    },

    async getHospitalBillingHistory(hospitalId: string) {
        return supabase
            .from('hospital_billing_history')
            .select('*')
            .eq('hospital_id', hospitalId)
            .order('created_at', { ascending: false });
    },

    async updateAutoRenew(id: string, autoRenew: boolean) {
        return supabase
            .from('hospital_subscriptions')
            .update({ auto_renew: autoRenew })
            .eq('id', id);
    },

    async upgrade(planId: string) {
        const { data, error } = await supabase.functions.invoke('enforce-subscriptions', {
            body: { action: 'upgrade', planId }
        });
        if (error || !data?.success) throw new Error(data?.error || "Upgrade failed");
        return data;
    }
};
