"""Validate the plugin's deliberately small skill metadata and packaged links."""

import json
import posixpath
import re
from urllib.parse import unquote


def metadata_scalar(value: str) -> str:
    """Read our single-line plain or JSON-quoted YAML string convention.

    This is an authoring check for this package, not a general YAML parser.
    Complex YAML is rejected rather than silently interpreted differently by hosts.
    """
    if value.startswith('"'):
        result = json.loads(value)
        if isinstance(result, str):
            return result
    elif (
        value
        and value.lower() not in ("null", "true", "false", "yes", "no", "on", "off", "~")
        and not re.fullmatch(r"[-+]?\d+(?:\.\d+)?", value)
        and not re.search(r"^[\[\]{},&*!|>'%@`]|:\s|\s#", value)
    ):
        return value
    raise ValueError("Plugin skill metadata must use a single-line string")


def validate_skills(files: dict[str, bytes], skills: tuple[str, ...]) -> None:
    """Check discoverable skill identity/UI and links using only release bytes."""
    for name in skills:
        source = f"skills/{name}/SKILL.md"
        markdown = files[source].decode("utf-8").replace("\r\n", "\n")
        match = re.match(r"\A---\n(.*?)\n---\n", markdown, re.DOTALL)
        if not match:
            raise ValueError(f"Missing skill frontmatter: {source}")
        frontmatter = {}
        for line in match[1].splitlines():
            key, separator, raw = line.partition(": ")
            if not separator or key not in ("name", "description") or key in frontmatter:
                raise ValueError(f"Unsupported skill frontmatter: {source}")
            frontmatter[key] = metadata_scalar(raw)
        if frontmatter.get("name") != name:
            raise ValueError(f"Skill name must match its directory: {source}")
        description = frontmatter.get("description", "")
        if not description.strip() or len(description) > 1024:
            raise ValueError(f"Invalid skill description: {source}")
        if not re.search(r"^# .+", markdown[match.end():], re.MULTILINE):
            raise ValueError(f"Missing skill heading: {source}")

        ui_path = f"skills/{name}/agents/openai.yaml"
        lines = files[ui_path].decode("utf-8").splitlines()
        if not lines or lines[0] != "interface:":
            raise ValueError(f"Missing skill interface: {ui_path}")
        ui = {}
        for line in lines[1:]:
            if not line.strip():
                continue
            key, separator, raw = line.strip().partition(": ")
            if not line.startswith("  ") or not separator or key in ui:
                raise ValueError(f"Invalid skill interface: {ui_path}")
            ui[key] = metadata_scalar(raw)
        if not ui.get("display_name", "").strip():
            raise ValueError(f"Missing skill display name: {ui_path}")
        if not 25 <= len(ui.get("short_description", "")) <= 64:
            raise ValueError(f"Invalid skill UI description: {ui_path}")
        if f"${name}" not in ui.get("default_prompt", ""):
            raise ValueError(f"Skill prompt must name its invocation: {ui_path}")

    for source, content in files.items():
        if not source.endswith(".md"):
            continue
        markdown = re.sub(r"```[\s\S]*?```", "", content.decode("utf-8"))
        for target in re.findall(r"\[[^\]]+\]\(([^)\s]+)\)", markdown):
            if re.match(r"^[a-z][a-z0-9+.-]*:", target, re.IGNORECASE) or target.startswith("#"):
                continue
            path = unquote(re.split(r"[?#]", target, maxsplit=1)[0])
            resolved = posixpath.normpath(posixpath.join(posixpath.dirname(source), path))
            if resolved not in files:
                raise ValueError(f"Unpackaged resource link in {source}: {target}")
