#!/usr/bin/env python3
"""Check immutable package identities against the actual served catalogues, not Git commit counts."""
import gzip
import hashlib
import json
import re
import shutil
import sys
from pathlib import Path


def version(value):
    if not isinstance(value, str) or not re.fullmatch(r"\d+\.\d+\.\d+", value):
        raise ValueError(f"invalid version: {value!r}")
    return tuple(map(int, value.split('.')))


def release_key(item):
    epoch = item.get('versionEpoch', 0)
    v = version(item['version'])
    if type(epoch) is not int or epoch not in (0, 1) or ('versionEpoch' in item and epoch != 1):
        raise ValueError('invalid version epoch')
    if epoch and (item['id'] != 'nihil' or item['kind'] != 'family'
                  or not (1, 4, 0) <= v < (2, 0, 0)
                  or version(item.get('minInir')) < (3, 2, 1)):
        raise ValueError('invalid NiHiL version migration')
    return (epoch, v)


def catalogue(path):
    data = json.loads(Path(path).read_text())
    if data.get('schema') != 1 or not isinstance(data.get('items'), list):
        raise ValueError(f'{path}: invalid catalogue')
    items = {}
    for item in data['items']:
        key = item['id']
        release_key(item)
        if key in items or not re.fullmatch(r'[a-f0-9]{64}', item['sha256']):
            raise ValueError(f'{path}: invalid identity or checksum for {key}')
        items[key] = item
    return items


def digest(path, unpack=False):
    opener = gzip.open if unpack else open
    with opener(path, 'rb') as source:
        return hashlib.file_digest(source, 'sha256').hexdigest()


def package_path(index_path, item):
    expected = f"packages/{item['id']}-{item['version']}.tar.gz"
    if item['package'] != expected or not re.fullmatch(r'packages/[a-z0-9-]+-\d+\.\d+\.\d+\.tar\.gz', expected):
        raise ValueError(f"unsafe package path for {item['id']}")
    return Path(index_path).parent / expected


def reuse_published(old_paths, new_paths):
    # An unchanged payload may gzip differently after a Go upgrade. Keep the actual published bytes, not a rebuild.
    known = {}
    for path in old_paths:
        for item in catalogue(path).values():
            known.setdefault((item['id'], item['version']), (item, path))
    for path in new_paths:
        document = json.loads(Path(path).read_text())
        for item in document['items']:
            key = (item['id'], item['version'])
            candidate = package_path(path, item)
            if digest(candidate) != item['sha256']:
                raise ValueError(f'{candidate}: checksum does not match candidate catalogue')
            if key in known:
                previous, previous_index = known[key]
                if previous['sha256'] != item['sha256']:
                    original = package_path(previous_index, previous)
                    if digest(original) != previous['sha256']:
                        raise ValueError(f'{original}: published checksum mismatch')
                    if digest(original, True) != digest(candidate, True):
                        raise ValueError(f'{item["id"]} {item["version"]}: published payload changed without a version increment')
                    shutil.copyfile(original, candidate)
                    item['sha256'] = previous['sha256']
                    item['size'] = candidate.stat().st_size
            else:
                known[key] = (item, path)
        Path(path).write_text(json.dumps(document, ensure_ascii=False, indent=2) + '\n')


def identity(item):
    # Listing text and statistics can change without reinstalling; code and its declared reach cannot.
    return (item['kind'], item.get('versionEpoch', 0), item.get('minInir', '') if item.get('versionEpoch') else '', item['sha256'], item.get('provides', ''), item.get('url', ''),
            *(tuple(sorted(set(item.get(key) or []))) for key in ('permissions', 'hosts', 'requires')))


def compare(old, new, channel):
    for key in old.keys() & new.keys():
        a, b = old[key], new[key]
        if a['kind'] != b['kind']:
            raise ValueError(f'{channel}: {key} changed kind')
        if release_key(b) < release_key(a):
            raise ValueError(f'{channel}: {key} regressed from {a["version"]} to {b["version"]}')
        if a['version'] == b['version'] and identity(a) != identity(b):
            raise ValueError(f'{channel}: {key} {a["version"]} is already published with different package or reach')


def check(old_main, old_pre, new_main, new_pre):
    compare(old_main, new_main, 'stable')
    compare(old_pre, new_pre, 'prerelease')
    # The same version has the same identity in either channel, even if one branch is behind.
    known = {}
    for channel, entries in [('old stable', old_main), ('old prerelease', old_pre),
                             ('stable', new_main), ('prerelease', new_pre)]:
        for key, item in entries.items():
            ident = (key, item['version'])
            previous = known.setdefault(ident, (identity(item), channel))
            if previous[0] != identity(item):
                raise ValueError(f'{key} {item["version"]}: {previous[1]} and {channel} differ')


def retain_stable(previous, candidate):
    """Keep the complete served stable snapshot without touching the candidate prerelease."""
    previous, candidate = Path(previous), Path(candidate)
    catalogue(previous / 'index.json')
    catalogue(candidate / 'prerelease/index.json')
    for path in candidate.iterdir():
        if path.name == 'prerelease':
            continue
        if path.is_dir():
            shutil.rmtree(path)
        else:
            path.unlink()
    for path in previous.iterdir():
        if path.name in ('prerelease', 'index.html'):
            continue
        target = candidate / path.name
        if path.is_dir():
            shutil.copytree(path, target)
        else:
            shutil.copyfile(path, target)


if __name__ == '__main__':
    try:
        if len(sys.argv) == 4 and sys.argv[1] == '--retain-stable':
            retain_stable(*sys.argv[2:])
            sys.exit(0)
        if len(sys.argv) != 5:
            raise ValueError('usage: check-hub-versions.py OLD_MAIN OLD_PRE NEW_MAIN NEW_PRE or --retain-stable OLD_HUB NEW_HUB')
        old_paths, new_paths = sys.argv[1:3], sys.argv[3:5]
        reuse_published(old_paths, new_paths)
        check(*(catalogue(p) for p in sys.argv[1:]))
    except (ValueError, OSError, KeyError, TypeError) as exc:
        sys.exit(f'Hub publication refused: {exc}')
    print('Hub publication: versions and package identities verified')
