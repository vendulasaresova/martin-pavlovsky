"use client"

import { useState } from "react"
import { EditorContent, useEditor } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import Placeholder from "@tiptap/extension-placeholder"
import { Bold, Italic, List, ListOrdered } from "lucide-react"

import { Button } from "@/design-system/atoms/button"
import { useFieldControl } from "@/design-system/molecules/field"
import { cn } from "@/lib/utils"

function ToolbarButton({
  active,
  onClick,
  label,
  children,
}: {
  active?: boolean
  onClick: () => void
  label: string
  children: React.ReactNode
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={cn(active && "bg-accent text-accent-foreground")}
    >
      {children}
    </Button>
  )
}

// Uncontrolled, like DatePickerField/TimePickerField — manages its own
// editor state and syncs the rendered HTML into a hidden `name`d input, so
// it drops into any existing <form action={serverAction}> unchanged. Tiptap
// only reads `content` on mount, not on every render, so to reuse one
// RichTextEditor across different records (e.g. switching which one an
// edit dialog is open for), key it by the record's id at the call site to
// force a fresh instance.
export function RichTextEditor({
  id,
  name,
  defaultValue,
  placeholder,
}: {
  // Forwarded onto the contentEditable node. Inside a Field the label names
  // the editor automatically (useFieldControl).
  id?: string
  name: string
  defaultValue?: string
  placeholder?: string
}) {
  // Tiptap/ProseMirror manages its own DOM outside React's render cycle, so
  // reading editor.getHTML() straight in JSX (as the hidden input's value)
  // only picks up whatever it happened to return the last time *something
  // else* caused this component to re-render — typing alone doesn't
  // guarantee that, so the submitted value could silently lag behind what's
  // actually in the editor. onUpdate + this state makes the hidden input
  // track every content change directly instead.
  const [html, setHtml] = useState(defaultValue ?? "")
  // Inside a Field the label names the editor through aria-labelledby; a
  // <label htmlFor> can't point at a contentEditable node.
  const fieldProps = useFieldControl(id)
  const fieldAttributes = Object.fromEntries(
    Object.entries(fieldProps).filter((entry): entry is [string, string | true] => entry[1] !== undefined)
      .map(([key, value]) => [key, String(value)])
  )
  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder: placeholder ?? "" }),
    ],
    content: defaultValue ?? "",
    immediatelyRender: false,
    onUpdate: ({ editor }) => setHtml(editor.getHTML()),
    editorProps: {
      attributes: {
        ...(id ? { id } : {}),
        ...fieldAttributes,
        role: "textbox",
        "aria-multiline": "true",
        class:
          "min-h-24 px-2.5 py-2 text-sm outline-none [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-1 [&_ul]:list-disc [&_ul]:pl-5",
      },
    },
  })

  return (
    <div className="rounded-control border border-input bg-transparent transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring">
      <div className="flex items-center gap-0.5 border-b border-input p-1">
        <ToolbarButton
          label="Tučně"
          active={editor?.isActive("bold")}
          onClick={() => editor?.chain().focus().toggleBold().run()}
        >
          <Bold />
        </ToolbarButton>
        <ToolbarButton
          label="Kurzíva"
          active={editor?.isActive("italic")}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
        >
          <Italic />
        </ToolbarButton>
        <ToolbarButton
          label="Odrážky"
          active={editor?.isActive("bulletList")}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
        >
          <List />
        </ToolbarButton>
        <ToolbarButton
          label="Číslovaný seznam"
          active={editor?.isActive("orderedList")}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered />
        </ToolbarButton>
      </div>
      <EditorContent
        editor={editor}
        className="[&_.is-editor-empty:first-child]:before:pointer-events-none [&_.is-editor-empty:first-child]:before:float-left [&_.is-editor-empty:first-child]:before:h-0 [&_.is-editor-empty:first-child]:before:text-muted-foreground [&_.is-editor-empty:first-child]:before:content-[attr(data-placeholder)]"
      />
      <input type="hidden" name={name} value={html} />
    </div>
  )
}
