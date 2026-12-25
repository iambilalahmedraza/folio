"use client";

import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { UserAvatar } from "@/components/user-avatar";
import { api, errorMessage } from "@/lib/api";
import type { Collaborator, SharePermission } from "@/types/document";
import type { User } from "@/types/user";
import { PermissionSelector } from "./permission-selector";

export function ShareDialog({
  document,
  onClose,
  onChange,
}: {
  document: { id: string; title: string; owner: User };
  onClose: () => void;
  onChange: (people: Collaborator[]) => void;
}) {
  const path = `/api/documents/${document.id}/shares`;
  const [users, setUsers] = useState<User[]>([]);
  const [people, setPeople] = useState<Collaborator[]>();
  const [selected, setSelected] = useState("");
  const [permission, setPermission] = useState<SharePermission>("viewer");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api<User[]>("/api/users"), api<Collaborator[]>(path)]).then(
      ([allUsers, collaborators]) => {
        setUsers(allUsers);
        setPeople(collaborators);
      },
      (e) => setError(errorMessage(e)),
    );
  }, [path]);

  async function update(message: string, url: string, method: string, body?: unknown) {
    setBusy(true);
    setError("");
    try {
      const next = await api<Collaborator[]>(url, method, body);
      setPeople(next);
      onChange(next);
      toast.success(message);
      return true;
    } catch (e) {
      setError(errorMessage(e));
      return false;
    } finally {
      setBusy(false);
    }
  }

  const available = users.filter(
    (user) => user.id !== document.owner.id && !people?.some((person) => person.id === user.id),
  );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Share document</DialogTitle>
          <DialogDescription className="truncate pr-8">{document.title}</DialogDescription>
        </DialogHeader>

        {people && available.length > 0 && (
          <form
            className="flex flex-wrap gap-2"
            onSubmit={async (event) => {
              event.preventDefault();
              const person = users.find((user) => user.id === selected);
              if (person && (await update(`Shared with ${person.name}`, path, "POST", { userId: person.id, permission }))) {
                setSelected("");
              }
            }}
          >
            <Select value={selected} onValueChange={setSelected}>
              <SelectTrigger aria-label="Person to share with" className="min-w-48 flex-1">
                <SelectValue placeholder="Choose a person" />
              </SelectTrigger>
              <SelectContent>
                {available.map((user) => (
                  <SelectItem key={user.id} value={user.id}>{user.name} ({user.email})</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <PermissionSelector label="Permission for new person" value={permission} onChange={setPermission} />
            <Button disabled={!selected || busy}>Share</Button>
          </form>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

        <div>
          <h3 className="mb-1 text-xs font-medium text-muted-foreground">People with access</h3>
          <ul>
            <Person user={document.owner}>
              <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-zinc-600">Owner</span>
            </Person>
            {!people && !error && <Skeleton className="my-2 h-8" />}
            {people?.map((person) => (
              <Person key={person.id} user={person}>
                <PermissionSelector
                  label={`Permission for ${person.name}`}
                  value={person.permission}
                  disabled={busy}
                  onChange={(next) =>
                    void update(`${person.name} is now ${next === "editor" ? "an editor" : "a viewer"}`, `${path}/${person.id}`, "PATCH", { permission: next })
                  }
                />
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={busy}
                  aria-label={`Remove access for ${person.name}`}
                  onClick={() => void update(`Removed ${person.name}`, `${path}/${person.id}`, "DELETE")}
                >
                  <X />
                </Button>
              </Person>
            ))}
          </ul>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Person({ user, children }: { user: User; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 py-2">
      <UserAvatar user={user} className="size-8 text-xs" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{user.name}</p>
        <p className="truncate text-xs text-muted-foreground">{user.email}</p>
      </div>
      {children}
    </li>
  );
}
