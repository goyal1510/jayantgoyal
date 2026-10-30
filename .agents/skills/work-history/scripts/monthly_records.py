#!/usr/bin/env python3
"""Split or combine employer-scoped Markdown without overwriting human edits."""
import argparse
import calendar
import re
from pathlib import Path

MONTHS = {calendar.month_name[n]: n for n in range(1, 13)}
HEADER = re.compile(r'^## (' + '|'.join(MONTHS) + r') (\d{4})\s*$', re.M)


def record_dir(root, company, scope='office'):
    """Keep personal work and each office company in separate record trees."""
    if scope == 'personal':
        if company is not None:
            raise ValueError('Personal scope does not accept a company ID.')
        return root.resolve() / 'Personal' / 'Work'
    if scope != 'office' or not company or not re.fullmatch(r'[a-z0-9][a-z0-9-]*', company):
        raise ValueError('Office scope needs a lowercase company ID with letters, digits or hyphens.')
    return root.resolve() / 'Office' / company / 'Work'


def write_new_or_identical(outputs):
    """Check all destinations before writing; refuse different existing content."""
    conflicts = [str(p) for p, text in outputs.items()
                 if p.exists() and (not p.is_file() or p.read_text() != text)]
    if conflicts:
        raise ValueError('Existing content differs; reconcile edits first: ' + ', '.join(conflicts))
    for path, text in outputs.items():
        path.parent.mkdir(parents=True, exist_ok=True)
        if not path.exists():
            with path.open('x') as stream:
                stream.write(text)


def split(source, root, employer=None, scope='office'):
    """Extract month sections verbatim, converting only their top-level heading."""
    text = source.read_text()
    matches = list(HEADER.finditer(text))
    if not matches:
        raise ValueError('No headings like "## January 2027" found.')
    folder = record_dir(root, employer, scope)
    outputs = {}
    seen = set()
    for i, match in enumerate(matches):
        year = int(match[2])
        key = f'{year:04}-{MONTHS[match[1]]:02}'
        if key in seen:
            raise ValueError('Duplicate month: ' + key)
        seen.add(key)
        end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
        body = text[match.end():end].strip()
        if re.search(r'^# ', body, re.M):
            raise ValueError('Unexpected top-level section within month ' + key)
        outputs[folder / f'{year:04}' / (key + '.md')] = f'# {match[1]} {year}\n\n{body}\n'
    write_new_or_identical(outputs)
    return list(outputs)


def month_range(start, end):
    """Return inclusive calendar month keys; reject malformed or reversed ranges."""
    for value in [start, end]:
        if not re.fullmatch(r'\d{4}-(0[1-9]|1[0-2])', value):
            raise ValueError('Use YYYY-MM for the requested range.')
    if start > end:
        raise ValueError('Start month must not follow end month.')
    y, m = map(int, start.split('-'))
    values = []
    while (key := f'{y:04}-{m:02}') <= end:
        values.append(key)
        y, m = (y + 1, 1) if m == 12 else (y, m + 1)
    return values


def combine(root, employer, start, end, output, intro=None, scope='office'):
    """Combine exactly the requested months; fail rather than hide missing records."""
    folder = record_dir(root, employer, scope)
    keys = month_range(start, end)
    paths = [folder / key[:4] / (key + '.md') for key in keys]
    missing = [str(p) for p in paths if not p.is_file()]
    if missing:
        raise ValueError('Missing requested month files: ' + ', '.join(missing))
    sections = [intro.read_text().strip()] if intro else []
    for key, path in zip(keys, paths):
        text = path.read_text().strip()
        year, month = map(int, key.split('-'))
        expected = f'# {calendar.month_name[month]} {year}'
        if text.splitlines()[0] != expected:
            raise ValueError('Month heading disagrees with filename: ' + str(path))
        sections.append('## ' + text[2:])
    write_new_or_identical({output: '\n\n'.join(sections) + '\n'})
    return output


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='command', required=True)
    splitter = commands.add_parser('split', help='Split an approved month-wise summary.')
    splitter.add_argument('--source', type=Path, required=True)
    splitter.add_argument('--root', type=Path, required=True)
    splitter.add_argument('--scope', choices=['office', 'personal'], default='office')
    splitter.add_argument('--company', '--employer', dest='employer')
    combiner = commands.add_parser('combine', help='Combine selected monthly snapshots.')
    combiner.add_argument('--root', type=Path, required=True)
    combiner.add_argument('--scope', choices=['office', 'personal'], default='office')
    combiner.add_argument('--company', '--employer', dest='employer')
    combiner.add_argument('--start', required=True)
    combiner.add_argument('--end', required=True)
    combiner.add_argument('--output', type=Path, required=True)
    combiner.add_argument('--intro-file', type=Path)
    args = parser.parse_args()
    try:
        if args.command == 'split':
            paths = split(args.source, args.root, args.employer, args.scope)
            print('Month files:', len(paths))
        else:
            print(combine(args.root, args.employer, args.start, args.end,
                          args.output, args.intro_file, args.scope))
    except (OSError, ValueError) as error:
        parser.exit(1, str(error) + '\n')


if __name__ == '__main__':
    main()
