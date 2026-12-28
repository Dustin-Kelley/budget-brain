'use client';

import { useState } from 'react';

export function CopyBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className='api-docs-code-wrap'>
      <pre className='api-docs-code'>
        <code>{code}</code>
      </pre>
      <button
        type='button'
        className='api-docs-copy'
        onClick={onCopy}
        aria-live='polite'
      >
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  );
}