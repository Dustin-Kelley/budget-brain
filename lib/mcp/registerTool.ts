import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { ToolAnnotations } from '@modelcontextprotocol/sdk/types.js';
import type { z } from 'zod';

type ToolResult = {
  content: { type: 'text'; text: string }[];
  isError?: boolean;
};

export function registerBudgetTool(
  server: McpServer,
  name: string,
  config: {
    title?: string;
    description?: string;
    inputSchema?: Record<string, z.ZodTypeAny>;
    annotations?: ToolAnnotations;
  },
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  handler: (args: any) => Promise<ToolResult>,
) {
  // The SDK's registerTool generics explode with Zod 3. Keep runtime checks in handlers.
  (server.registerTool as (n: string, c: unknown, h: unknown) => void)(name, config, handler);
}