import {
  Boxes,
  Database,
  LayoutTemplate,
  PenTool,
  Server,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  sparkles: Sparkles,
  server: Server,
  database: Database,
  shield: ShieldCheck,
  layout: LayoutTemplate,
  smartphone: Smartphone,
  boxes: Boxes,
  users: Users,
  "pen-tool": PenTool,
};

export function TopicIcon({
  icon,
  className,
  strokeWidth = 1.8,
}: {
  icon: string;
  className?: string;
  strokeWidth?: number;
}) {
  const Icon = ICONS[icon] ?? Sparkles;
  return <Icon className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
}
