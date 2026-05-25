import type { ReactNode } from "react";

interface AuthLayoutProps {
    title: string;
    subtitle: string;
    icon: ReactNode;
    children: ReactNode;
    footer?: string;
}

export default function AuthLayout({ title, subtitle, icon, children, footer }: AuthLayoutProps) {
    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
            <div className="w-full max-w-[420px] space-y-6">
                <div className="flex flex-col items-center gap-3 text-center">
                    <div className="w-14 h-14 bg-primary rounded-xl flex items-center justify-center shadow-card text-white animate-in slide-in-from-top-4 duration-500">
                        {icon}
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-slate-900">
                            Aasaanop <span className="text-primary">{title}</span>
                        </h1>
                        <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>
                    </div>
                </div>

                <div className="bg-white rounded-lg border border-slate-100 shadow-card p-8">
                    {children}
                </div>

                <p className="text-center text-xs text-slate-400">
                    {footer ?? "Authorized personnel only · Aasaanop secure cloud"}
                </p>
            </div>
        </div>
    );
}
