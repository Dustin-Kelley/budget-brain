import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { ToolAnnotations } from '@modelcontextprotocol/sdk/types.js';
import type { z } from 'zod';
import { recordMcpWriteTool, type McpWriteToolParity } from './writeToolRegistry';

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
    writeParity?: McpWriteToolParity;
  },
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  handler: (args: any) => Promise<ToolResult>,
) {
  if (config.writeParity && config.inputSchema) {
    recordMcpWriteTool({
      name,
      inputSchema: config.inputSchema,
      parity: config.writeParity,
    });
  }
  // The SDK's registerTool generics explode with Zod 3. Keep runtime checks in handlers.
  (server.registerTool as (n: string, c: unknown, h: unknown) => void)(name, config, handler);
}