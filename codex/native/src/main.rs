use std::{path::PathBuf, process};

use tokensave_mcp::serve::{self, ServeHost, ServeOptions};

struct CodexHost;

impl ServeHost for CodexHost {
    fn lifecycle_roots(&self) -> Vec<PathBuf> {
        // Codex starts stdio servers in the session directory and does not
        // advertise MCP roots. Let TokenSave authorize explicit lifecycle
        // operations relative to that directory when it is in a Git worktree.
        std::env::current_dir()
            .ok()
            .filter(|cwd| tokensave_core::config::is_inside_git_repo(cwd))
            .into_iter()
            .collect()
    }
}

fn main() {
    let result = tokio::runtime::Builder::new_multi_thread()
        .enable_all()
        .build();
    let code = match result {
        Ok(runtime) => {
            let result = runtime.block_on(serve::run(ServeOptions::default(), &CodexHost));
            // Stdin can still have an uncancellable blocking read after serving.
            // Keep the runtime alive until process exit, as required by serve::run.
            std::mem::forget(runtime);
            match result {
                Ok(()) => 0,
                Err(error) => {
                    eprintln!("[tokensave-codex] MCP server failed: {error}");
                    1
                }
            }
        }
        Err(error) => {
            eprintln!("[tokensave-codex] cannot start the async runtime: {error}");
            1
        }
    };
    process::exit(code);
}
