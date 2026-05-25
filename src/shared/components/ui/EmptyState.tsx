import { LucideIcon } from "lucide-react";
import { Button } from "@/shared/components/ui/button";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4">
      <Icon className="w-10 h-10 text-muted-foreground/40" />
      <h3 className="text-base font-medium text-muted-foreground mt-3 text-center">
        {title}
      </h3>
      {description && (
        <p className="text-sm text-muted-foreground/70 mt-1 text-center max-w-[240px]">
          {description}
        </p>
      )}
      {actionLabel && (
        <Button 
          variant="outline" 
          size="sm" 
          className="mt-4" 
          onClick={onAction}
        >
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
