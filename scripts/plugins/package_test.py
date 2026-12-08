"""Check release archive isolation, reproducibility, and invalid inputs."""

import importlib.util
import json
import re
import shutil
import tempfile
import unittest
import zipfile
from pathlib import Path


SCRIPT = Path(__file__).with_name("package.py")
SPEC = importlib.util.spec_from_file_location("plugin_package", SCRIPT)
packager = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(packager)


class PublicArchiveTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name)
        self.plugin = self.root / "plugin"
        source = SCRIPT.resolve().parents[2] / "plugins/jayantgoyal"
        shutil.copytree(source, self.plugin)
        self.output = self.root / "output"

    def test_archive_is_standalone_and_excludes_private_files(self):
        (self.plugin / ".env.local").write_text("PRIVATE_TEST_VALUE=do-not-publish")
        (self.plugin / "source.ts").write_text("private source fixture")
        result = packager.create_archive(self.plugin, self.output)
        with zipfile.ZipFile(result) as archive:
            self.assertEqual(set(archive.namelist()), set(packager.PUBLIC_FILES))
            self.assertEqual(json.loads(archive.read("plugin.json"))["name"], "jayantgoyal")
            extracted = self.root / "extracted"
            archive.extractall(extracted)
        self.assertTrue((extracted / "skills/jayantgoyal/SKILL.md").is_file())
        self.assertFalse((extracted / ".env.local").exists())

    def test_repeated_builds_are_identical(self):
        first = packager.create_archive(self.plugin, self.output).read_bytes()
        second = packager.create_archive(self.plugin, self.output).read_bytes()
        self.assertEqual(first, second)

    def test_all_packaged_workflow_links_resolve_after_extraction(self):
        result = packager.create_archive(self.plugin, self.output)
        extracted = self.root / "linked-package"
        with zipfile.ZipFile(result) as archive:
            archive.extractall(extracted)
        for markdown in extracted.rglob("*.md"):
            for target in re.findall(r"\[[^\]]+\]\(([^)\s]+)\)", markdown.read_text()):
                if "://" in target or target.startswith("#"):
                    continue
                resolved = (markdown.parent / target).resolve()
                self.assertTrue(resolved.is_relative_to(extracted.resolve()), target)
                self.assertTrue(resolved.is_file(), f"{markdown.name}: {target}")

    def test_every_discoverable_skill_is_included(self):
        found = {folder.name for folder in (self.plugin / "skills").iterdir() if folder.is_dir()}
        self.assertEqual(found, set(packager.SKILLS))

    def test_brand_icon_matches_canonical_asset(self):
        canonical = SCRIPT.resolve().parents[2] / "assets/brand/web/apple-touch-icon.png"
        self.assertEqual((self.plugin / "assets/icon.png").read_bytes(), canonical.read_bytes())

    def test_missing_frontmatter_is_rejected_before_archiving(self):
        (self.plugin / "skills/styling/SKILL.md").write_text("# Incomplete skill\n")
        with self.assertRaisesRegex(ValueError, "Missing skill frontmatter"):
            packager.create_archive(self.plugin, self.output)

    def test_skill_identity_must_match_directory(self):
        source = self.plugin / "skills/styling/SKILL.md"
        source.write_text(source.read_text().replace("name: styling", "name: other"))
        with self.assertRaisesRegex(ValueError, "Skill name"):
            packager.create_archive(self.plugin, self.output)

    def test_non_string_yaml_description_is_rejected(self):
        source = self.plugin / "skills/styling/SKILL.md"
        source.write_text(re.sub(r"^description: .+$", "description: null", source.read_text(), flags=re.MULTILINE))
        with self.assertRaisesRegex(ValueError, "single-line string"):
            packager.create_archive(self.plugin, self.output)

    def test_skill_metadata_accepts_windows_line_endings(self):
        source = self.plugin / "skills/styling/SKILL.md"
        source.write_bytes(source.read_bytes().replace(b"\n", b"\r\n"))
        self.assertTrue(packager.create_archive(self.plugin, self.output).is_file())

    def test_skill_ui_prompt_must_name_the_skill(self):
        source = self.plugin / "skills/styling/agents/openai.yaml"
        source.write_text(source.read_text().replace("$styling", "$other"))
        with self.assertRaisesRegex(ValueError, "Skill prompt"):
            packager.create_archive(self.plugin, self.output)

    def test_link_to_unpackaged_repository_file_is_rejected(self):
        source = self.plugin / "skills/styling/SKILL.md"
        source.write_text(source.read_text() + "\n[Outside](../../../README.md)\n")
        with self.assertRaisesRegex(ValueError, "Unpackaged resource link"):
            packager.create_archive(self.plugin, self.output)

    def test_missing_resource_is_rejected(self):
        (self.plugin / "assets/icon.png").unlink()
        with self.assertRaisesRegex(ValueError, "Missing public plugin file"):
            packager.create_archive(self.plugin, self.output)

    def test_symlink_to_private_file_is_rejected(self):
        secret = self.root / "secret"
        secret.write_text("private fixture")
        icon = self.plugin / "assets/icon.png"
        icon.unlink()
        icon.symlink_to(secret)
        with self.assertRaisesRegex(ValueError, "cannot use symlinks"):
            packager.create_archive(self.plugin, self.output)

    def test_version_cannot_escape_output_directory(self):
        manifest = self.plugin / "plugin.json"
        data = json.loads(manifest.read_text())
        data["version"] = "../../outside"
        manifest.write_text(json.dumps(data))
        with self.assertRaisesRegex(ValueError, "Release version"):
            packager.create_archive(self.plugin, self.output)

    def test_symlinked_resource_directory_is_rejected(self):
        directory = self.plugin / "assets"
        moved = self.root / "external-assets"
        directory.rename(moved)
        directory.symlink_to(moved, target_is_directory=True)
        with self.assertRaisesRegex(ValueError, "cannot use symlinks"):
            packager.create_archive(self.plugin, self.output)

    def test_listing_limits_are_enforced(self):
        manifest = self.plugin / "plugin.json"
        data = json.loads(manifest.read_text())
        data["extensions"]["com.openai"]["interface"]["shortDescription"] = "x" * 31
        manifest.write_text(json.dumps(data))
        with self.assertRaisesRegex(ValueError, "shortDescription"):
            packager.create_archive(self.plugin, self.output)


if __name__ == "__main__":
    unittest.main()
