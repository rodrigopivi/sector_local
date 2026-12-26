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

    def move(self, source, target):
        self.command('git', 'mv', f'tasks/{source}/QA_01_TEST.md', f'tasks/{target}/QA_01_TEST.md')
        self.save()

    def open_folder(self):
        (self.root / '.gitignore').write_text('qa-output/\n')
        self.save()
        self.assertIn('Claim it', self.dispatch('start', 'QA_01', fails=True))
        self.dispatch('claim', 'QA_01', 'iris')
        self.assertIn('Claim it', self.dispatch('start', 'QA_01', fails=True))
        self.save()
        self.dispatch('start', 'QA_01')
        self.assertIn('already exists', self.dispatch('start', 'QA_01', fails=True))
        self.assertIn('active', self.dispatch('folders'))
        return self.root / 'qa-output/QA_01/work'

    def commit_in(self, work):
        (work / 'tools').mkdir()
        (work / 'tools/a').write_text('result')
        self.command('git', '-C', str(work), 'add', '.')
        self.command('git', '-C', str(work), '-c', 'user.name=Test', '-c', 'user.email=test@example.org',
                     'commit', '--no-gpg-sign', '-qm', 'QA_01 test')

    def test_finish_removes_a_merged_folder_and_nothing_else(self):
        work = self.open_folder()
        self.commit_in(work)
        self.assertIn('still in progress', self.dispatch('finish', 'QA_01', fails=True))
        self.command('git', 'merge', '-q', 'agent/qa_01-iris')
        self.move('in-progress', 'done')
        self.assertIn('left over', self.dispatch('folders'))
        (work / 'unsaved').touch()
        self.assertIn('unsaved', self.dispatch('finish', 'QA_01', fails=True))
        (work / 'unsaved').unlink()
        if shutil.which('lsof'):
            server = subprocess.Popen(['sleep', '60'], cwd=work)
            try:
                self.assertIn(str(server.pid), self.dispatch('finish', 'QA_01', fails=True))
            finally:
                server.kill()
                server.wait()
        (work / 'qa-output').mkdir()
        (work / 'qa-output/scratch').touch()
        (work.parent / 'kept').touch()
        self.command('git', 'worktree', 'lock', str(work))
        self.dispatch('finish', 'QA_01')
        self.assertFalse(work.exists())
        self.assertTrue((work.parent / 'kept').exists())
        self.assertEqual(self.command('git', 'branch', '--list', 'agent/*'), '')
        self.assertEqual(self.dispatch('folders'), '')

    def test_shelved_work_keeps_its_branch(self):
        work = self.open_folder()
        self.commit_in(work)
        self.move('in-progress', 'todo')
        self.assertIn('Kept branch', self.dispatch('finish', 'QA_01'))
        self.assertFalse(work.parent.exists())
        self.assertIn('agent/qa_01-iris', self.command('git', 'branch', '--list', 'agent/*'))
        self.move('todo', 'in-progress')
        self.assertIn('resumed', self.dispatch('start', 'QA_01'))
        self.assertTrue((work / 'tools/a').exists())


if __name__ == '__main__':
    unittest.main()
