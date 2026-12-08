"""Build the public jayantgoyal plugin ZIP from an explicit file allowlist."""

import argparse
import json
import re
import zipfile
from pathlib import Path

from validation import validate_skills


SKILLS = (
    "jayantgoyal", "get-started", "help", "structure", "styling", "portfolio",
    "auth", "studio", "admin", "data", "spreadsheets", "development", "trace",
    "plan-change", "drizzle",
)

PUBLIC_FILES = (
    "plugin.json",
    "assets/icon.png",
    *(f"skills/{name}/{file}" for name in SKILLS for file in ("SKILL.md", "agents/openai.yaml")),
    "skills/jayantgoyal/references/source-access.md",
    "skills/jayantgoyal/references/knowledge-map.md",
)


def create_archive(plugin_root: Path, output_directory: Path) -> Path:
    """Validate release metadata and archive only public files, rejecting links.

    Repository source, credentials, marketplace settings, and unlisted files are
    never included. Fixed entry metadata makes repeated packages reproducible.
    """
    files = []
    for relative in PUBLIC_FILES:
        source = plugin_root / relative
        package_parents = (plugin_root / part for part in Path(relative).parents)
        if any(part.is_symlink() for part in (source, *package_parents)):
            raise ValueError(f"Public plugin files cannot use symlinks: {relative}")
        if not source.is_file():
            raise ValueError(f"Missing public plugin file: {relative}")
        files.append((relative, source.read_bytes()))

    manifest = json.loads(dict(files)["plugin.json"])
    if manifest.get("name") != "jayantgoyal":
        raise ValueError("Expected the jayantgoyal plugin identity")
    version = manifest.get("version", "")
    if not re.fullmatch(r"\d+\.\d+\.\d+", version):
        raise ValueError("Release version must be numeric major.minor.patch")
    settings = manifest["extensions"]["com.openai"]
    interface = settings["interface"]
    for field, limit in (
        ("displayName", 30), ("shortDescription", 30),
        ("longDescription", 4000), ("developerName", 80),
    ):
        value = interface.get(field)
        if not isinstance(value, str) or not value.strip() or len(value) > limit:
            raise ValueError(f"Invalid public listing field: {field}")
    for relative in (
        interface["logo"], interface["composerIcon"], settings["onboardingSkill"],
    ):
        if not relative.startswith("./") or relative[2:] not in PUBLIC_FILES:
            raise ValueError(f"Referenced resource is outside the release: {relative}")

    validate_skills(dict(files), SKILLS)

    output_directory.mkdir(parents=True, exist_ok=True)
    destination = output_directory / f"jayantgoyal-{version}.zip"
    with zipfile.ZipFile(destination, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for relative, content in sorted(files):
            entry = zipfile.ZipInfo(relative, date_time=(1980, 1, 1, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            entry.compress_type = zipfile.ZIP_DEFLATED
            archive.writestr(entry, content)
    return destination


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[2]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, default=root / "dist/plugins")
    arguments = parser.parse_args()
    print(create_archive(root / "plugins/jayantgoyal", arguments.output_dir))
