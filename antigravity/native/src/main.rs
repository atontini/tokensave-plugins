use std::process;

use tokensave_mcp::serve::{self, DefaultServeHost, ServeOptions};

#[tokio::main]
async fn main() {
    let code = match serve::run(ServeOptions::default(), &DefaultServeHost).await {
        Ok(()) => 0,
        Err(error) => {
            eprintln!("[tokensave-antigravity] MCP server failed: {error}");
            1
        }
    };
    // The shared serve loop flushes stdout and shuts down the server. Exit
    // before Tokio waits for an uncancellable blocking stdin read.
    process::exit(code);
}
