import { cn } from "@/lib/utils";

interface SourceBadgeProps {
  source: 'marketplace' | 'walkin';
  token?: string;
  className?: string;
}

export function SourceBadge({ source, token, className }: SourceBadgeProps) {
  const isMarketplace = source === 'marketplace';
  
  return (
    <span
      className={cn(
        "inline-flex items-center font-mono text-xs font-semibold rounded-full px-2.5 py-0.5 border",
        isMarketplace 
          ? "bg-secondary text-primary border-primary/20" 
          : "bg-warning/10 text-warning border-warning/30",
        className
      )}
    >
      {token || (source === 'marketplace' ? 'Marketplace' : 'Walk-in')}
    </span>
  );
}
