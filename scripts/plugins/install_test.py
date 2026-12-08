"""Verify installer scope and failure handling without modifying Codex settings."""

import contextlib
import importlib.util
import io
import subprocess
import unittest
from pathlib import Path
from unittest.mock import patch


SCRIPT = Path(__file__).with_name("install.py")
SPEC = importlib.util.spec_from_file_location("plugin_installer", SCRIPT)
installer = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(installer)


class LocalInstallTests(unittest.TestCase):
    def setUp(self):
        self.repository = SCRIPT.resolve().parents[2]

    @patch.object(installer.subprocess, "run")
    @patch.object(installer.shutil, "which", return_value="/usr/local/bin/codex")
    def test_installs_for_user_through_cli(self, which, run):
        with contextlib.redirect_stdout(io.StringIO()):
            installer.install_plugin(self.repository)
        self.assertEqual(run.call_count, 2)
        self.assertEqual(run.call_args_list[0].args[0][-1], str(self.repository))
        self.assertEqual(run.call_args_list[1].args[0][-1], "jayantgoyal@jayantgoyal")
        for call in run.call_args_list:
            self.assertTrue(call.kwargs["check"])
            self.assertNotIn("shell", call.kwargs)

    @patch.object(installer.subprocess, "run", side_effect=subprocess.CalledProcessError(1, "codex"))
    @patch.object(installer.shutil, "which", return_value="codex")
    def test_registration_failure_stops_installation(self, which, run):
        with self.assertRaises(subprocess.CalledProcessError):
            installer.install_plugin(self.repository)
        self.assertEqual(run.call_count, 1)

    @patch.object(installer.subprocess, "run")
    @patch.object(installer.shutil, "which", return_value=None)
    def test_missing_cli_gives_setup_guidance(self, which, run):
        with self.assertRaisesRegex(RuntimeError, "Codex CLI is required"):
            installer.install_plugin(self.repository)
        run.assert_not_called()

    @patch.object(installer.subprocess, "run")
    def test_dry_run_has_no_installation_side_effects(self, run):
        output = io.StringIO()
        with contextlib.redirect_stdout(output):
            installer.install_plugin(self.repository, dry_run=True)
        run.assert_not_called()
        self.assertIn("codex plugin marketplace add", output.getvalue())
        self.assertIn("jayantgoyal@jayantgoyal", output.getvalue())


if __name__ == "__main__":
    unittest.main()
