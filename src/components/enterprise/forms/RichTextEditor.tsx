"use client";

import React from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Button } from "../../ui/button";

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({ value, onChange }) => {
  const editor = useEditor({
    extensions: [StarterKit],
    content: value || "<p>Enter text here...</p>",
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
  });

  if (!editor) {
    return <div className="border border-neutral-200 rounded-md p-3 text-sm text-neutral-400 bg-white">Loading editor...</div>;
  }

  return (
    <div className="border border-neutral-200 rounded-md overflow-hidden bg-white text-neutral-800">
      {/* Editor Control toolbar */}
      <div className="bg-neutral-50 border-b border-neutral-200 p-1 flex flex-wrap gap-0.5 print:hidden">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={editor.isActive("bold") ? "bg-neutral-200 font-bold" : "font-normal"}
        >
          B
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={editor.isActive("italic") ? "bg-neutral-200 italic" : "not-italic"}
        >
          I
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          className={editor.isActive("heading", { level: 3 }) ? "bg-neutral-200" : ""}
        >
          H3
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={editor.isActive("bulletList") ? "bg-neutral-200" : ""}
        >
          List
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().undo().run()}
        >
          Undo
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => editor.chain().focus().redo().run()}
        >
          Redo
        </Button>
      </div>
      
      {/* Main editor content area */}
      <EditorContent 
        editor={editor} 
        className="p-3 min-h-[150px] max-h-[300px] overflow-y-auto focus:outline-none prose max-w-none text-sm [&_.ProseMirror]:outline-hidden" 
      />
    </div>
  );
};

export default RichTextEditor;
