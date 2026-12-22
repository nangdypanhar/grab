import { useEffect } from 'react';
import { useEditor, useEditorState, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Highlight from '@tiptap/extension-highlight';
import { Placeholder, CharacterCount } from '@tiptap/extensions';

// TipTap-based editor. `value` seeds the content; it is only re-applied when `resetKey` changes,
// so parent re-renders while typing never reset the caret.
export default function RichTextEditor({ value, onChange, resetKey, placeholder = 'Start writing…', minHeight = 320 }) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        code: false,
        codeBlock: false,
        link: { openOnClick: false, autolink: true, protocols: ['mailto'] },
      }),
      Highlight.configure({ HTMLAttributes: { style: 'background-color:#FFF3B0' } }),
      Placeholder.configure({ placeholder }),
      CharacterCount,
    ],
    content: value || '',
    editorProps: { attributes: { class: 'rich-text px-5 py-4 outline-none', style: `min-height:${minHeight}px` } },
    onUpdate: ({ editor }) => onChange?.(editor.getHTML()),
  });

  useEffect(() => {
    if (editor && resetKey !== undefined) editor.commands.setContent(value || '', { emitUpdate: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey, editor]);

  const st = useEditorState({
    editor,
    selector: ({ editor: e }) => e ? {
      h2: e.isActive('heading', { level: 2 }),
      h3: e.isActive('heading', { level: 3 }),
      bold: e.isActive('bold'),
      italic: e.isActive('italic'),
      underline: e.isActive('underline'),
      highlight: e.isActive('highlight'),
      ul: e.isActive('bulletList'),
      ol: e.isActive('orderedList'),
      quote: e.isActive('blockquote'),
      link: e.isActive('link'),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
      words: e.storage.characterCount.words(),
    } : {},
  }) || {};

  if (!editor) return null;
  const chain = () => editor.chain().focus();

  const setLink = () => {
    if (st.link) { chain().unsetLink().run(); return; }
    const url = window.prompt('Link URL', 'https://');
    if (url && /^(https?:|mailto:)/i.test(url)) chain().extendMarkRange('link').setLink({ href: url }).run();
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white focus-within:border-[#00B14F] focus-within:ring-1 focus-within:ring-[#00B14F]/20 transition overflow-hidden">
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 px-2 py-1.5 border-b border-gray-100 bg-gray-50" role="toolbar" aria-label="Formatting">
        <ToolBtn label="Heading" active={st.h2} onClick={() => chain().toggleHeading({ level: 2 }).run()}><span className="text-[13px] font-bold">H1</span></ToolBtn>
        <ToolBtn label="Subheading" active={st.h3} onClick={() => chain().toggleHeading({ level: 3 }).run()}><span className="text-[12px] font-bold">H2</span></ToolBtn>
        <Sep />
        <ToolBtn label="Bold (Ctrl+B)" active={st.bold} onClick={() => chain().toggleBold().run()}><span className="text-[13px] font-extrabold">B</span></ToolBtn>
        <ToolBtn label="Italic (Ctrl+I)" active={st.italic} onClick={() => chain().toggleItalic().run()}><span className="text-[13px] italic font-serif">I</span></ToolBtn>
        <ToolBtn label="Underline (Ctrl+U)" active={st.underline} onClick={() => chain().toggleUnderline().run()}><span className="text-[13px] underline">U</span></ToolBtn>
        <ToolBtn label="Highlight" active={st.highlight} onClick={() => chain().toggleHighlight().run()}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 11l-6 6v3h9l3-3" /><path d="M22 12l-4.6 4.6a2 2 0 01-2.8 0l-5.2-5.2a2 2 0 010-2.8L14 4" /></svg>
        </ToolBtn>
        <Sep />
        <ToolBtn label="Bullet list" active={st.ul} onClick={() => chain().toggleBulletList().run()}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4" cy="6" r="1" fill="currentColor" /><circle cx="4" cy="12" r="1" fill="currentColor" /><circle cx="4" cy="18" r="1" fill="currentColor" /></svg>
        </ToolBtn>
        <ToolBtn label="Numbered list" active={st.ol} onClick={() => chain().toggleOrderedList().run()}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M10 6h10M10 12h10M10 18h10" /><path d="M4 4.5h1v4M3.5 8.5h2.5M3.5 14a1.3 1.3 0 012.4.6c0 .9-2.4 2-2.4 2.9h2.6" /></svg>
        </ToolBtn>
        <ToolBtn label="Quote" active={st.quote} onClick={() => chain().toggleBlockquote().run()}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M7 7h4v4H8c0 2 1 3 3 3v2c-3 0-5-2-5-5V7zm8 0h4v4h-3c0 2 1 3 3 3v2c-3 0-5-2-5-5V7z" /></svg>
        </ToolBtn>
        <ToolBtn label={st.link ? 'Remove link' : 'Add link'} active={st.link} onClick={setLink}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M10 13a5 5 0 007.5.5l3-3a5 5 0 00-7-7l-1.7 1.7" /><path d="M14 11a5 5 0 00-7.5-.5l-3 3a5 5 0 007 7l1.7-1.7" /></svg>
        </ToolBtn>
        <Sep />
        <ToolBtn label="Clear formatting" onClick={() => chain().unsetAllMarks().clearNodes().run()}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7V5h12v2M10 5l-3 14M4 19l16-14" /></svg>
        </ToolBtn>
        <ToolBtn label="Undo (Ctrl+Z)" disabled={!st.canUndo} onClick={() => chain().undo().run()}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M9 14L4 9l5-5" /><path d="M4 9h11a5 5 0 010 10h-3" /></svg>
        </ToolBtn>
        <ToolBtn label="Redo (Ctrl+Shift+Z)" disabled={!st.canRedo} onClick={() => chain().redo().run()}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M15 14l5-5-5-5" /><path d="M20 9H9a5 5 0 000 10h3" /></svg>
        </ToolBtn>
      </div>

      <div className="overflow-y-auto" style={{ maxHeight: 640 }}>
        <EditorContent editor={editor} />
      </div>

      <div className="flex justify-end px-3 py-1.5 border-t border-gray-100 text-[11px] text-gray-400">
        {st.words ?? 0} word{st.words === 1 ? '' : 's'}
      </div>
    </div>
  );
}

function ToolBtn({ label, active, disabled, onClick, children }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active || undefined}
      disabled={disabled}
      onMouseDown={e => e.preventDefault()}
      onClick={onClick}
      className={`w-8 h-8 rounded-md flex items-center justify-center border-none cursor-pointer transition-colors ${
        disabled ? 'bg-transparent text-gray-300 cursor-not-allowed' : active ? 'bg-[#E5F7ED] text-[#00873D]' : 'bg-transparent text-gray-600 hover:bg-gray-200/70'
      }`}
    >
      {children}
    </button>
  );
}

function Sep() {
  return <span className="w-px h-5 bg-gray-200 mx-1" />;
}
