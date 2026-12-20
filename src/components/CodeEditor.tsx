import { useMemo, useRef } from 'react';
import Prism from 'prismjs';
import 'prismjs/components/prism-markup';
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-javascript';
import type { CodeTab } from '../types';

interface CodeEditorProps {
  tab: CodeTab;
  value: string;
  onChange: (nextValue: string) => void;
  ariaLabel: string;
}

export function CodeEditor({ tab, value, onChange, ariaLabel }: CodeEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);

  const grammar = useMemo(() => {
    if (tab === 'html') return Prism.languages.markup;
    if (tab === 'css') return Prism.languages.css;
    return Prism.languages.javascript;
  }, [tab]);

  const highlightedHtml = useMemo(() => {
    const lang = tab === 'html' ? 'markup' : tab === 'css' ? 'css' : 'javascript';
    // Append trailing space when value ends with newline so pre height matches textarea
    const normalized = value.endsWith('\n') ? `${value} ` : value || ' ';
    return Prism.highlight(normalized, grammar, lang);
  }, [value, grammar, tab]);

  const lineCount = useMemo(() => {
    if (!value) return 1;
    return value.split('\n').length;
  }, [value]);

  const lineNumbers = useMemo(() => {
    return Array.from({ length: lineCount }, (_, i) => i + 1);
  }, [lineCount]);

  function syncScroll() {
    const ta = textareaRef.current;
    if (!ta) return;
    if (preRef.current) {
      preRef.current.scrollTop = ta.scrollTop;
      preRef.current.scrollLeft = ta.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = ta.scrollTop;
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = `${value.slice(0, start)}  ${value.slice(end)}`;
      onChange(next);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + 2;
          textareaRef.current.selectionEnd = start + 2;
        }
      });
    }
  }

  return (
    <div className="code-editor-surface relative flex h-[430px] lg:h-[520px] w-full overflow-hidden rounded-b-xl bg-white dark:bg-slate-900">
      {/* Synchronized line number gutter */}
      <div
        ref={gutterRef}
        aria-hidden="true"
        className="font-mono-code select-none overflow-hidden border-r border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-3 py-4 text-right text-[12px] leading-[1.65] text-slate-400 dark:text-slate-500 min-w-[48px] shrink-0"
      >
        {lineNumbers.map((num) => (
          <div key={num}>{num}</div>
        ))}
      </div>

      {/* Layered syntax highlight + transparent editing textarea */}
      <div className="relative flex-1 overflow-hidden">
        <pre
          ref={preRef}
          aria-hidden="true"
          className="font-mono-code pointer-events-none absolute inset-0 m-0 overflow-hidden px-4 py-4 text-[13px] leading-[1.65] whitespace-pre"
        >
          <code
            className={`language-${tab === 'html' ? 'markup' : tab === 'css' ? 'css' : 'javascript'}`}
            dangerouslySetInnerHTML={{ __html: highlightedHtml }}
          />
        </pre>

        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onScroll={syncScroll}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          aria-label={ariaLabel}
          className="code-editor-textarea font-mono-code absolute inset-0 h-full w-full overflow-auto px-4 py-4 text-[13px] leading-[1.65]"
        />
      </div>
    </div>
  );
}
