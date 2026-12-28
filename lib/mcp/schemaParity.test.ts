import assert from 'node:assert/strict';
import test from 'node:test';
import { MCP_WRITE_TOOL_SPECS } from './writeToolSpecs';

test('MCP write tools map every advertised field to API allowlists or MCP-only keys', () => {
  for (const [name, spec] of Object.entries(MCP_WRITE_TOOL_SPECS)) {
    const allowed = new Set([
      ...(spec.mcpOnlyKeys ?? []),
      ...spec.apiBodyKeys,
      ...Object.keys(spec.aliases ?? {}),
    ]);
    for (const key of spec.mcpInputKeys) {
      assert.ok(
        allowed.has(key),
        `${name}: MCP schema key "${key}" is not in apiBodyKeys, mcpOnlyKeys, or aliases`,
      );
    }

    if (spec.aliases) {
      for (const [alias, canonical] of Object.entries(spec.aliases)) {
        assert.ok(
          spec.apiBodyKeys.includes(canonical) || spec.mcpInputKeys.includes(canonical),
          `${name}: alias ${alias} → ${canonical} but canonical is not accepted`,
        );
      }
    }
  }
});