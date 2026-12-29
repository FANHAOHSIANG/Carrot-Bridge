"""Build the local exact-door lookup from the already verified SR Taiwan dataset."""
import hashlib
import json
from pathlib import Path
import sqlite3


def build_houses(root, target):
    root, target = Path(root), Path(target)
    metadata = json.loads((root / 'navigation-taiwan.json').read_text())
    places = root / 'taiwan.places'
    expected = metadata['files']['places']
    with places.open('rb') as f:
        if (metadata['country'] != 'taiwan' or metadata['version'] != 1 or
                places.stat().st_size != expected['size'] or hashlib.file_digest(f, 'sha256').hexdigest() != expected['sha256']):
            raise ValueError('Taiwan places verification failed')
    if target.exists():
        raise FileExistsError(target)
    db = sqlite3.connect(target.resolve().as_uri(), uri=True)
    try:
        db.execute('PRAGMA trusted_schema=OFF')
        db.execute('ATTACH DATABASE ? AS src', (places.resolve().as_uri()+'?mode=ro',))
        if db.execute("SELECT value FROM src.meta WHERE key='version'").fetchone() != ('2',):
            raise ValueError('Unknown Taiwan street format')
        db.execute('CREATE TABLE house(road TEXT, area TEXT, name TEXT, lat REAL, lon REAL, numbers BLOB)')
        db.execute("""INSERT INTO house SELECT key,area,name,lat,lon,numbers FROM src.street
                      WHERE length(numbers)>8 AND lat BETWEEN 21 AND 27 AND lon BETWEEN 118 AND 123
                      ORDER BY key,area,name""")
        db.execute('CREATE INDEX lookup ON house(road)')
        db.commit()
        if not db.execute('SELECT 1 FROM house LIMIT 1').fetchone() or db.execute('PRAGMA main.quick_check').fetchone()!=('ok',):
            raise ValueError('Incomplete address lookup')
    finally:
        db.close()
