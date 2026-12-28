import type { z } from 'zod';

export type McpWriteToolParity = {
  /** Keys removed from the tool args before the REST handler body (ids in the path). */
  pathParams?: string[];
  /** Fields the REST handler accepts on the JSON body (after MCP maps aliases / adds derived fields). */
  apiHandlerFields: string[];
  /** MCP schema key → API body key */
  aliases?: Record<string, string>;
  /** Schema keys handled only inside the MCP handler (never sent to REST). */
  mcpOnlyFields?: string[];
};

export type RegisteredMcpWriteTool = {
  name: string;
  inputSchema: Record<string, z.ZodTypeAny>;
  parity: McpWriteToolParity;
};

const registry: RegisteredMcpWriteTool[] = [];

export function recordMcpWriteTool(entry: RegisteredMcpWriteTool) {
  registry.push(entry);
}

export function getRegisteredMcpWriteTools() {
  return registry;
}

export function clearMcpWriteToolRegistry() {
  registry.length = 0;
}

export function inputSchemaKeys(inputSchema: Record<string, z.ZodTypeAny>) {
  return Object.keys(inputSchema);
}