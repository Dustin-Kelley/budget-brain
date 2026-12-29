'use client';

import { useEffect, useState } from 'react';

import type { CreatedApiKey } from '@/app/(app)/settings/apiKeyActions';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { mcpConnectorUrl } from '@/lib/app/publicOrigin';
import { buildAgentStarterPrompt } from '@/lib/onboarding/starterPrompt';

const MCP_URL = mcpConnectorUrl();

const MCP_STEPS = {
  claude: [
    'Open Claude Settings.',
    'Open Connectors, then Add custom connector.',
    'Paste the MCP URL, sign in to Budget Brain, and approve access.',
  ],
  chatgpt: [
    'Open ChatGPT connector or MCP settings.',
    'Add a custom connector with the same MCP URL.',
    'Sign in to Budget Brain when prompted and approve access.',
  ],
  grok: [
    'Open Grok connector or MCP settings.',
    'Add a custom connector with the MCP URL.',
    'Sign in to Budget Brain when prompted and approve access.',
  ],
} as const;

type AgentClient = keyof typeof MCP_STEPS;

export function OnboardingConnectStep({
  monthParam,
  apiKey,
  pending,
  copied,
  onCopy,
  onCreateKey,
  onBack,
  onFinish,
  onWaitForActivity,
  connectOnly = false,
}: {
  monthParam: string;
  apiKey: CreatedApiKey | null;
  pending: boolean;
  copied: 'key' | 'prompt' | 'mcp' | null;
  onCopy: (text: string, which: 'key' | 'prompt' | 'mcp') => void;
  onCreateKey: () => void;
  onBack: () => void;
  onFinish: (skippedConnect: boolean) => void;
  onWaitForActivity: () => void;
  connectOnly?: boolean;
}) {
  const [showApiKey, setShowApiKey] = useState(Boolean(apiKey));
  const [agentTab, setAgentTab] = useState<AgentClient>('claude');
  // Copy-click only: manual MCP setup cannot be detected client-side.
  const [mcpEngaged, setMcpEngaged] = useState(false);

  useEffect(() => {
    if (apiKey) setShowApiKey(true);
  }, [apiKey]);

  const month = monthParam || 'January-2026';
  const prompt = apiKey
    ? buildAgentStarterPrompt({
        apiToken: apiKey.token,
        monthParam: month,
        client: agentTab,
      })
    : '';

  return (
    <div>
      <h1 className='bb-title text-[22px]'>Connect your agent</h1>
      <p className='mt-2 text-[14px] leading-relaxed text-[var(--bb-sub)]'>
        Budget Brain speaks to agents over MCP with OAuth. That is the path we recommend.
      </p>

      <section className='mt-5 rounded-[var(--bb-radius)] border border-[var(--bb-line)] bg-[var(--bb-bg)] p-4'>
        <p className='text-[12px] font-medium uppercase tracking-[0.04em] text-[var(--bb-dim)]'>
          Recommended
        </p>
        <p className='mt-1 text-[14px] font-medium text-[var(--bb-text)]'>MCP connector</p>
        <div className='mt-3 flex flex-col gap-2 sm:flex-row sm:items-center'>
          <code className='min-w-0 flex-1 break-all rounded-[10px] border border-[var(--bb-line)] bg-[var(--bb-surface)] px-3 py-2 font-mono text-[12px] leading-snug text-[var(--bb-text)]'>
            {MCP_URL}
          </code>
          <Button
            type='button'
            variant='outline'
            size='sm'
            className='shrink-0 sm:min-w-[108px]'
            onClick={() => {
              setMcpEngaged(true);
              onCopy(MCP_URL, 'mcp');
            }}
          >
            {copied === 'mcp' ? 'Copied' : 'Copy URL'}
          </Button>
        </div>

        <Tabs
          value={agentTab}
          onValueChange={(value) => setAgentTab(value as AgentClient)}
          className='mt-4'
        >
          <TabsList className='grid h-auto w-full grid-cols-3 gap-0.5 p-1'>
            <TabsTrigger value='claude' className='text-[12px]'>
              Claude
            </TabsTrigger>
            <TabsTrigger value='chatgpt' className='text-[12px]'>
              ChatGPT
            </TabsTrigger>
            <TabsTrigger value='grok' className='text-[12px]'>
              Grok
            </TabsTrigger>
          </TabsList>
          {(['claude', 'chatgpt', 'grok'] as const).map((client) => (
            <TabsContent key={client} value={client} className='mt-3'>
              <ol className='list-decimal space-y-1.5 pl-4 text-[13px] leading-relaxed text-[var(--bb-sub)]'>
                {MCP_STEPS[client].map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ol>
            </TabsContent>
          ))}
        </Tabs>
      </section>

      <div className='mt-4'>
        {!showApiKey ? (
          <button
            type='button'
            className='text-[13px] font-medium text-[var(--bb-accent)] underline decoration-[color-mix(in_srgb,var(--bb-accent)_40%,transparent)] underline-offset-[3px] hover:text-[var(--bb-text)]'
            onClick={() => setShowApiKey(true)}
          >
            Use an API key instead
          </button>
        ) : (
          <section className='rounded-[var(--bb-radius)] border border-dashed border-[var(--bb-line)] p-4'>
            <p className='text-[12px] font-medium uppercase tracking-[0.04em] text-[var(--bb-dim)]'>
              Fallback
            </p>
            <p className='mt-1 text-[13px] text-[var(--bb-sub)]'>
              For clients that cannot use OAuth MCP. You get a scoped key and a starter prompt.
            </p>
            {!apiKey ? (
              <Button
                type='button'
                variant='outline'
                className='mt-3 w-full sm:w-auto'
                disabled={pending}
                onClick={onCreateKey}
              >
                Create API key
              </Button>
            ) : (
              <div className='mt-4 space-y-4'>
                <div className='rounded-[12px] border border-[var(--bb-line)] bg-[var(--bb-surface)] p-3'>
                  <p className='text-[12px] text-[var(--bb-dim)]'>Shown once — copy now</p>
                  <p
                    data-testid='onboarding-api-key-token'
                    className='mt-1 break-all font-mono text-[13px] text-[var(--bb-text)]'
                  >
                    {apiKey.token}
                  </p>
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    className='mt-3'
                    onClick={() => onCopy(apiKey.token, 'key')}
                  >
                    {copied === 'key' ? 'Copied' : 'Copy key'}
                  </Button>
                </div>

                <div>
                  <p className='text-[12px] text-[var(--bb-sub)]'>
                    Starter prompt for{' '}
                    <span className='font-medium text-[var(--bb-text)] capitalize'>{agentTab}</span>
                  </p>
                  <pre
                    data-testid='onboarding-starter-prompt'
                    className='mt-2 max-h-[min(240px,40vh)] overflow-y-auto whitespace-pre-wrap break-words rounded-[12px] border border-[var(--bb-line)] bg-[var(--bb-surface)] p-3 font-mono text-[11px] leading-relaxed text-[var(--bb-text)]'
                  >
                    {prompt}
                  </pre>
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    className='mt-2'
                    onClick={() => onCopy(prompt, 'prompt')}
                  >
                    {copied === 'prompt' ? 'Copied' : 'Copy prompt'}
                  </Button>
                </div>
              </div>
            )}
          </section>
        )}
      </div>

      <div className='mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between'>
        {connectOnly ? (
          <span className='hidden sm:block sm:min-w-[72px]' aria-hidden />
        ) : (
          <Button type='button' variant='outline' onClick={onBack} className='w-full sm:w-auto'>
            Back
          </Button>
        )}
        <div className='flex w-full flex-col gap-2 sm:w-auto sm:max-w-[340px] sm:items-stretch'>
          <div className='flex flex-col gap-1.5 sm:flex-row sm:items-start sm:gap-2'>
            <Button
              type='button'
              variant='outline'
              disabled={!apiKey}
              aria-describedby={apiKey ? undefined : 'onboarding-wait-hint'}
              className='w-full sm:min-w-0 sm:flex-1'
              onClick={onWaitForActivity}
            >
              Wait for agent activity
            </Button>
            <Button
              type='button'
              className='bb-solid w-full sm:min-w-0 sm:flex-1'
              disabled={pending}
              onClick={() => {
                const skippedConnect = !apiKey && !mcpEngaged;
                onFinish(skippedConnect);
              }}
            >
              Finish setup
            </Button>
          </div>
          {!apiKey ? (
            <p
              id='onboarding-wait-hint'
              className='text-center text-[12px] leading-snug text-[var(--bb-dim)] sm:text-left'
            >
              Create an API key to enable waiting. We poll for your agent&apos;s first budget
              change over the REST API.
            </p>
          ) : (
            <p className='text-center text-[12px] leading-snug text-[var(--bb-dim)] sm:text-left'>
              Waiting watches for the first write from your new API key.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}