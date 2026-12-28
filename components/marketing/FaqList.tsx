import { FAQ_ITEMS } from '@/lib/seo/faq';

export function FaqList({
  heading = 'Questions people ask',
  intro = 'Short answers about the app, agents, and your data.',
}: {
  heading?: string;
  intro?: string;
}) {
  return (
    <section id='faq' className='landing-shell scroll-mt-20 pb-16 md:pb-20'>
      <div className='mx-auto max-w-2xl text-center'>
        <h2 className='landing-h2'>{heading}</h2>
        <p className='landing-sub mx-auto mt-3 max-w-lg'>{intro}</p>
      </div>
      <div className='landing-faq mx-auto mt-10 max-w-3xl'>
        {FAQ_ITEMS.map((item) => (
          <details key={item.question} className='landing-faq-item'>
            <summary>{item.question}</summary>
            <p>{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
