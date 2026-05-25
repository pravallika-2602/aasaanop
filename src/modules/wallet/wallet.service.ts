import { supabase } from "@/lib/supabase/client";

export type EntityType = 'hospital' | 'clinic';

export const walletService = {
    async getBalance(entityId: string, entityType: EntityType) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return (supabase.from('wallets' as any) as any)
            .select('balance')
            .eq('entity_id', entityId)
            .eq('entity_type', entityType)
            .maybeSingle();
    },

    async getTransactions(entityId: string, entityType: EntityType) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return (supabase.from('wallet_transactions' as any) as any)
            .select('*, wallets!inner(entity_id)')
            .eq('wallets.entity_id', entityId)
            .eq('wallets.entity_type', entityType)
            .order('created_at', { ascending: false });
    },

    async initiateRecharge(entityId: string, entityType: EntityType, amount: number) {
        const { data, error } = await supabase.functions.invoke('api-recharge', {
            body: {
                entity_id: entityId,
                entity_type: entityType,
                amount,
                type: 'wallet_recharge'
            }
        });
        if (error) throw error;
        return data;
    },

    async initiateSaaSPayment(entityId: string, entityType: EntityType, planId: string, amount: number) {
        const { data, error } = await supabase.functions.invoke('api-recharge', {
            body: {
                entity_id: entityId,
                entity_type: entityType,
                amount,
                plan_id: planId,
                type: 'saas_subscription'
            }
        });
        if (error) throw error;
        return data;
    }
};
