/**
 * TokenSave search guardrail for OpenCode.
 *
 * Before a native `grep`, `glob`, `bash` (OpenCode 1) or `shell` (OpenCode 2)
 * call, the plugin asks `tokensave hook-opencode-pre-tool-use` and blocks the
 * call when it exits 2, so code-symbol searches go to the TokenSave MCP tools.
 * The decision logic lives in TokenSave; this file only relays.
 *
 * One default export serves both majors: OpenCode 2 calls `setup(ctx)`,
 * OpenCode 1.18.29 and newer call `server(input)`. The object is what
 * `Plugin.define` from `@opencode/plugin` returns unchanged, so the plugin has
 * no package dependency.
 *
 * Fail open: when TokenSave is missing, too old, slow or failing, every call
 * goes through. The guardrail must never leave OpenCode unable to work.
 *
 * The module exports only the default object: OpenCode 1 calls every exported
 * function as a plugin, so helpers stay private.
 */

import { spawn } from "node:child_process";

// ---------------------------------------------------------------------------
// Constants. Kept in this file on purpose: users install the plugin by copying
// this one file into an OpenCode plugin directory, where a sibling module
// would not be copied and would itself be loaded as a plugin.
// ---------------------------------------------------------------------------

/** Stable plugin id OpenCode 2 requires. */
const PLUGIN_ID = "tokensave.guardrail";

/** TokenSave executable, resolved from `PATH`; the plugin never installs it. */
const TOKENSAVE_COMMAND = "tokensave";

/** CLI command that decides whether a native search is redirected (tokensave-cli#1447). */
const HOOK_COMMAND = "hook-opencode-pre-tool-use";

/** Payload the load-time probe sends; a CLI with the command answers exit 0. */
const PROBE_PAYLOAD = "{}";

/** Exit status with which the CLI asks to block the call. */
const BLOCK_EXIT_CODE = 2;

/** Upper bound for the one-off probe at load. */
const PROBE_TIMEOUT_MS = 5_000;

/** Upper bound for one relayed decision; on expiry the call passes. */
const RELAY_TIMEOUT_MS = 10_000;

/**
 * Native tools whose arguments the CLI classifies. OpenCode 1 names the
 * shell tool `bash`, OpenCode 2 names it `shell`; every other tool passes.
 */
const GUARDED_TOOLS: ReadonlySet<string> = new Set(["bash", "shell", "glob", "grep"]);

/** Used when the CLI blocks without printing a reason. */
const DEFAULT_BLOCK_REASON =
  "This search looks like a code-symbol lookup; use the TokenSave MCP tools.";

// ---------------------------------------------------------------------------

/** Outcome of one CLI run; `code` is null when the process did not complete. */
interface RunResult {
  code: number | null;
  stderr: string;
}

/** Runs the hook command with `stdin`, resolving (never rejecting) within `timeoutMs`. */
type Runner = (stdin: string, timeoutMs: number) => Promise<RunResult>;

/** A guarded call as both OpenCode majors describe it. */
interface ToolCall {
  tool: string;
  args: unknown;
  sessionID?: string;
}

/**
 * Runs `tokensave hook-opencode-pre-tool-use` from `PATH` with an argument
 * array and no shell, so model-controlled arguments only ever travel as JSON
 * on stdin. Spawn errors and timeouts resolve with `code: null`.
 */
const runTokensave: Runner = (stdin, timeoutMs) =>
  new Promise((resolve) => {
    let stderr = "";
    let settled = false;
    const finish = (code: number | null) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve({ code, stderr });
      }
    };
    let child: ReturnType<typeof spawn>;
    try {
      child = spawn(TOKENSAVE_COMMAND, [HOOK_COMMAND], {
        stdio: ["pipe", "ignore", "pipe"],
        shell: false,
        windowsHide: true,
      });
    } catch {
      resolve({ code: null, stderr });
      return;
    }
    const timer = setTimeout(() => {
      child.kill();
      finish(null);
    }, timeoutMs);
    child.stderr?.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    child.on("error", () => finish(null));
    child.on("close", (code: number | null) => finish(code));
    child.stdin?.on("error", () => finish(null));
    child.stdin?.end(stdin);
  });

/**
 * Builds the guard shared by both entry points. The CLI is probed once, on
 * the first guarded call, and the result is kept for the plugin's lifetime:
 * a CLI without the command (where clap also exits 2) disables the guard
 * instead of blocking every search.
 */
function createGuard(directory: string | undefined, run: Runner = runTokensave) {
  let enabled: Promise<boolean> | undefined;
  const isEnabled = () => {
    enabled ??= run(PROBE_PAYLOAD, PROBE_TIMEOUT_MS).then((r) => r.code === 0);
    return enabled;
  };

  return async (call: ToolCall): Promise<void> => {
    if (!GUARDED_TOOLS.has(call.tool) || !(await isEnabled())) {
      return;
    }
    const envelope = JSON.stringify({
      tool: call.tool,
      args: call.args ?? {},
      cwd: directory ?? process.cwd(),
      session_id: call.sessionID,
    });
    const { code, stderr } = await run(envelope, RELAY_TIMEOUT_MS);
    if (code === BLOCK_EXIT_CODE) {
      throw new Error(stderr.trim() || DEFAULT_BLOCK_REASON);
    }
  };
}

/** The OpenCode 2 `execute.before` event fields the plugin reads. */
interface ExecuteBefore {
  tool: string;
  sessionID?: string;
  input: unknown;
}

/** The parts of the OpenCode 2 plugin context the plugin uses. */
interface SetupContext {
  location?: { directory?: string };
  tool: {
    hook: (name: "execute.before", callback: (event: ExecuteBefore) => Promise<void>) => Promise<unknown>;
  };
}

export default {
  id: PLUGIN_ID,

  /** OpenCode 2 entry point. */
  async setup(ctx: SetupContext) {
    const guard = createGuard(ctx.location?.directory);
    await ctx.tool.hook("execute.before", (event) =>
      guard({ tool: event.tool, args: event.input, sessionID: event.sessionID }),
    );
  },

  /** OpenCode 1 entry point (1.18.29 and newer). */
  async server(input: { directory?: string }) {
    const guard = createGuard(input?.directory);
    return {
      "tool.execute.before": (
        call: { tool: string; sessionID?: string },
        output: { args?: unknown },
      ) => guard({ tool: call.tool, args: output?.args, sessionID: call.sessionID }),
    };
  },
};
