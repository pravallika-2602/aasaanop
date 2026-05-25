import { cn } from "@/lib/utils";

export type StatusType = 'upcoming' | 'waiting' | 'in_consultation' | 'completed' | 'no_show' | 'cancelled';

interface StatusBadgeProps {
  status: StatusType;
  size?: 'sm' | 'md';
  className?: string;
}

const statusConfig: Record<StatusType, { label: string; classes: string }> = {
  upcoming: {
    label: "Upcoming",
    classes: "bg-secondary text-primary border-primary/20",
  },
  waiting: {
    label: "Waiting",
    classes: "bg-warning/10 text-warning border-warning/30",
  },
  in_consultation: {
    label: "In Consult",
    classes: "bg-success/10 text-success border-success/30",
  },
  completed: {
    label: "Completed",
    classes: "bg-success/10 text-success/80 border-success/20",
  },
  no_show: {
    label: "No Show",
    classes: "bg-muted text-muted-foreground border-border",
  },
  cancelled: {
    label: "Cancelled",
    classes: "bg-destructive/10 text-destructive border-destructive/20",
  },
};

export function StatusBadge({ status, size = 'md', className }: StatusBadgeProps) {
  const config = statusConfig[status];
  
  return (
    <span
      className={cn(
        "inline-flex items-center font-medium rounded-full border",
        size === 'md' ? "px-2.5 py-0.5 text-xs" : "px-2 py-0.5 text-[11px]",
        config.classes,
        className
      )}
    >
      {config.label}
    </span>
  );
}
