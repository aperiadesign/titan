"use client"

// Titan's rich text, built ahead of aperia-ds5 (which has no editor yet) to learn what analysts need before it moves
// there. Self-contained on purpose: it uses only aperia-ds5 parts, Tiptap and DOMPurify, so aperia-ds5 can take the file
// as it is. The editor is an InputGroup, so it has a Textarea's box, focus ring and error state; its tools are a
// ToggleGroup in the group's top addon, as ds5's Toggle page names "Bold, Italic, and Numbered List in an email editor".

import * as React from "react"
import { useEditor, useEditorState, EditorContent, type Editor } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import { CharacterCount, Placeholder } from "@tiptap/extensions"
import { Bold, Italic, List, ListOrdered, Underline } from "lucide-react"

import { InputGroup, InputGroupAddon, ToggleGroup, ToggleGroupItem } from "aperia-ds5"
import { Tooltip, TooltipContent, TooltipTrigger } from "aperia-ds5"
import { cn } from "@/lib/utils"
import { cleanHtml, formatsIn } from "@/lib/rich-text"

/** How rich text reads, in the editor and in a comment alike: paragraphs apart, lists indented with their markers. */
const RICH_TEXT = cn(
  "text-sm pointer-coarse:text-base wrap-break-word",
  "[&_p:not(:last-child)]:mb-2 [&_div:not(:last-child)]:mb-2",
  "[&_ul]:list-disc [&_ol]:list-decimal [&_ul,&_ol]:pl-5 [&_ul,&_ol]:my-2 [&_li>p]:mb-0"
)

const TOOLS = [
  { value: "bold", label: "Bold", icon: Bold, run: (e: Editor) => e.chain().focus().toggleBold().run() },
  { value: "italic", label: "Italic", icon: Italic, run: (e: Editor) => e.chain().focus().toggleItalic().run() },
  { value: "underline", label: "Underline", icon: Underline, run: (e: Editor) => e.chain().focus().toggleUnderline().run() },
  { value: "bulletList", label: "Bulleted List", icon: List, run: (e: Editor) => e.chain().focus().toggleBulletList().run() },
  { value: "orderedList", label: "Numbered List", icon: ListOrdered, run: (e: Editor) => e.chain().focus().toggleOrderedList().run() },
] as const

/**
 * A rich text field: Bold, Italic, Underline and lists, as VisionWeb's comment editor has. Its value is HTML. `maxLength`
 * counts the words users see, not the tags, and stops typing at the limit, as a Textarea's does. Label it with a
 * FieldLabel whose `id` is passed as `labelId`.
 */
export function RichTextEditor({
  id,
  labelId,
  value,
  onChange,
  placeholder,
  maxLength,
  disabled,
  invalid,
}: {
  id: string
  labelId: string
  value: string
  onChange: (html: string, length: number) => void
  placeholder?: string
  maxLength?: number
  disabled?: boolean
  invalid?: boolean
}) {
  const editor = useEditor({
    // Next renders the page on the server first, where there is no editor.
    immediatelyRender: false,
    editable: !disabled,
    content: value,
    extensions: [
      // Only what VisionWeb's toolbar offers: no headings, quotes, code, links or rules.
      StarterKit.configure({
        heading: false,
        blockquote: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        strike: false,
        link: false,
      }),
      Placeholder.configure({ placeholder }),
      CharacterCount.configure({ limit: maxLength }),
    ],
    editorProps: {
      attributes: {
        id,
        role: "textbox",
        "aria-multiline": "true",
        "aria-labelledby": labelId,
        // InputGroup draws its focus ring and error state from its control.
        "data-slot": "input-group-control",
        class: cn(
          RICH_TEXT,
          "min-h-[calc(5lh+1rem)] max-h-60 w-full overflow-y-auto px-2.5 py-2 outline-none",
          // The placeholder, in an empty editor's first paragraph.
          "[&_p.is-editor-empty:first-child]:before:pointer-events-none [&_p.is-editor-empty:first-child]:before:float-left [&_p.is-editor-empty:first-child]:before:h-0 [&_p.is-editor-empty:first-child]:before:text-muted-foreground [&_p.is-editor-empty:first-child]:before:content-[attr(data-placeholder)]"
        ),
      },
    },
    // An empty editor still holds "<p></p>": it reports "", so a form it sits in reads as unchanged until users type.
    onUpdate: ({ editor }) => {
      const html = editor.isEmpty ? "" : editor.getHTML()
      if (html !== value) onChange(html, editor.storage.characterCount.characters())
    },
  })

  // The tools that are on where the cursor is, so the toolbar shows the format being typed.
  const active =
    useEditorState({
      editor,
      selector: ({ editor }) => (editor ? TOOLS.filter((t) => editor.isActive(t.value)).map((t) => t.value) : []),
    }) ?? []

  React.useEffect(() => {
    editor?.setEditable(!disabled)
  }, [editor, disabled])

  // The error and disabled states, on the control the group reads them from.
  React.useEffect(() => {
    const el = editor?.view.dom
    if (!el) return
    el.setAttribute("aria-invalid", String(Boolean(invalid)))
    el.setAttribute("aria-disabled", String(Boolean(disabled)))
  }, [editor, invalid, disabled])

  return (
    <InputGroup className="h-auto flex-col items-stretch">
      {/* The same space over and under the tools: the addon's own top and bordered-bottom padding, both set here. */}
      <InputGroupAddon align="block-start" className="cursor-default border-b px-1.5 py-1 [.border-b]:pb-1">
        <ToggleGroup
          type="multiple"
          aria-label="Formatting"
          aria-controls={id}
          value={[...active]}
          disabled={disabled || !editor}
        >
          {TOOLS.map((t) => (
            <Tooltip key={t.value}>
              <TooltipTrigger asChild>
                <ToggleGroupItem
                  value={t.value}
                  aria-label={t.label}
                  // The editor decides what is on; the press only runs the tool.
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => editor && t.run(editor)}
                >
                  <t.icon />
                </ToggleGroupItem>
              </TooltipTrigger>
              <TooltipContent>{t.label}</TooltipContent>
            </Tooltip>
          ))}
        </ToggleGroup>
      </InputGroupAddon>
      <EditorContent editor={editor} className="w-full" />
    </InputGroup>
  )
}

const noSubscribe = () => () => {}

/** A comment as it was written, in Titan or VisionWeb: its HTML, cleaned by cleanHtml, so a comment can never run a script
 * or restyle the page. The only place Titan renders HTML. The server has no DOM to clean it with, so the server's render
 * and the browser's first one leave it empty, and it shows as soon as the page is in the browser. */
export function RichTextView({ html, className }: { html: string; className?: string }) {
  const inBrowser = React.useSyncExternalStore(noSubscribe, () => true, () => false)
  const clean = React.useMemo(() => (inBrowser ? cleanHtml(html) : ""), [inBrowser, html])
  return <div className={cn(RICH_TEXT, className)} dangerouslySetInnerHTML={{ __html: clean }} />
}

/** Counts which formats each saved comment uses, in this browser, so we learn what analysts need from the editor before
 * it moves to aperia-ds5. Read it with `localStorage.getItem("titan.richTextUsage")`. */
export function recordRichTextUsage(html: string) {
  try {
    const key = "titan.richTextUsage"
    const usage: Record<string, number> = JSON.parse(localStorage.getItem(key) ?? "{}")
    usage.comments = (usage.comments ?? 0) + 1
    for (const [format, used] of Object.entries(formatsIn(html))) if (used) usage[format] = (usage[format] ?? 0) + 1
    localStorage.setItem(key, JSON.stringify(usage))
  } catch {
    // Storage may be off; counting is never worth an error.
  }
}
