import { cn } from "@/lib/utils";
import type { User } from "@/types/user";

export function UserAvatar({ user, className }: { user: User; className?: string }) {
  const initials = user.name.split(" ").map((part) => part[0]).slice(0, 2).join("");
  return (
    <span
      title={user.name}
      aria-hidden
      className={cn(
        "grid size-6 shrink-0 place-items-center rounded-full text-[10px] font-semibold text-white select-none",
        className,
      )}
      style={{ backgroundColor: user.avatarColor }}
    >
      {initials}
    </span>
  );
}
