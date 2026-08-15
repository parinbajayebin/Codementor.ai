import React, { useEffect, useRef, useState } from 'react';
import { X, Copy, Check, FileCode, Target, Hash } from 'lucide-react';
import { PrismAsyncLight as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';

/**
 * Map backend language strings to react-syntax-highlighter language identifiers.
 * Falls back to "text" if unknown.
 */
const LANG_MAP = {
  python: 'python',
  javascript: 'javascript',
  jsx: 'jsx',
  typescript: 'typescript',
  tsx: 'tsx',
  java: 'java',
  c: 'c',
  cpp: 'cpp',
  csharp: 'csharp',
  go: 'go',
  rust: 'rust',
  ruby: 'ruby',
  php: 'php',
  swift: 'swift',
  kotlin: 'kotlin',
  scala: 'scala',
  r: 'r',
  lua: 'lua',
  bash: 'bash',
  powershell: 'powershell',
  sql: 'sql',
  html: 'html',
  css: 'css',
  scss: 'scss',
  less: 'less',
  xml: 'xml',
  json: 'json',
  yaml: 'yaml',
  toml: 'toml',
  ini: 'ini',
  markdown: 'markdown',
  dockerfile: 'dockerfile',
  makefile: 'makefile',
  text: 'text',
};

/** Custom one-dark theme overrides to match our Neo-Brutalist cards */
const customStyle = {
  ...oneDark,
  'pre[class*="language-"]': {
    ...oneDark['pre[class*="language-"]'],
    margin: 0,
    padding: '1.25rem',
    fontSize: '0.8rem',
    lineHeight: '1.7',
    background: '#1a1b26',
    border: 'none',
    borderRadius: 0,
  },
  'code[class*="language-"]': {
    ...oneDark['code[class*="language-"]'],
    fontSize: '0.8rem',
    fontFamily: "'JetBrains Mono', monospace",
  },
};

export default function CitationModal({ citation, onClose }) {
  const [copied, setCopied] = useState(false);

  const dialogRef = useRef(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);
  if (!citation) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(citation.content_preview || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const lang = LANG_MAP[citation.language] || LANG_MAP['text'] || 'text';
  const langLabel = (citation.language || 'text').toUpperCase();

  const similarity = Number(citation.relevance_score).toFixed(2);

  return (
    <dialog
      ref={dialogRef}
      className="source-dialog"
      aria-labelledby="source-dialog-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="source-content cyber-card flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 bg-emerald-50 border-b border-gray-200 shrink-0">
          <div className="flex items-center gap-3">
            <span id="source-dialog-title" className="text-sm font-bold flex items-center gap-2">
              <FileCode size={18} /> Source {citation.source_number}
            </span>
            <span className="cyber-badge cyber-badge-purple text-[10px]">
              {langLabel}
            </span>
          </div>
          <button 
            onClick={onClose}
            aria-label="Close source preview"
            className="cyber-btn cyber-btn-pink py-1 px-2 text-xs"
            style={{ marginBottom: 0 }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 space-y-5 font-mono text-xs overflow-y-auto flex-1">
          
          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 border border-gray-200 bg-gray-50 rounded-xl">
            <div><dt className="text-gray-600">File path</dt><dd className="font-semibold break-all">{citation.file_path}</dd></div>
            <div><dt className="text-gray-600">Lines</dt><dd className="flex items-center gap-1"><Hash size={12} />{citation.start_line}–{citation.end_line}</dd></div>
            <div><dt className="text-gray-600">Vector similarity</dt><dd title="Cosine similarity between query and snippet vectors">{similarity}</dd></div>
          </dl>

          {/* Syntax Highlighted Code Block */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-black text-black flex items-center gap-2">
                <Target size={14} className="text-purple-700" /> 
                Code snippet
                <span className="cyber-badge cyber-badge-cyan text-[9px]" style={{ marginBottom: 0 }}>
                  {langLabel} • L{citation.start_line}–L{citation.end_line}
                </span>
              </span>
              <button 
                onClick={handleCopy} 
                className="cyber-btn text-xs py-1.5 px-4 bg-white"
                style={{ marginBottom: 0 }}
              >
                {copied ? <Check size={14} className="text-green-700" /> : <Copy size={14} />}
                {copied ? 'Copied' : 'Copy code'}
              </button>
            </div>

            <div className="border border-gray-200 rounded-xl overflow-hidden">
              {/* File path tab bar */}
              <div className="bg-gray-900 text-gray-400 px-4 py-2 text-[11px] font-mono font-bold flex items-center justify-between border-b border-gray-700">
                <span>{citation.file_path}</span>
                <span className="text-gray-300">Lines {citation.start_line}–{citation.end_line}</span>
              </div>

              {/* Syntax highlighted code */}
              <div className="max-h-[350px] overflow-auto">
                <SyntaxHighlighter
                  language={lang}
                  style={customStyle}
                  showLineNumbers={true}
                  startingLineNumber={citation.start_line || 1}
                  wrapLongLines={true}
                  lineNumberStyle={{
                    minWidth: '3em',
                    paddingRight: '1em',
                    color: '#a8b3bd',
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: '0.7rem',
                    userSelect: 'none',
                  }}
                >
                  {citation.content_preview || '// No source code available'}
                </SyntaxHighlighter>
              </div>
            </div>
          </div>
        </div>

      </div>
    </dialog>
  );
}
