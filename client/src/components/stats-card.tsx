import { Card, CardContent } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Minus, GripVertical } from "lucide-react";

interface StatsCardProps {
  title: string;
  value: string | number;
  change?: number;
  changeLabel?: string;
  icon?: React.ReactNode;
  testId?: string;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDragEnd?: () => void;
  onDrop?: (e: React.DragEvent) => void;
  isDragging?: boolean;
  compact?: boolean;
  accent?: "icon" | "icon-white" | "edge" | "outline";
}

export function StatsCard({ 
  title, 
  value, 
  change, 
  changeLabel = "vs last week",
  icon,
  testId,
  draggable,
  onDragStart,
  onDragOver,
  onDragEnd,
  onDrop,
  isDragging,
  compact = false,
  accent = "icon",
}: StatsCardProps) {
  const getTrendIcon = () => {
    if (!change) return <Minus className="w-3 h-3" />;
    if (change > 0) return <TrendingUp className="w-3 h-3" />;
    return <TrendingDown className="w-3 h-3" />;
  };

  const getTrendColor = () => {
    if (!change) return "text-muted-foreground";
    if (change > 0) return "text-green-600 dark:text-green-400";
    return "text-red-600 dark:text-red-400";
  };
  const iconAccentClasses = accent === "icon"
    ? "border-orange-500/80 text-orange-500 [&>svg]:text-orange-500"
    : accent === "icon-white"
      ? "border-orange-500/80 text-white [&>svg]:text-white"
    : "border-zinc-700 text-white [&>svg]:text-white";
  const cardAccentClasses = accent === "edge"
    ? "border-l-2 border-l-orange-500/80 hover:border-l-orange-400"
    : accent === "outline"
      ? "border-orange-500/80 hover:border-orange-400"
      : "";

  return (
    <Card
      data-testid={testId}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDrop={onDrop}
      className={`min-w-0 border-zinc-800 bg-black shadow-none transition-colors hover:border-zinc-600 ${cardAccentClasses} ${isDragging ? "opacity-40" : ""} ${draggable ? "cursor-grab active:cursor-grabbing" : ""}`}
    >
      <CardContent className={`${compact ? "flex min-h-[68px] items-center px-2 py-2 sm:min-h-[78px] sm:px-3.5 sm:py-3" : "flex min-h-[136px] items-center px-4 py-5 sm:min-h-[156px] sm:px-5 sm:py-6"}`}>
        <div className={`flex min-w-0 items-center ${compact ? "gap-1.5 sm:gap-3" : "gap-4"}`}>
          {draggable && (
            <GripVertical className="w-4 h-4 text-muted-foreground/40 flex-shrink-0" />
          )}
          {icon && !draggable && (
            <div className={`${compact ? "h-7 w-7 rounded-lg sm:h-8 sm:w-8" : "h-14 w-14 rounded-xl"} flex flex-shrink-0 items-center justify-center border bg-black shadow-none ${iconAccentClasses} [&>svg]:h-4 [&>svg]:w-4 sm:[&>svg]:h-6 sm:[&>svg]:w-6`}>{icon}</div>
          )}
          <div className="min-w-0 flex-1">
            <p className={`${compact ? "truncate text-[8px] sm:text-[10px]" : "text-[11px] sm:text-xs"} font-heading font-bold uppercase leading-tight tracking-[0.08em] sm:tracking-[0.12em] text-zinc-400`}>{title}</p>
            <div className="mt-1 flex min-w-0 items-baseline gap-2">
              <p className={`${compact ? "text-[15px] sm:text-xl" : "text-3xl sm:text-4xl"} truncate font-black leading-none tabular-nums text-white`} data-testid={`${testId}-value`}>{value}</p>
              {typeof change === 'number' && (
                <span className={`flex items-center gap-0.5 text-[10px] ${getTrendColor()}`}>
                  {getTrendIcon()}
                  {change > 0 ? '+' : ''}{change}%
                </span>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
