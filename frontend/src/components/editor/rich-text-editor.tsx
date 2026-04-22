"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import Highlight from "@tiptap/extension-highlight";
import { marked } from "marked";
import type { Annotation } from "@/types";
import { AnnotationPopover } from "./annotation-popover";
import { useState, useEffect, useCallback, useRef } from "react";

interface RichTextEditorProps {
  content: string;
  onChange?: (content: string) => void;
  annotations?: Annotation[];
  editable?: boolean;
}

function mdToHtml(md: string): string {
  if (!md) return "<p></p>";
  if (md.trim().startsWith("<")) return md;
  return marked.parse(md, { async: false }) as string;
}

export function RichTextEditor({ content, onChange, annotations = [], editable = true }: RichTextEditorProps) {
  const [activeAnnotation, setActiveAnnotation] = useState<Annotation | null>(null);
  const [popoverPos, setPopoverPos] = useState<{ x: number; y: number } | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: "专利交底书将在此处生成...",
      }),
      Highlight.configure({
        multicolor: true,
        HTMLAttributes: {
          class: "annotation-mark",
        },
      }),
    ],
    content: mdToHtml(content),
    editable,
    onUpdate: ({ editor }) => {
      onChange?.(editor.getHTML());
    },
  });

  useEffect(() => {
    if (editor && content !== undefined) {
      const html = mdToHtml(content);
      const currentHtml = editor.getHTML();
      if (html !== currentHtml) {
        editor.commands.setContent(html);
      }
    }
  }, [content, editor]);

  const handleClick = useCallback((e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    const mark = target.closest("[data-annotation-index]");
    if (mark) {
      const idx = parseInt(mark.getAttribute("data-annotation-index") || "0", 10);
      const ann = annotations[idx];
      if (ann) {
        setActiveAnnotation(ann);
        setPopoverPos({ x: e.clientX, y: e.clientY - 10 });
        return;
      }
    }
    setActiveAnnotation(null);
    setPopoverPos(null);
  }, [annotations]);

  useEffect(() => {
    if (!editor || annotations.length === 0) return;

    const html = editor.getHTML();
    let newHtml = html;

    annotations.forEach((ann, idx) => {
      if (ann.content_snippet) {
        const snippet = ann.content_snippet.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        try {
          const regex = new RegExp(`(${snippet})`, "g");
          const riskClass = ann.type === "High Risk"
            ? "annotation-highlight-high"
            : ann.type === "Medium Risk"
            ? "annotation-highlight-medium"
            : "annotation-highlight-low";
          newHtml = newHtml.replace(regex, `<mark class="${riskClass}" data-annotation-index="${idx}">$1</mark>`);
        } catch {}
      }
    });

    if (newHtml !== html) {
      editor.commands.setContent(newHtml);
    }
  }, [annotations, editor]);

  return (
    <div className="tiptap-editor relative" ref={editorRef} onClick={handleClick}>
      <EditorContent editor={editor} />
      {activeAnnotation && popoverPos && (
        <AnnotationPopover
          annotation={activeAnnotation}
          position={popoverPos}
          onClose={() => { setActiveAnnotation(null); setPopoverPos(null); }}
        />
      )}
    </div>
  );
}
