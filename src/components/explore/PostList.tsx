import type { ReactNode } from "react";
import { cn } from "@/lib/format";
import { PostCard } from "@/components/PostCard";
import type { PostCardData } from "@/lib/types";

export function PostList({
  posts,
  isAuthenticated,
  className,
}: {
  posts: PostCardData[];
  isAuthenticated: boolean;
  className?: string;
}) {
  if (posts.length === 0) return null;
  return (
    <div
      className={cn(
        "rounded-[28px] border border-line bg-card px-4 shadow-[0_1px_0_rgba(255,255,255,0.7)_inset] sm:px-7",
        className,
      )}
    >
      {posts.map((post, index) => (
        <PostCard
          key={post.id}
          post={post}
          isAuthenticated={isAuthenticated}
          showDivider={index < posts.length - 1}
        />
      ))}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  children,
  action,
  className,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center rounded-[28px] border border-dashed border-line-strong bg-card/60 px-6 py-12 text-center sm:py-14",
        className,
      )}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-line bg-paper text-muted">
        {icon}
      </div>
      <h2 className="mt-4 font-serif text-[24px] font-medium leading-tight tracking-[-0.025em] text-ink">
        {title}
      </h2>
      <div className="mt-2 max-w-md text-[13.5px] leading-[1.65] text-muted">{children}</div>
      {action ? <div className="mt-6 flex flex-wrap items-center justify-center gap-2">{action}</div> : null}
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  action,
  className,
}: {
  eyebrow?: string;
  title: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-4 flex flex-wrap items-end justify-between gap-3", className)}>
      <div>
        {eyebrow ? <p className="eyebrow text-ember">{eyebrow}</p> : null}
        <h2 className="mt-1.5 font-serif text-[26px] font-medium leading-[1.08] tracking-[-0.03em] text-ink sm:text-[30px]">
          {title}
        </h2>
      </div>
      {action ? <div className="flex items-center gap-2">{action}</div> : null}
    </div>
  );
}
