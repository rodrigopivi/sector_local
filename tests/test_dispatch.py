"""Exercise claims without touching the real board, Git index or history."""
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest


class Board(unittest.TestCase):
    def command(self, *args, fails=False):
        run = subprocess.run(args, cwd=self.root, text=True, capture_output=True)
        output = run.stdout + run.stderr
        self.assertEqual(bool(run.returncode), fails, output)
        return output

    def dispatch(self, *args, **kwargs):
        return self.command(sys.executable, 'tasks/dispatch.py', *args, **kwargs)

    def save(self):
        self.command('git', 'add', '.')
        self.command('git', '-c', 'user.name=Test', '-c', 'user.email=test@example.org',
                     'commit', '--no-gpg-sign', '-qm', 'test')

    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.command('git', 'init', '-q', '-b', 'main')
        board = self.root / 'tasks'
        for state in ['todo', 'in-progress', 'done']:
            (board / state).mkdir(parents=True)
            (board / state / '.gitkeep').touch()
        for name in ['check.py', 'dispatch.py']:
            shutil.copy(Path(__file__).resolve().parents[1] / 'tasks' / name, board)
        for key, writes, deps in [('QA_01', 'tools/a, tests/a.py', 'none'),
                                  ('QA_02', 'tools/ab', 'none'),
                                  ('REL_02', 'release', 'QA_01, QA_02')]:
            (board / 'todo' / f'{key}_TEST.md').write_text(
                f'# {key} — Test\nMilestone: R1\nPriority: required\nOwner: unassigned\n'
                f'Depends on: {deps}\nBlocked by: none\nWrites: {writes}\n'
                '\n## Acceptance\n- [ ] Test\n\n## Evidence and handoff\nPending\n')
        self.save()

    def test_overlap_owner_and_rollback(self):
        self.dispatch('claim', 'QA_01', 'iris')
        for path in ['tools', 'tools/a', 'Tools/A/helper.py', 'tests/a.py']:
            self.assertIn('overlaps', self.dispatch('claim', 'QA_02', 'sol', '--writes', path, fails=True))
        self.assertIn('already owns', self.dispatch('claim', 'QA_02', 'iris', fails=True))
        self.assertIn('sol', self.dispatch('claim', 'QA_02', 'sol'))

    def test_unready_and_invalid(self):
        self.assertIn('waits for', self.dispatch('claim', 'REL_02', 'iris', fails=True))
        for path in ['../outside', '/tmp', 'tools/*', '.git/config', 'tools//foo']:
            self.dispatch('claim', 'QA_01', 'iris', '--writes', path, fails=True)
        self.assertEqual(self.command('git', 'status', '--porcelain'), '')

    def test_concurrent_overlapping_claims(self):
        commands = [[sys.executable, 'tasks/dispatch.py', 'claim', key, owner, '--writes', 'src/scene.ts']
                    for key, owner in [('QA_01', 'iris'), ('QA_02', 'sol')]]
        jobs = [subprocess.Popen(cmd, cwd=self.root, stdout=subprocess.PIPE,
                                 stderr=subprocess.STDOUT, text=True) for cmd in commands]
        output = [job.communicate(timeout=10)[0] for job in jobs]
        self.assertEqual(sorted(job.returncode for job in jobs), [0, 1], output)
        self.assertIn('overlaps', ''.join(output))
        self.assertEqual(len(list((self.root / 'tasks/in-progress').glob('*.md'))), 1)
        self.command(sys.executable, 'tasks/check.py')

    def test_worker_diff_and_main_drift(self):
        self.dispatch('claim', 'QA_01', 'iris')
        self.save()
        self.command('git', 'switch', '-qc', 'agent/qa_01-iris')
        target = self.root / 'tools/a'
        target.mkdir(parents=True)
        (target / 'report').touch()
        self.dispatch('scope', 'QA_01')
        self.save()
        self.dispatch('scope', 'QA_01')
        (self.root / 'tools/ab').touch()
        self.assertIn('tools/ab', self.dispatch('scope', 'QA_01', fails=True))
        self.command('git', 'add', 'tools/ab')
        self.dispatch('scope', 'QA_01', fails=True)
        self.save()
        self.command('git', 'switch', '-q', 'main')
        self.dispatch('scope', 'QA_01', 'agent/qa_01-iris', fails=True)
        target.mkdir(exist_ok=True, parents=True)
        (target / 'other').touch()
        self.save()
        self.assertIn('changed on main', self.dispatch('scope', 'QA_01', 'agent/qa_01-iris', fails=True))


if __name__ == '__main__':
    unittest.main()
