import {
  Boxes,
  Cpu,
  Database,
  FlaskConical,
  LayoutTemplate,
  PenTool,
  Server,
  ShieldCheck,
  Smartphone,
  Users,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  sparkles: Cpu,
  "flask-conical": FlaskConical,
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
  const Icon = ICONS[icon] ?? Cpu;
  return <Icon className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
}
