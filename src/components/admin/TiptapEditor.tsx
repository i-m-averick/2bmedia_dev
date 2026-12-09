import React, { useEffect, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import Link from '@tiptap/extension-link';
import StarterKit from '@tiptap/starter-kit';
import DOMPurify from 'dompurify';
import { Bold, Heading2, Heading3, Italic, Link2, List, ListOrdered, Quote } from 'lucide-react';

interface TiptapEditorProps {
  value: string;
  onChange: (html: string) => void;
  label?: string;
}

export function TiptapEditor({ value, onChange, label }: TiptapEditorProps) {
  const [linkBarOpen, setLinkBarOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');

  const editor = useEditor({
    extensions: [
      StarterKit,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: { rel: 'noopener noreferrer' },
      }),
    ],
    content: DOMPurify.sanitize(value || '<p></p>'),
    onUpdate: ({ editor: ed }) => {
      onChange(DOMPurify.sanitize(ed.getHTML()));
    },
  });

  useEffect(() => {
    if (!editor) return;
    const sanitized = DOMPurify.sanitize(value || '<p></p>');
    if (editor.getHTML() !== sanitized) {
      editor.commands.setContent(sanitized, { emitUpdate: false });
    }
  }, [value, editor]);

  if (!editor) return null;

  const toggleLinkBar = () => {
    if (linkBarOpen) {
      setLinkBarOpen(false);
      return;
    }
    const prev = editor.getAttributes('link').href as string | undefined;
    setLinkUrl(prev || 'https://');
    setLinkBarOpen(true);
  };

  const applyLink = () => {
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      setLinkBarOpen(false);
      return;
    }
    if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('/')) {
      editor.chain().focus().extendMarkRange('link').setLink({ href: trimmed }).run();
      setLinkBarOpen(false);
    }
  };

  const removeLink = () => {
    editor.chain().focus().extendMarkRange('link').unsetLink().run();
    setLinkBarOpen(false);
  };

  const btnCls = (active: boolean) =>
    `p-1.5 rounded text-xs font-medium transition-colors ${
      active ? 'bg-[#14161F] text-white' : 'text-[#4B505E] hover:bg-[#E2E2DC]'
    }`;

  return (
    <div>
      {label && <div className="text-xs font-semibold text-[#4B505E] mb-1.5">{label}</div>}
      <div className="border border-[#D4D4CE] rounded-lg overflow-hidden bg-white">
        <div className="flex flex-wrap items-center gap-1 px-2.5 py-2 bg-[#F8F8F6] border-b border-[#E2E2DC]">
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={btnCls(editor.isActive('bold'))}
            aria-label="Bold"
          >
            <Bold className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={btnCls(editor.isActive('italic'))}
            aria-label="Italic"
          >
            <Italic className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            className={btnCls(editor.isActive('heading', { level: 2 }))}
            aria-label="Heading 2"
          >
            <Heading2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
            className={btnCls(editor.isActive('heading', { level: 3 }))}
            aria-label="Heading 3"
          >
            <Heading3 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={btnCls(editor.isActive('bulletList'))}
            aria-label="Bullet list"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            className={btnCls(editor.isActive('orderedList'))}
            aria-label="Ordered list"
          >
            <ListOrdered className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            className={btnCls(editor.isActive('blockquote'))}
            aria-label="Quote"
          >
            <Quote className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={toggleLinkBar}
            className={btnCls(editor.isActive('link') || linkBarOpen)}
            aria-label="Link"
          >
            <Link2 className="w-4 h-4" />
          </button>
        </div>
        {linkBarOpen && (
          <div className="flex flex-wrap items-center gap-2 px-2.5 py-2 bg-[#F1F1EE] border-b border-[#E2E2DC]">
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  applyLink();
                } else if (e.key === 'Escape') {
                  setLinkBarOpen(false);
                }
              }}
              placeholder="https://..."
              className="flex-1 min-w-[180px] px-2.5 py-1 text-xs border border-[#D4D4CE] rounded bg-white font-mono"
            />
            <button
              type="button"
              onClick={applyLink}
              className="px-2.5 py-1 text-xs font-semibold text-white bg-[#1D4ED8] rounded hover:bg-[#1E40AF]"
            >
              Применить
            </button>
            <button
              type="button"
              onClick={removeLink}
              className="px-2.5 py-1 text-xs text-[#B91C1C] bg-white border border-red-200 rounded hover:bg-red-50"
            >
              Убрать
            </button>
            <button
              type="button"
              onClick={() => setLinkBarOpen(false)}
              className="px-2.5 py-1 text-xs text-[#4B505E] bg-white border border-[#D4D4CE] rounded"
            >
              Отмена
            </button>
          </div>
        )}
        <div className="p-3.5 text-sm text-[#14161F] tiptap-prose admin-editor">
          <EditorContent editor={editor} />
        </div>
      </div>
    </div>
  );
}
