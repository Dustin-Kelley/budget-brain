import assert from 'node:assert/strict';
import test from 'node:test';
import { createBudgetBrainMcpServer } from './createServer';
import {
  clearMcpWriteToolRegistry,
  getRegisteredMcpWriteTools,
  inputSchemaKeys,
} from './writeToolRegistry';

test('MCP write tool schemas match REST handler field allowlists', () => {
  clearMcpWriteToolRegistry();
  createBudgetBrainMcpServer(() => null);

  const tools = getRegisteredMcpWriteTools();
  assert.ok(tools.length > 0, 'expected registered write tools');

  for (const { name, inputSchema, parity } of tools) {
    const schemaKeys = inputSchemaKeys(inputSchema);
    const allowed = new Set([
      ...(parity.pathParams ?? []),
      ...(parity.mcpOnlyFields ?? []),
      ...parity.apiHandlerFields,
      ...Object.keys(parity.aliases ?? {}),
    ]);
    for (const key of schemaKeys) {
      assert.ok(
        allowed.has(key),
        `${name}: schema advertises "${key}" but handler parity does not list it`,
      );
    }
    if (parity.aliases) {
      for (const alias of Object.keys(parity.aliases)) {
        assert.ok(
          schemaKeys.includes(alias),
          `${name}: alias ${alias} is documented in parity but missing from the Zod schema`,
        );
      }
    }
  }
});