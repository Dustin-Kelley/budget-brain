import type { ReactNode } from 'react';

/** Render simple `**bold**` segments from release-please bullets for end users. */
export function renderChangelogItem(text: string): ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={index} className='font-semibold text-foreground'>
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}