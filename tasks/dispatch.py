"""Coordinator claims, task folders and worker scope review for a local Git repository."""
import argparse
from pathlib import Path
import re
import shutil
import subprocess
import sys
import unicodedata

ROOT = Path(__file__).resolve().parent.parent


def normalize(path):
    # The team's default macOS volumes are case insensitive.
    return unicodedata.normalize('NFC', path).casefold()


def paths(value):
    result = []
    for item in value.split(','):
        item = item.strip()
        if (not item or item == 'unplanned' or item != item.strip('/')
                or any(ord(ch) < 32 for ch in item)
                or any(c in item for c in r'\:*?[]') or any(
                    part in ('', '.', '..', '.git') for part in normalize(item).split('/'))):
            raise ValueError(f'Expected literal repository-relative file or directory, got {item!r}')
        result.append(item)
    return result


def contains(parent, child):
    return (normalize(child) + '/').startswith(normalize(parent) + '/')


def branch(key, owner):
    return f'agent/{key.lower()}-{owner}'


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT).decode('utf-8')


def check():
    subprocess.run([sys.executable, 'tasks/check.py'], cwd=ROOT, check=True)


def claim(key, owner, writes):
    from fcntl import flock, LOCK_EX
    if not re.fullmatch('[a-z][a-z0-9-]*', owner) or owner == 'unassigned':
        raise ValueError('Use a unique lowercase owner slug, e.g. iris-1')
    if git('branch', '--show-current').strip() != 'main':
        raise ValueError('Claim from the coordinator checkout on main')
    board = ROOT / 'tasks'
    # Serialize simultaneous invocations on this checkout, even before commit.
    with (board / 'check.py').open('rb') as lock:
        flock(lock, LOCK_EX)
        check()
        matches = list((board / 'todo').glob(key + '_*.md'))
        if len(matches) != 1:
            raise ValueError(f'{key} is not in todo')
        src = matches[0]
        dst = board / 'in-progress' / src.name
        original = src.read_bytes()
        body = original.decode('utf-8')
        if writes:
            line = 'Writes: ' + ', '.join(paths(writes))
            if re.search('^Writes: ', body, re.M):
                body = re.sub('^Writes: .*$', lambda _: line, body, flags=re.M)
            else:
                body = body.replace('Owner: unassigned', 'Owner: unassigned\n' + line, 1)
        if 'Owner: unassigned' not in body or dst.exists():
            raise ValueError('Card is already assigned or the destination exists')
        body = body.replace('Owner: unassigned', 'Owner: ' + owner, 1)
        src.rename(dst)
        try:
            dst.write_text(body, encoding='utf-8')
            check()
        except BaseException:
            dst.write_bytes(original)
            dst.rename(src)
            raise
        print(f'Commit the card move before creating {branch(key, owner)}')


def scope(key, head):
    # Only committed main grants scope. A worker cannot widen its own claim.
    candidates = git('ls-tree', '-r', '--name-only', 'main', 'tasks/in-progress').splitlines()
    cards = [p for p in candidates if Path(p).name.startswith(key + '_')]
    if len(cards) != 1:
        raise ValueError(f'No unique active claim for {key} on main')
    card = cards[0]
    body = git('show', 'main:' + card)
    field = re.search(r'^Writes: (.+)$', body, re.M)
    if not field:
        raise ValueError('Missing committed Writes field')
    allowed = paths(field[1])
    revision = git('rev-parse', '--verify', '--end-of-options', head + '^{commit}').strip()
    base = git('merge-base', 'main', revision).strip()
    if git('diff', '--name-only', base, 'main', '--', card):
        raise ValueError('Claim changed since branch creation. Sync the approved claim first.')
    upstream = git('diff', '--no-renames', '--name-only', '-z', base, 'main').split('\0')
    drift = [p for p in upstream if p and any(contains(a, p) for a in allowed)]
    if drift:
        raise ValueError('Reserved paths changed on main. Review and sync before integration.\n' + '\n'.join(drift))
    changes = git('diff', '--no-renames', '--name-only', '-z', base, revision).split('\0')
    if head == 'HEAD':
        changes += git('diff', '--cached', '--no-renames', '--name-only', '-z', 'HEAD').split('\0')
        changes += git('diff', '--no-renames', '--name-only', '-z', 'HEAD').split('\0')
        changes += git('ls-files', '--others', '--exclude-standard', '-z').split('\0')
    changes = sorted(set(changes) - {''})
    outside = [p for p in changes if not any(contains(a, p) for a in allowed)]
    if outside:
        raise ValueError('Outside claim for ' + key + '\n' + '\n'.join(outside))
    print(f'{key} covers {len(changes)} changed paths relative to {base[:10]}')


def coordinator():
    if git('branch', '--show-current').strip() != 'main' or (ROOT / '.git').is_file():
        raise ValueError('Run this from the main checkout, not from a task folder')


def folder(key):
    return ROOT / 'qa-output' / key / 'work'


def worktrees():
    """Map every linked checkout to its branch, or to None when detached."""
    result = {}
    for entry in git('worktree', 'list', '--porcelain').strip().split('\n\n')[1:]:
        fields = dict(line.partition(' ')[::2] for line in entry.splitlines())
        name = fields.get('branch')
        result[Path(fields['worktree'])] = name.replace('refs/heads/', '', 1) if name else None
    return result


def state(key):
    """The committed state of a card on main, with its path."""
    for path in git('ls-tree', '-r', '--name-only', 'main', 'tasks').splitlines():
        parts = path.split('/')
        if len(parts) == 3 and parts[1] in ('todo', 'in-progress', 'done') and parts[2].startswith(key + '_'):
            return parts[1], path
    raise ValueError(f'{key} is not on the board of main')


def start(key):
    coordinator()
    where, card = state(key)
    if where != 'in-progress':
        raise ValueError(f'{key} is in {where}. Claim it and commit the claim first')
    owner = re.search('^Owner: (.+)$', git('show', 'main:' + card), re.M)[1]
    path, name = folder(key), branch(key, owner)
    if path.exists():
        raise ValueError(f'{path} already exists')
    # Resume a shelved branch instead of starting over.
    known = subprocess.run(['git', 'show-ref', '--quiet', 'refs/heads/' + name], cwd=ROOT).returncode == 0
    git('worktree', 'add', '--quiet', *([str(path), name] if known else ['-b', name, str(path), 'main']))
    print(f'{path}\nBranch {name}{" (resumed)" if known else ""}. Run npm ci there before Node commands.')


def running(path):
    """Processes that work inside a folder, such as a preview server."""
    if not shutil.which('lsof'):
        return []
    listing = subprocess.run(['lsof', '-w', '-a', '-d', 'cwd', '-Fpn'], text=True, capture_output=True).stdout
    found, pid = [], ''
    for line in listing.splitlines():
        if line.startswith('p'):
            pid = line[1:]
        elif line.startswith('n') and contains(str(path.resolve()), line[1:]):
            found.append(pid)
    return found


def finish(key):
    """Remove a task folder. Never forced: anything unsaved stops it."""
    coordinator()
    if state(key)[0] == 'in-progress':
        raise ValueError(f'{key} is still in progress. Move its card to done or todo and commit that first')
    path = folder(key).resolve()
    trees = {tree.resolve(): name for tree, name in worktrees().items()}
    if path not in trees:
        raise ValueError(f'{path} is not a task folder')
    unsaved = subprocess.check_output(['git', 'status', '--porcelain'], cwd=path, text=True)
    if unsaved:
        raise ValueError('Uncommitted work in ' + str(path) + '\n' + unsaved.rstrip())
    pids = running(path)
    if pids:
        raise ValueError(f'Still running in {path}. Stop these processes first: {", ".join(pids)}')
    name = trees[path]
    head = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=path, text=True).strip()
    merged = subprocess.run(['git', 'merge-base', '--is-ancestor', head, 'main'], cwd=ROOT).returncode == 0
    if not merged and not name:
        raise ValueError(f'{head[:10]} is not in main and has no branch. Create one first')
    subprocess.run(['git', 'worktree', 'unlock', str(path)], cwd=ROOT, stderr=subprocess.DEVNULL)
    git('worktree', 'remove', str(path))
    # Other files of the card, for example ones listed in LOCAL_FILES.md, stay.
    if not any(path.parent.iterdir()):
        path.parent.rmdir()
    print(f'Removed {path}')
    if merged and name:
        git('branch', '--quiet', '-d', name)
        print(f'Removed merged branch {name}')
    elif name:
        print(f'Kept branch {name} with work that is not in main. Name it in the card')


def folders():
    """List every checkout besides main and say which ones are left over."""
    coordinator()
    for path, name in worktrees().items():
        key = path.parent.name
        try:
            where = state(key)[0] if path.resolve() == folder(key).resolve() else None
        except ValueError:
            where = None
        if where == 'in-progress':
            note = 'active'
        elif where:
            note = f'left over, card in {where}: python3 tasks/dispatch.py finish {key}'
        else:
            note = 'outside the rules, see tasks/PARALLEL.md'
        print(f'{path} [{name or "detached"}] {note}')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    actions = parser.add_subparsers(dest='action', required=True)
    take = actions.add_parser('claim')
    take.add_argument('key')
    take.add_argument('owner')
    take.add_argument('--writes', help='comma-separated file and directory paths')
    review = actions.add_parser('scope')
    review.add_argument('key')
    review.add_argument('head', nargs='?', default='HEAD', help='worker commit or branch')
    for action, text in [('start', 'create the folder of a claimed card'),
                         ('finish', 'remove the folder of a closed or shelved card')]:
        actions.add_parser(action, help=text).add_argument('key')
    actions.add_parser('folders', help='list task folders and leftovers')
    args = parser.parse_args()
    if args.action == 'folders':
        return folders()
    if not re.fullmatch('[A-Z]+_[0-9]{2}', args.key):
        parser.error('Expected a stable card ID')
    if args.action == 'claim':
        claim(args.key, args.owner, args.writes)
    elif args.action == 'scope':
        scope(args.key, args.head)
    else:
        {'start': start, 'finish': finish}[args.action](args.key)


if __name__ == '__main__':
    try:
        main()
    except (ValueError, subprocess.CalledProcessError) as error:
        sys.exit(str(error))
