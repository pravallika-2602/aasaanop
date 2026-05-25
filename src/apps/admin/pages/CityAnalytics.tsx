import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { Badge } from "@/shared/components/ui/badge";
import {
    Map as MapIcon,
    TrendingUp,
    Building2,
    Activity,
    ArrowUpRight,
    ArrowDownRight
} from "lucide-react";

import { adminService } from "@/modules/admin/admin.service";

interface CityStat {
    city_name: string;
    state_name: string;
    booking_volume: number;
    total_city_revenue: number;
    active_hospitals: number;
}

export default function CityAnalytics() {
    const [stats, setStats] = useState<CityStat[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchData = async () => {
        setLoading(true);
        try {
            const { data, error } = await adminService.getCityHeatmap();

            if (error) throw error;
            setStats(data || []);
        } catch (err: unknown) {
            console.error("Heatmap fetch error:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const maxVolume = Math.max(...stats.map(s => s.booking_volume), 1);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900">Regional Heatmap</h1>
                    <p className="text-sm text-slate-500">Growth and revenue distribution across operating cities</p>
                </div>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
                {stats.slice(0, 3).map((city, idx) => (
                    <Card key={city.city_name} className="border-slate-200 overflow-hidden relative">
                        <div className={`absolute top-0 left-0 w-1 h-full ${idx === 0 ? 'bg-green-500' : 'bg-blue-500'}`} />
                        <CardHeader className="pb-2">
                            <CardDescription className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                {idx === 0 ? 'Market Leader' : 'Top Region'}
                            </CardDescription>
                            <CardTitle className="text-lg font-bold">{city.city_name}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-baseline gap-2">
                                <span className="text-2xl font-bold text-slate-900">₹{city.total_city_revenue.toLocaleString()}</span>
                                <span className="text-xs text-green-600 font-bold flex items-center gap-0.5">
                                    <ArrowUpRight className="w-3 h-3" /> 12%
                                </span>
                            </div>
                            <div className="mt-4 space-y-2">
                                <div className="flex justify-between text-xs">
                                    <span className="text-slate-500">Market Share (Volume)</span>
                                    <span className="font-bold">{((city.booking_volume / stats.reduce((acc, s) => acc + s.booking_volume, 0)) * 100).toFixed(1)}%</span>
                                </div>
                                <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                                    <div
                                        className="bg-green-500 h-full rounded-full"
                                        style={{ width: `${(city.booking_volume / maxVolume) * 100}%` }}
                                    />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <Card className="border-slate-200">
                <CardHeader className="border-b border-slate-100 pb-3">
                    <CardTitle className="text-base font-bold flex items-center gap-2">
                        <MapIcon className="w-4 h-4 text-slate-400" /> City performance Index
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader className="bg-slate-50">
                            <TableRow>
                                <TableHead>Location</TableHead>
                                <TableHead>Booking Volume</TableHead>
                                <TableHead>Active Facilities</TableHead>
                                <TableHead>Gross Revenue</TableHead>
                                <TableHead className="text-right">Market Weight</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {stats.map((city) => (
                                <TableRow key={city.city_name}>
                                    <TableCell>
                                        <div className="font-bold text-slate-900">{city.city_name}</div>
                                        <div className="text-[10px] text-slate-400 uppercase font-medium">{city.state_name}</div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-3">
                                            <span className="font-semibold">{city.booking_volume}</span>
                                            <div className="flex-1 w-20 bg-slate-100 h-1 rounded-full overflow-hidden hidden md:block">
                                                <div
                                                    className="bg-primary h-full"
                                                    style={{ width: `${(city.booking_volume / maxVolume) * 100}%` }}
                                                />
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <Building2 className="w-3.5 h-3.5 text-slate-300" />
                                            <span className="text-sm font-medium">{city.active_hospitals} centers</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="font-bold text-slate-700 font-mono text-sm">
                                        ₹{city.total_city_revenue.toLocaleString()}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Badge variant="outline" className="text-[10px] font-bold border-green-100 text-green-700 bg-green-50">
                                            {((city.total_city_revenue / stats.reduce((acc, s) => acc + s.total_city_revenue, 1)) * 100).toFixed(1)}% Contribution
                                        </Badge>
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
