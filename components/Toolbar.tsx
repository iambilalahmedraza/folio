"use client";

import { useEditorState, type Editor } from "@tiptap/react";

export function Toolbar({ editor }: { editor: Editor }) {
  const active = useEditorState({
    editor,
    selector: ({ editor }) => ({
      heading: ([1, 2, 3] as const).find((level) => editor.isActive("heading", { level })) ?? 0,
      bold: editor.isActive("bold"),
      italic: editor.isActive("italic"),
      underline: editor.isActive("underline"),
      strike: editor.isActive("strike"),
      bulletList: editor.isActive("bulletList"),
      orderedList: editor.isActive("orderedList"),
      blockquote: editor.isActive("blockquote"),
      canUndo: editor.can().undo(),
      canRedo: editor.can().redo(),
    }),
  });
  const chain = () => editor.chain().focus();

  const toggles = [
    { label: "Bold", text: <b>B</b>, on: active.bold, run: () => chain().toggleBold().run() },
    { label: "Italic", text: <i>I</i>, on: active.italic, run: () => chain().toggleItalic().run() },
    { label: "Underline", text: <u>U</u>, on: active.underline, run: () => chain().toggleUnderline().run() },
    { label: "Strikethrough", text: <s>S</s>, on: active.strike, run: () => chain().toggleStrike().run() },
    { label: "Bulleted list", text: "• List", on: active.bulletList, run: () => chain().toggleBulletList().run() },
    { label: "Numbered list", text: "1. List", on: active.orderedList, run: () => chain().toggleOrderedList().run() },
    { label: "Quote", text: "Quote", on: active.blockquote, run: () => chain().toggleBlockquote().run() },
  ];

  return (
    <div className="toolbar" role="toolbar" aria-label="Formatting">
      <select
        aria-label="Text style"
        value={active.heading}
        onChange={(event) => {
          const level = Number(event.target.value);
          if (level === 0) chain().setParagraph().run();
          else chain().setHeading({ level: level as 1 | 2 | 3 }).run();
        }}
      >
        <option value={0}>Normal text</option>
        <option value={1}>Heading 1</option>
        <option value={2}>Heading 2</option>
        <option value={3}>Heading 3</option>
      </select>
      {toggles.map(({ label, text, on, run }) => (
        <button
          key={label}
          title={label}
          aria-label={label}
          aria-pressed={on}
          onMouseDown={(event) => event.preventDefault()} // keep the text selection
          onClick={run}
        >
          {text}
        </button>
      ))}
      <span className="spacer" />
      <button aria-label="Undo" disabled={!active.canUndo} onClick={() => chain().undo().run()}>Undo</button>
      <button aria-label="Redo" disabled={!active.canRedo} onClick={() => chain().redo().run()}>Redo</button>
    </div>
  );
}
