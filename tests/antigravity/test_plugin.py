"""Validate the native package, its MCP entry point, and Antigravity lifecycle."""

import json
import os
import queue
from pathlib import Path
import shutil
import subprocess
import tempfile
import threading
import unittest


PLUGIN = Path(__file__).resolve().parents[2] / "antigravity"
AGY = shutil.which("agy")
SERVER = "tokensave-antigravity"


def load_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def isolated_env(home):
    return {**os.environ, "HOME": str(home), "USERPROFILE": str(home),
            "XDG_CONFIG_HOME": str(home / "config"), "XDG_DATA_HOME": str(home / "data"),
            "TOKENSAVE_DISABLE_SERVER": "false"}


class AntigravityTests(unittest.TestCase):
    def test_native_plugin_components(self):
        manifest = load_json(PLUGIN / "plugin.json")
        self.assertEqual(manifest["name"], "tokensave")
        self.assertRegex(manifest["version"], r"^\d+\.\d+\.\d+$")
        self.assertEqual(load_json(PLUGIN / "mcp_config.json"), {
            "mcpServers": {"graph": {"command": SERVER, "args": []}},
        })
        self.assertTrue((PLUGIN / "rules/AGENTS.md").is_file())
        self.assertTrue((PLUGIN / "skills/tokensave-code-exploration/SKILL.md").is_file())

    @unittest.skipUnless(shutil.which(SERVER), "native MCP server is required")
    def test_mcp_tools_with_an_explicit_workspace_root(self):
        with tempfile.TemporaryDirectory(prefix="tokensave agy ") as temp:
            home = Path(temp)
            project = home / "project with spaces"
            project.mkdir()
            (project / "example.py").write_text("def marker_symbol():\n    return 42\n", encoding="utf-8")
            server_config = load_json(PLUGIN / "mcp_config.json")["mcpServers"]["graph"]
            command = [server_config["command"], *server_config["args"]]
            with subprocess.Popen(command, cwd=home, env=isolated_env(home), stdin=subprocess.PIPE,
                                  stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True,
                                  encoding="utf-8") as server:
                messages = queue.Queue()

                def receive():
                    for line in server.stdout:
                        messages.put(line)
                    messages.put(None)

                reader = threading.Thread(target=receive, daemon=True)
                reader.start()

                def send(message):
                    server.stdin.write(json.dumps({"jsonrpc": "2.0", **message}) + "\n")
                    server.stdin.flush()

                def call(request_id, method, params):
                    send({"id": request_id, "method": method, "params": params})
                    while True:
                        line = messages.get(timeout=30)
                        self.assertIsNotNone(line, "native MCP server exited")
                        message = json.loads(line)
                        if message.get("method") == "roots/list":
                            send({"id": message["id"], "result": {"roots": [{"uri": project.as_uri()}]}})
                        elif message.get("id") == request_id:
                            self.assertNotIn("error", message)
                            return message["result"]

                try:
                    init = call(1, "initialize", {
                        "protocolVersion": "2025-11-25", "capabilities": {"roots": {}},
                        "clientInfo": {"name": "antigravity-plugin-test", "version": "0.1"},
                    })
                    self.assertIn("serverInfo", init)
                    send({"method": "notifications/initialized"})
                    tools = {tool["name"] for tool in call(2, "tools/list", {})["tools"]}
                    self.assertTrue({"tokensave_search", "tokensave_context"} <= tools)
                    self.assertFalse((project / ".tokensave").exists())
                    created = call(3, "tools/call", {"name": "tokensave_init", "arguments": {
                        "path": str(project), "allow_non_git": True,
                    }})
                    self.assertFalse(created.get("isError"), created)
                    search = call(4, "tools/call", {"name": "tokensave_search", "arguments": {
                        "query": "marker_symbol", "graph_root": str(project),
                    }})
                    self.assertFalse(search.get("isError"), search)
                    self.assertIn("example.py", json.dumps(search))
                finally:
                    server.stdin.close()
                    try:
                        server.wait(timeout=10)
                    except subprocess.TimeoutExpired:
                        server.kill()
                    reader.join(timeout=10)

    @unittest.skipUnless(AGY, "Antigravity CLI is required")
    def test_host_validate_install_upgrade_disable_and_uninstall(self):
        with tempfile.TemporaryDirectory(prefix="tokensave agy ") as temp:
            home = Path(temp)
            env = isolated_env(home)

            def agy(*args):
                result = subprocess.run([AGY, *args], env=env, cwd=home, capture_output=True,
                                        text=True, timeout=30)
                self.assertEqual(result.returncode, 0, result.stderr + result.stdout)
                return result.stdout

            def plugin():
                entry, = json.loads(agy("plugin", "list", "--json"))
                self.assertEqual(entry["name"], "tokensave")
                return entry

            agy("plugin", "validate", "--strict", str(PLUGIN))
            agy("mcp", "add", "tokensave", "tokensave", "serve")
            agy("plugin", "install", str(PLUGIN))
            entry = plugin()
            self.assertEqual(entry["mcpServers"], ["graph"])
            self.assertEqual(entry["skills"], ["tokensave-code-exploration"])
            self.assertEqual(entry["rules"], ["AGENTS.md"])

            update = home / "updated preview"
            shutil.copytree(PLUGIN, update, ignore=shutil.ignore_patterns("target"))
            manifest = load_json(update / "plugin.json")
            version = manifest["version"].split(".")
            version[-1] = str(int(version[-1]) + 1)
            manifest["version"] = ".".join(version)
            (update / "plugin.json").write_text(json.dumps(manifest), encoding="utf-8")
            agy("plugin", "install", str(update))
            self.assertEqual(plugin()["version"], manifest["version"])
            agy("plugin", "disable", "tokensave")
            self.assertFalse(plugin()["enabled"])
            agy("plugin", "enable", "tokensave")
            self.assertTrue(plugin()["enabled"])
            agy("plugin", "uninstall", "tokensave")
            self.assertFalse(json.loads(agy("plugin", "list", "--json")))
            self.assertIn("tokensave serve", agy("mcp", "list"))


if __name__ == "__main__":
    unittest.main()
