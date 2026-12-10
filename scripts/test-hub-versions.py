#!/usr/bin/env python3
import gzip
import hashlib
import json
import runpy
import tempfile
import unittest
from pathlib import Path

mod = runpy.run_path(str(Path(__file__).with_name('check-hub-versions.py')))


class Publication(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)

    def index(self, name, version='1.0.0', payload=b'old payload', level=9, **meta):
        folder = self.root / name
        package = f'packages/clock-{version}.tar.gz'
        path = folder / package
        path.parent.mkdir(parents=True)
        data = gzip.compress(payload, compresslevel=level, mtime=0)
        path.write_bytes(data)
        item = dict(id='clock', kind='widget', version=version, package=package,
                    sha256=hashlib.sha256(data).hexdigest(), size=len(data), **meta)
        index = folder / 'index.json'
        index.write_text(json.dumps(dict(schema=1, items=[item])))
        return index

    def check(self, *paths):
        mod['reuse_published'](paths[:2], paths[2:])
        mod['check'](*(mod['catalogue'](p) for p in paths))

    def test_recompression_and_promotion_preserve_bytes(self):
        old = self.index('stable')
        pre = self.index('pre', '1.0.1', b'new payload')
        main = self.index('candidate-stable', '1.0.1', b'new payload', level=1)
        next_pre = self.index('candidate-pre', '1.0.1', b'new payload', level=6)
        self.check(old, pre, main, next_pre)
        for path in (main, next_pre):
            self.assertEqual(mod['catalogue'](path)['clock']['sha256'], mod['catalogue'](pre)['clock']['sha256'])
            self.assertEqual((path.parent / 'packages/clock-1.0.1.tar.gz').read_bytes(),
                             (pre.parent / 'packages/clock-1.0.1.tar.gz').read_bytes())

    def test_changed_payload(self):
        old = self.index('old')
        candidate = self.index('candidate', payload=b'changed')
        with self.assertRaisesRegex(ValueError, 'payload changed'):
            self.check(old, old, candidate, candidate)

    def test_same_payload_expanded_reach(self):
        old = self.index('old', permissions=[])
        candidate = self.index('candidate', permissions=['network'], hosts=['example.com'])
        with self.assertRaisesRegex(ValueError, 'different package or reach'):
            self.check(old, old, candidate, candidate)

    def test_downgrade(self):
        old = self.index('old', '4.9.5')
        candidate = self.index('candidate', '1.0.0')
        with self.assertRaisesRegex(ValueError, 'regressed'):
            self.check(old, old, candidate, candidate)

    def test_nihil_reset(self):
        def item(version, **meta):
            return dict(id='nihil', kind='family', version=version, sha256='a'*64, **meta)
        old = item('4.9.6')
        new = item('1.4.0', versionEpoch=1, minInir='3.2.1')
        mod['compare']({'nihil':old}, {'nihil':new}, 'prerelease')
        mod['compare']({'nihil':new}, {'nihil':item('1.4.1', versionEpoch=1, minInir='3.2.1')}, 'stable')
        with self.assertRaisesRegex(ValueError, 'regressed'):
            mod['compare']({'nihil':new}, {'nihil':old}, 'stable')
        for invalid in (dict(new,id='iris'), dict(new,minInir='3.2.0'), dict(new,version='1.3.0'), dict(new,versionEpoch=2)):
            with self.assertRaises(ValueError):
                mod['release_key'](invalid)

    def test_changed_catalogue_checksum(self):
        old = self.index('old')
        candidate = self.index('candidate', '1.0.1')
        (candidate.parent / 'packages/clock-1.0.1.tar.gz').write_bytes(b'corrupt')
        with self.assertRaisesRegex(ValueError, 'checksum'):
            self.check(old, old, candidate, candidate)

    def test_hold_stable_preserves_prerelease_and_served_assets(self):
        old = self.index('old')
        old_pre = self.index('old/prerelease')
        candidate = self.index('candidate', '1.0.2', b'not staged')
        pre = self.index('candidate/prerelease', '1.0.1', b'for testing')
        for index, label in ((old, 'served'), (candidate, 'unapproved')):
            for folder in ('previews', 'schema'):
                directory = index.parent / folder
                directory.mkdir()
                (directory / label).write_text(label)
        (old.parent / 'index.html').write_text('old generated page')
        before = {p.relative_to(pre.parent): p.read_bytes() for p in pre.parent.rglob('*') if p.is_file()}
        mod['retain_stable'](old.parent, candidate.parent)
        self.assertEqual(candidate.read_bytes(), old.read_bytes())
        self.assertFalse((candidate.parent / 'index.html').exists())
        self.assertFalse((candidate.parent / 'packages/clock-1.0.2.tar.gz').exists())
        self.assertEqual((candidate.parent / 'packages/clock-1.0.0.tar.gz').read_bytes(),
                         (old.parent / 'packages/clock-1.0.0.tar.gz').read_bytes())
        for folder in ('previews', 'schema'):
            self.assertEqual([p.name for p in (candidate.parent / folder).iterdir()], ['served'])
        self.assertEqual(before, {p.relative_to(pre.parent): p.read_bytes() for p in pre.parent.rglob('*') if p.is_file()})
        self.check(old, old_pre, candidate, pre)


if __name__ == '__main__':
    unittest.main()
