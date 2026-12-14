"""Coordinator claims and worker scope review for a local Git repository."""
import argparse
from pathlib import Path
import re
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
    args = parser.parse_args()
    if not re.fullmatch('[A-Z]+_[0-9]{2}', args.key):
        parser.error('Expected a stable card ID')
    if args.action == 'claim':
        claim(args.key, args.owner, args.writes)
    else:
        scope(args.key, args.head)


if __name__ == '__main__':
    try:
        main()
    except (ValueError, subprocess.CalledProcessError) as error:
        sys.exit(str(error))
