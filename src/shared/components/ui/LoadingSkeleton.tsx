import { Skeleton } from "@/shared/components/ui/skeleton";

export function LoadingSkeleton() {
  return (
    <div className="space-y-4 w-full">
      {[1, 2, 3].map((i) => (
        <div key={i} className="rounded-2xl p-4 border bg-card/50">
          <Skeleton className="h-4 w-20 rounded-full" />
          <Skeleton className="h-5 w-48 mt-2" />
          <Skeleton className="h-4 w-32 mt-1" />
          <Skeleton className="h-9 w-full mt-3 rounded-lg" />
        </div>
      ))}
    </div>
  );
}
