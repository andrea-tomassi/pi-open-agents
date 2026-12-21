/**
 * Deferred tools must not be activated wholesale when an agent applies.
 *
 * Pi registers some tools (e.g. MCP tools exposed via pi-mcp-adapter with
 * directTools "search") with exposure "deferred": they cost nothing in the
 * prompt until tool search loads them. computeActiveTools previously
 * activated every registered tool under a wildcard permission, putting
 * hundreds of tool definitions into every request.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { computeActiveTools } from "../src/primary/executor.ts";
import type { AgentDefinition } from "../src/types.ts";

const DEFERRED = "mcp__n8n_mcp__search_workflows";

const tools = [
  { name: "read", exposure: "direct" },
  { name: "mcp", exposure: "direct" },
  { name: DEFERRED, exposure: "deferred" },
];

function agent(partial: Record<string, unknown>): AgentDefinition {
  return { name: "test", mode: "primary", ...partial } as AgentDefinition;
}

test("wildcard permission does not activate deferred tools", () => {
  const active = computeActiveTools(agent({ permission: { "*": "allow" } }), tools);
  assert.deepEqual(active, ["read", "mcp"]);
});

test("no restrictions does not activate deferred tools", () => {
  const active = computeActiveTools(agent({}), tools);
  assert.deepEqual(active, ["read", "mcp"]);
});

test("explicit allow rule for the tool activates a deferred tool", () => {
  const active = computeActiveTools(
    agent({ permission: { [DEFERRED]: "allow" } }),
    tools,
  );
  assert.ok(active.includes(DEFERRED));
});

test("tools whitelist activates a named deferred tool", () => {
  const active = computeActiveTools(agent({ tools: [DEFERRED] }), tools);
  assert.deepEqual(active, [DEFERRED]);
});

test("already-active deferred tools stay active", () => {
  const active = computeActiveTools(agent({}), tools, new Set([DEFERRED]));
  assert.deepEqual(active, ["read", "mcp", DEFERRED]);
});
