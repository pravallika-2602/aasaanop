import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/shared/components/ui/card";
import { Megaphone, Users, Target, TrendingUp, Search, Share2, MousePointer2, MapPin } from "lucide-react";
import { BarChart, Bar, ResponsiveContainer, XAxis, YAxis, Tooltip, LineChart, Line } from "recharts";

const performanceData = [
    { name: "Mon", unique: 450, conversions: 45 },
    { name: "Tue", unique: 520, conversions: 52 },
    { name: "Wed", unique: 610, conversions: 68 },
    { name: "Thu", unique: 580, conversions: 62 },
    { name: "Fri", unique: 840, conversions: 95 },
    { name: "Sat", unique: 920, conversions: 110 },
    { name: "Sun", unique: 750, conversions: 88 }
];

export default function MarketingDashboard() {
    return (
        <div className="space-y-8">
            <div className="flex flex-col gap-1">
                <h1 className="text-3xl font-bold tracking-tight text-slate-900">Marketing & Acquisition</h1>
                <p className="text-slate-500">Track GMB performance, organic reach, and conversion funnels.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                    { label: "Total Acquisitions", value: "3,421", change: "+12.5%", icon: Users, color: "text-blue-600", bg: "bg-blue-50" },
                    { label: "Avg. CPA", value: "₹42.00", change: "-5.2%", icon: Target, color: "text-purple-600", bg: "bg-purple-50" },
                    { label: "Conversion Rate", value: "8.4%", change: "+0.8%", icon: TrendingUp, color: "text-green-600", bg: "bg-green-50" },
                    { label: "GMB Impressions", value: "45.2K", change: "+22%", icon: Megaphone, color: "text-amber-600", bg: "bg-amber-50" },
                ].map((stat, i) => (
                    <Card key={i} className="border-slate-200">
                        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                            <CardTitle className="text-sm font-medium text-slate-500">{stat.label}</CardTitle>
                            <div className={`${stat.bg} p-2 rounded-lg`}>
                                <stat.icon className={`w-4 h-4 ${stat.color}`} />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-slate-900">{stat.value}</div>
                            <p className={`text-xs flex items-center gap-1 mt-1 ${stat.change.startsWith('+') ? 'text-green-600' : 'text-slate-400'}`}>
                                {stat.change} vs last month
                            </p>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <div className="grid lg:grid-cols-3 gap-8">
                <Card className="lg:col-span-2 border-slate-200 shadow-sm">
                    <CardHeader>
                        <CardTitle>Conversion Funnel</CardTitle>
                        <CardDescription>Daily unique visitors vs booking conversions.</CardDescription>
                    </CardHeader>
                    <CardContent className="h-80 pt-4">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={performanceData}>
                                <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
                                <YAxis fontSize={12} tickLine={false} axisLine={false} />
                                <Tooltip />
                                <Bar dataKey="unique" name="Unique Visitors" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                                <Bar dataKey="conversions" name="Conversions" fill="#10b981" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                <Card className="border-slate-200 shadow-sm">
                    <CardHeader>
                        <CardTitle>Source Attribution</CardTitle>
                        <CardDescription>Top acquisition channels.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6 pt-2">
                        {[
                            { name: "Google Business Profile", value: 45, icon: MapPin, color: "text-blue-600" },
                            { name: "Organic Search", value: 30, icon: Search, color: "text-green-600" },
                            { name: "WhatsApp Sharing", value: 15, icon: Share2, color: "text-green-500" },
                            { name: "Direct Visits", value: 10, icon: MousePointer2, color: "text-slate-600" },
                        ].map((source, i) => (
                            <div key={i} className="space-y-2">
                                <div className="flex items-center justify-between text-sm">
                                    <div className="flex items-center gap-2 font-medium text-slate-700">
                                        <source.icon className={`w-4 h-4 ${source.color}`} />
                                        {source.name}
                                    </div>
                                    <span className="text-slate-500 font-bold">{source.value}%</span>
                                </div>
                                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                                    <div
                                        className={`h-full bg-current ${source.color}`}
                                        style={{ width: `${source.value}%` }}
                                    />
                                </div>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
