import type { HelpArticle } from '@/lib/help/articles';

export function HelpArticleBody({ article }: { article: HelpArticle }) {
  return (
    <div className='space-y-8'>
      {article.sections.map((section, index) => (
        <section key={index}>
          {section.heading ? (
            <h2 className='mb-3 text-xl font-semibold text-foreground'>{section.heading}</h2>
          ) : null}
          {(section.paragraphs ?? []).map((paragraph, i) => (
            <p
              key={i}
              className='text-muted-foreground leading-relaxed [&:not(:last-child)]:mb-3'
            >
              {paragraph}
            </p>
          ))}
          {section.bullets ? (
            <ul className='mt-3 list-disc space-y-2 pl-6 text-muted-foreground'>
              {section.bullets.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : null}
        </section>
      ))}
    </div>
  );
}