import type { ReactNode } from 'react';

/** Neutral chat mock for marketing — not tied to any vendor UI. */

export function AgentChatMock({ className = '' }: { className?: string }) {
  return (
    <div className={`landing-agent-chat landing-reveal ${className}`} aria-hidden>
      <p className='landing-agent-chat-label'>Talking to your agent</p>
      <div className='landing-agent-thread'>
        <ChatBubble side='user' stagger={0}>
          I spent $64 at Costco on groceries.
        </ChatBubble>
        <ChatBubble side='agent' stagger={1}>
          Logged under <strong>Food › Groceries</strong> in December. You have{' '}
          <strong>$36 left</strong> in that envelope this month.
        </ChatBubble>
      </div>
    </div>
  );
}

function ChatBubble({
  side,
  stagger,
  children,
}: {
  side: 'user' | 'agent';
  stagger: number;
  children: ReactNode;
}) {
  return (
    <p
      className={`landing-agent-bubble landing-agent-bubble-${side}`}
      style={{ '--landing-stagger': `${stagger * 70}ms` } as React.CSSProperties}
    >
      <span className='landing-agent-speaker'>{side === 'user' ? 'You' : 'Your agent'}</span>
      <span className='landing-agent-text'>{children}</span>
    </p>
  );
}