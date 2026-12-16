// Tests for opencode/tokensave-guardrail.ts.
// Run with Node 22.6+: node --experimental-strip-types --test tests/opencode/
// Needs no OpenCode installation, no TokenSave installation and no packages.
// A fake `tokensave` shell script is put first on PATH, so the relay cases need
// a POSIX shell and are skipped on Windows; the fail-open cases run everywhere.
import assert from "node:assert/strict";
import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { test } from "node:test";

import plugin from "../../opencode/tokensave-guardrail.ts";

const POSIX = process.platform !== "win32";
const PROJECT_DIR = "/work/project";
const HOOK_COMMAND = "hook-opencode-pre-tool-use";
const ORIGINAL_PATH = process.env.PATH;

/**
 * Puts a fake `tokensave` first on PATH. It answers the `{}` probe with
 * `probeExit`, and every other payload with `relayExit` and `reason` on
 * stderr after `sleep` seconds. It records its arguments and last stdin.
 */
function fakeTokensave({ probeExit = 0, relayExit = 0, reason = "", sleep = 0 } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "ts-opencode-"));
  const script = [
    "#!/bin/sh",
    `printf '%s\\n' "$*" >> "${dir}/args"`,
    `input=$(cat)`,
    `if [ "$input" = "{}" ]; then exit ${probeExit}; fi`,
    `printf '%s' "$input" > "${dir}/stdin"`,
    sleep ? `sleep ${sleep}` : "",
    reason ? `printf '%s' '${reason}' >&2` : "",
    `exit ${relayExit}`,
    "",
  ].join("\n");
  const bin = join(dir, "tokensave");
  writeFileSync(bin, script);
  chmodSync(bin, 0o755);
  process.env.PATH = `${dir}${delimiter}${ORIGINAL_PATH}`;
  return dir;
}

/** PATH without any `tokensave`. */
function noTokensave() {
  process.env.PATH = mkdtempSync(join(tmpdir(), "ts-opencode-empty-"));
}

function restorePath() {
  process.env.PATH = ORIGINAL_PATH;
}

/** OpenCode 2: runs `setup` against a fake context, returns the registered hook. */
async function v2Hook() {
  const registered = [];
  await plugin.setup({
    location: { directory: PROJECT_DIR },
    tool: {
      hook: async (name, callback) => {
        registered.push(name);
        assert.equal(name, "execute.before");
        return { dispose() {} };
      },
    },
  });
  assert.deepEqual(registered, ["execute.before"]);
  let callback;
  await plugin.setup({
    location: { directory: PROJECT_DIR },
    tool: { hook: async (_name, cb) => { callback = cb; } },
  });
  return (tool, args, sessionID) => callback({ tool, input: args, sessionID });
}

/** OpenCode 1: calls `server`, returns the `tool.execute.before` hook. */
async function v1Hook() {
  const hooks = await plugin.server({ directory: PROJECT_DIR });
  const before = hooks["tool.execute.before"];
  assert.equal(typeof before, "function");
  return (tool, args, sessionID) => before({ tool, sessionID }, { args });
}

test("the module exports one object with an id, setup and server", () => {
  assert.equal(typeof plugin.id, "string");
  assert.equal(typeof plugin.setup, "function");
  assert.equal(typeof plugin.server, "function");
});

for (const [major, load, shell] of [["OpenCode 2", v2Hook, "shell"], ["OpenCode 1", v1Hook, "bash"]]) {
  test(`${major}: every call passes when tokensave is not installed`, async () => {
    noTokensave();
    try {
      const call = await load();
      for (const tool of ["grep", "glob", shell]) {
        assert.equal(await call(tool, { pattern: "Sym" }, "s"), undefined);
      }
    } finally {
      restorePath();
    }
  });

  test(`${major}: a guarded call is relayed and blocked on exit 2`, { skip: !POSIX }, async () => {
    const dir = fakeTokensave({ relayExit: 2, reason: "STOP: use tokensave_search" });
    try {
      const call = await load();
      const args = { command: "grep -rn my_function src" };
      await assert.rejects(call(shell, args, "ses_1"), { message: "STOP: use tokensave_search" });
      const invocations = readFileSync(join(dir, "args"), "utf8").trim().split("\n");
      assert.deepEqual(invocations, [HOOK_COMMAND, HOOK_COMMAND], "one probe, one relay");
      assert.deepEqual(JSON.parse(readFileSync(join(dir, "stdin"), "utf8")), {
        tool: shell,
        args,
        cwd: PROJECT_DIR,
        session_id: "ses_1",
      });
    } finally {
      restorePath();
    }
  });

  test(`${major}: unguarded tools are never relayed`, { skip: !POSIX }, async () => {
    const dir = fakeTokensave({ relayExit: 2, reason: "blocked" });
    try {
      const call = await load();
      for (const tool of ["read", "edit", "execute", "tokensave_tokensave_search"]) {
        assert.equal(await call(tool, { pattern: "Sym" }), undefined);
      }
      assert.equal(existsSync(join(dir, "args")), false, "tokensave was not started");
    } finally {
      restorePath();
    }
  });
}

test("a CLI without the hook command disables the guard", { skip: !POSIX }, async () => {
  // An older CLI rejects the unknown subcommand with exit 2, like a block.
  const dir = fakeTokensave({ probeExit: 2, relayExit: 2, reason: "unrecognized subcommand" });
  try {
    const call = await v2Hook();
    assert.equal(await call("grep", { pattern: "Sym" }), undefined);
    assert.equal(await call("grep", { pattern: "Other" }), undefined);
    assert.equal(existsSync(join(dir, "stdin")), false, "no relay after a failed probe");
    const probes = readFileSync(join(dir, "args"), "utf8").trim().split("\n");
    assert.equal(probes.length, 1, "the probe runs once per load");
  } finally {
    restorePath();
  }
});

test("a block without a reason uses the default message", { skip: !POSIX }, async () => {
  fakeTokensave({ relayExit: 2 });
  try {
    const call = await v2Hook();
    await assert.rejects(call("glob", { pattern: "*.rs" }), /TokenSave MCP tools/);
  } finally {
    restorePath();
  }
});

test("any exit status other than 2 lets the call through", { skip: !POSIX }, async () => {
  for (const relayExit of [0, 1, 3]) {
    fakeTokensave({ relayExit, reason: "ignored" });
    try {
      const call = await v1Hook();
      assert.equal(await call("grep", { pattern: "Sym" }), undefined);
    } finally {
      restorePath();
    }
  }
});

test("missing arguments are sent as an empty object", { skip: !POSIX }, async () => {
  const dir = fakeTokensave();
  try {
    const call = await v2Hook();
    assert.equal(await call("grep", undefined), undefined);
    assert.deepEqual(JSON.parse(readFileSync(join(dir, "stdin"), "utf8")).args, {});
  } finally {
    restorePath();
  }
});

test("a relay that exceeds its timeout lets the call through", { skip: !POSIX, timeout: 30_000 }, async () => {
  fakeTokensave({ relayExit: 2, reason: "too late", sleep: 15 });
  try {
    const call = await v2Hook();
    assert.equal(await call("grep", { pattern: "Sym" }), undefined);
  } finally {
    restorePath();
  }
});
