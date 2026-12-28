'use client';

import { useId, useState } from 'react';

export function CopyBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const statusId = useId();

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
        aria-describedby={statusId}
      >
        {copied ? 'Copied' : 'Copy'}
      </button>
      <p id={statusId} className='sr-only' aria-live='polite' aria-atomic='true'>
        {copied ? 'Copied to clipboard' : ''}
      </p>
    </div>
  );
}