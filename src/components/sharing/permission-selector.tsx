"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { SharePermission } from "@/types/document";

export function PermissionSelector({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: SharePermission;
  disabled?: boolean;
  onChange: (permission: SharePermission) => void;
}) {
  return (
    <Select value={value} disabled={disabled} onValueChange={(next) => onChange(next as SharePermission)}>
      <SelectTrigger aria-label={label} className="w-24"><SelectValue /></SelectTrigger>
      <SelectContent>
        <SelectItem value="viewer">Viewer</SelectItem>
        <SelectItem value="editor">Editor</SelectItem>
      </SelectContent>
    </Select>
  );
}
