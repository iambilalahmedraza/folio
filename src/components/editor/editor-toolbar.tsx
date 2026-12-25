"use client";

import { useEditorState, type Editor } from "@tiptap/react";
import {
  Bold, Code2, Heading1, Heading2, Heading3, Italic, Link2, List, ListOrdered, Pilcrow, Quote,
  Redo2, RemoveFormatting, Strikethrough, Underline, Undo2, type LucideIcon,
} from "lucide-react";
import { Fragment, useState } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { LinkDialog } from "./link-dialog";

interface Command {
  label: string;
  icon: LucideIcon;
  shortcut?: string;
  run: (editor: Editor) => void;
  isActive?: (editor: Editor) => boolean;
  isEnabled?: (editor: Editor) => boolean;
}

const heading = (level: 1 | 2 | 3, icon: LucideIcon): Command => ({
  label: `Heading ${level}`,
  icon,
  shortcut: `Ctrl+Alt+${level}`,
  run: (e) => e.chain().focus().toggleHeading({ level }).run(),
  isActive: (e) => e.isActive("heading", { level }),
  isEnabled: (e) => e.can().toggleHeading({ level }),
});

const GROUPS: Command[][] = [
  [
    { label: "Undo", icon: Undo2, shortcut: "Ctrl+Z", run: (e) => e.chain().focus().undo().run(), isEnabled: (e) => e.can().undo() },
    { label: "Redo", icon: Redo2, shortcut: "Ctrl+Shift+Z", run: (e) => e.chain().focus().redo().run(), isEnabled: (e) => e.can().redo() },
  ],
  [
    { label: "Paragraph", icon: Pilcrow, shortcut: "Ctrl+Alt+0", run: (e) => e.chain().focus().setParagraph().run(), isActive: (e) => e.isActive("paragraph") },
    heading(1, Heading1),
    heading(2, Heading2),
    heading(3, Heading3),
  ],
  [
    { label: "Bold", icon: Bold, shortcut: "Ctrl+B", run: (e) => e.chain().focus().toggleBold().run(), isActive: (e) => e.isActive("bold"), isEnabled: (e) => e.can().toggleBold() },
    { label: "Italic", icon: Italic, shortcut: "Ctrl+I", run: (e) => e.chain().focus().toggleItalic().run(), isActive: (e) => e.isActive("italic"), isEnabled: (e) => e.can().toggleItalic() },
    { label: "Underline", icon: Underline, shortcut: "Ctrl+U", run: (e) => e.chain().focus().toggleUnderline().run(), isActive: (e) => e.isActive("underline"), isEnabled: (e) => e.can().toggleUnderline() },
    { label: "Strikethrough", icon: Strikethrough, shortcut: "Ctrl+Shift+S", run: (e) => e.chain().focus().toggleStrike().run(), isActive: (e) => e.isActive("strike"), isEnabled: (e) => e.can().toggleStrike() },
  ],
  [
    { label: "Bullet list", icon: List, shortcut: "Ctrl+Shift+8", run: (e) => e.chain().focus().toggleBulletList().run(), isActive: (e) => e.isActive("bulletList"), isEnabled: (e) => e.can().toggleBulletList() },
    { label: "Numbered list", icon: ListOrdered, shortcut: "Ctrl+Shift+7", run: (e) => e.chain().focus().toggleOrderedList().run(), isActive: (e) => e.isActive("orderedList"), isEnabled: (e) => e.can().toggleOrderedList() },
    { label: "Quote", icon: Quote, shortcut: "Ctrl+Shift+B", run: (e) => e.chain().focus().toggleBlockquote().run(), isActive: (e) => e.isActive("blockquote"), isEnabled: (e) => e.can().toggleBlockquote() },
    { label: "Code block", icon: Code2, shortcut: "Ctrl+Alt+C", run: (e) => e.chain().focus().toggleCodeBlock().run(), isActive: (e) => e.isActive("codeBlock"), isEnabled: (e) => e.can().toggleCodeBlock() },
  ],
];

const clearFormatting: Command = {
  label: "Clear formatting",
  icon: RemoveFormatting,
  run: (e) => e.chain().focus().unsetAllMarks().clearNodes().run(),
};

export function EditorToolbar({ editor }: { editor: Editor }) {
  const [linkOpen, setLinkOpen] = useState(false);
  const link: Command = {
    label: "Link",
    icon: Link2,
    run: () => setLinkOpen(true),
    isActive: (e) => e.isActive("link"),
    isEnabled: (e) => !e.isActive("codeBlock"),
  };
  const groups = [...GROUPS, [link, clearFormatting]];

  // Re-renders the toolbar only when a button's state actually changes.
  const states = useEditorState({
    editor,
    selector: ({ editor }) =>
      Object.fromEntries(
        [...GROUPS.flat(), link, clearFormatting].map((command) => [
          command.label,
          { active: command.isActive?.(editor), enabled: command.isEnabled?.(editor) ?? true },
        ]),
      ),
  });

  return (
    <div role="toolbar" aria-label="Formatting" className="no-print sticky top-0 z-20 flex flex-wrap items-center justify-center gap-0.5 border-b bg-background px-3 py-1.5">
      {groups.map((group, index) => (
        <Fragment key={index}>
          {index > 0 && <span className="mx-1 h-5 w-px bg-border" aria-hidden />}
          {group.map((command) => {
            const { label, icon: Icon, shortcut, run } = command;
            const { active, enabled } = states[label];
            return (
              <Tooltip key={label}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label={label}
                    aria-pressed={active}
                    disabled={!enabled}
                    onMouseDown={(event) => event.preventDefault()} // keep the text selection
                    onClick={() => run(editor)}
                    className={cn(
                      "grid size-8 place-items-center rounded-md text-zinc-600 transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-35 disabled:hover:bg-transparent",
                      active && "bg-accent text-accent-foreground hover:bg-accent",
                    )}
                  >
                    <Icon className="size-4" aria-hidden />
                  </button>
                </TooltipTrigger>
                <TooltipContent>{shortcut ? `${label} (${shortcut})` : label}</TooltipContent>
              </Tooltip>
            );
          })}
        </Fragment>
      ))}
      {linkOpen && <LinkDialog editor={editor} onClose={() => setLinkOpen(false)} />}
    </div>
  );
}
