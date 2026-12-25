"use client";

import { Check, ChevronsUpDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UserAvatar } from "@/components/user-avatar";
import type { User } from "@/types/user";

export function AccountSwitcher({
  user,
  users,
  onSwitch,
}: {
  user: User;
  users: User[];
  onSwitch: (userId: string) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Switch demo account. Current account: ${user.name}`}
        className="flex w-full items-center gap-2 rounded-lg p-2 text-left transition-colors outline-none hover:bg-black/5 focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <UserAvatar user={user} className="size-8 text-xs" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{user.name}</span>
          <span className="block truncate text-xs text-muted-foreground">Demo account</span>
        </span>
        <ChevronsUpDown className="size-4 text-muted-foreground" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-60">
        <DropdownMenuLabel>Switch demo account</DropdownMenuLabel>
        {users.map((option) => (
          <DropdownMenuItem
            key={option.id}
            className="gap-2 py-1.5"
            onSelect={() => option.id !== user.id && onSwitch(option.id)}
          >
            <UserAvatar user={option} />
            <span className="min-w-0 flex-1">
              <span className="block truncate">{option.name}</span>
              <span className="block truncate text-xs text-muted-foreground">{option.email}</span>
            </span>
            {option.id === user.id && <Check className="size-4" aria-label="Current account" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
