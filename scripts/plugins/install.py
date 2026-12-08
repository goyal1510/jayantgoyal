"""Install this checkout's plugin into the current user's Codex configuration."""

import argparse
import json
import shlex
import shutil
import subprocess
from pathlib import Path


def install_plugin(repository: Path, dry_run: bool = False) -> None:
    """Register a local marketplace, then install through the official CLI.

    Codex owns user configuration and its plugin cache. This installer never
    edits those files directly, fetches source, or installs app dependencies.
    """
    marketplace = json.loads(
        (repository / ".agents/plugins/marketplace.json").read_text()
    )
    manifest = json.loads((repository / "plugins/jayantgoyal/plugin.json").read_text())
    selector = f"{manifest['name']}@{marketplace['name']}"
    commands = (
        ["codex", "plugin", "marketplace", "add", str(repository)],
        ["codex", "plugin", "add", selector],
    )
    if dry_run:
        for command in commands:
            print(shlex.join(command))
        return
    if not shutil.which("codex"):
        raise RuntimeError(
            "Codex CLI is required. Install it from https://developers.openai.com/codex/cli/ "
            "and make sure codex is available on PATH."
        )
    for command in commands:
        subprocess.run(command, cwd=repository, check=True)
    print(
        "Installed jayantgoyal.com for this Codex user. Start a new Codex session "
        "or restart the desktop app, then use $jayantgoyal. Code questions "
        "can use an assigned checkout or public GitHub through the session source-reading tools."
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dry-run", action="store_true", help="Print commands without installing")
    arguments = parser.parse_args()
    try:
        install_plugin(Path(__file__).resolve().parents[2], arguments.dry_run)
    except (RuntimeError, subprocess.CalledProcessError) as error:
        parser.exit(1, f"Plugin installation failed: {error}\n")
