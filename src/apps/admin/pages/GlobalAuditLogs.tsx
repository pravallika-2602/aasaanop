import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { adminService } from "@/modules/admin/admin.service";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { useToast } from "@/shared/hooks/use-toast";
import { ShieldAlert, RefreshCw, Key, ArrowRight, UserCog, ArchiveRestore, Globe } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface AuditLog {
    id: string;
    actor_id: string | null;
    action: string;
    target_type: string;
    target_id: string;
    old_value: unknown;
    new_value: unknown;
    ip_address: string | null;
    created_at: string;
    profiles?: { full_name: string }; // Assuming profiles might exist, but using actor_id for now
}

export default function GlobalAuditLogs() {
    const [logs, setLogs] = useState<AuditLog[]>([]);
    const [loading, setLoading] = useState(true);
    const { toast } = useToast();

    const fetchLogs = useCallback(async () => {
        setLoading(true);
        try {
            const { data, error } = await adminService.getAuditLogs();

            if (error) throw error;
            setLogs((data as AuditLog[]) || []);

        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Error fetching logs";
            toast({ title: "Error fetching logs", description: message, variant: "destructive" });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        void fetchLogs();
    }, [fetchLogs]);

    const getActionIcon = (action: string) => {
        const type = action.toLowerCase();
        if (type.includes('login') || type.includes('auth')) return <Key className="w-4 h-4 text-green-500" />;
        if (type.includes('refund') || type.includes('financial') || type.includes('wallet')) return <ArchiveRestore className="w-4 h-4 text-amber-500" />;
        if (type.includes('update') || type.includes('suspend') || type.includes('enforcement')) return <UserCog className="w-4 h-4 text-blue-500" />;
        return <ShieldAlert className="w-4 h-4 text-slate-500" />;
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">Global Audit Trail</h1>
                    <p className="text-sm text-slate-500">Immutable chronological record of critical system mutations.</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={fetchLogs} disabled={loading} className="gap-2">
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                        Refresh
                    </Button>
                </div>
            </div>

            <Card className="border-slate-200 shadow-sm overflow-hidden">
                <CardHeader className="pb-3 border-b border-slate-100 bg-slate-50/50">
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle className="text-base flex items-center gap-2">
                                <ShieldAlert className="w-4 h-4 text-slate-700" /> Administrative & System Events
                            </CardTitle>
                            <CardDescription>Read-only for Platform Security Administrators</CardDescription>
                        </div>
                        <Badge variant="outline" className="bg-white">100 Most Recent</Badge>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader className="bg-white">
                            <TableRow className="hover:bg-transparent">
                                <TableHead className="w-[180px]">Timestamp</TableHead>
                                <TableHead>Action</TableHead>
                                <TableHead>Target Entity</TableHead>
                                <TableHead>Executor</TableHead>
                                <TableHead className="text-right">Intelligence</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {logs.length === 0 && !loading && (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center text-slate-500 py-20">
                                        <div className="flex flex-col items-center gap-2">
                                            <ArchiveRestore className="w-10 h-10 text-slate-200" />
                                            <p>No recorded system events found.</p>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            )}
                            {logs.map((log) => (
                                <TableRow key={log.id} className="group transition-colors">
                                    <TableCell className="align-top">
                                        <div className="font-mono text-[11px] font-bold text-slate-900">
                                            {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                        </div>
                                        <div className="text-[10px] text-slate-500 font-medium">
                                            {formatDistanceToNow(new Date(log.created_at), { addSuffix: true })}
                                        </div>
                                    </TableCell>
                                    <TableCell className="align-top">
                                        <div className="flex items-center gap-2">
                                            {getActionIcon(log.action)}
                                            <span className="text-xs font-bold text-slate-700 tracking-tight">
                                                {log.action.replace(/_/g, ' ')}
                                            </span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="align-top">
                                        <div className="space-y-1">
                                            <Badge variant="outline" className="rounded-sm font-mono text-[10px] bg-slate-50 text-slate-600 px-1 border-slate-200 uppercase">
                                                {log.target_type}
                                            </Badge>
                                            <div className="text-[10px] text-slate-400 font-mono truncate max-w-[120px]">
                                                {log.target_id}
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell className="align-top">
                                        <div className="text-xs font-semibold text-slate-700">
                                            {log.actor_id ? log.actor_id.slice(0, 8) : 'SYSTEM'}
                                        </div>
                                        {log.ip_address && (
                                            <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-1">
                                                <Globe className="w-3 h-3 text-slate-300" />
                                                {log.ip_address}
                                            </div>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-right align-top">
                                        {log.new_value ? (
                                            <div className="flex flex-col items-end gap-1">
                                                <div className="bg-slate-900 text-white rounded p-1.5 text-[9px] font-mono leading-tight text-left max-w-[200px] overflow-hidden whitespace-pre-wrap">
                                                    {JSON.stringify(log.new_value, null, 2)}
                                                </div>
                                                {log.old_value && (
                                                    <div className="text-[9px] text-slate-400 font-mono flex items-center gap-1">
                                                        <ArrowRight className="w-2.5 h-2.5" /> Shift from legacy state
                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            <span className="text-[10px] text-slate-400 italic">No metadata logged</span>
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
