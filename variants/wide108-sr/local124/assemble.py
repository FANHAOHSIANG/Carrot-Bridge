"""Reassemble the two release assets and verify their original SHA-256."""
from pathlib import Path
import hashlib

root = Path(__file__).resolve().parent
for name, count, digest in [
    ("scenery125.pack", 12, "fdbdb45656dab4d34d0381326e01af1606aabd69acd5c6b502546f3d9ac05b17"),
    ("yolo11s.onnx", 9, "4c7240cfa5312597983ccd675df00ab320535fd20c31c442aa985b05ec4e613b"),
]:
    h = hashlib.sha256()
    target = root / name
    tmp = target.with_suffix(".assembling")
    with tmp.open("wb") as f:
        for i in range(count):
            b = (root / "parts" / f"{name}.{i:02}").read_bytes()
            h.update(b)
            f.write(b)
    if h.hexdigest() != digest:
        tmp.unlink()
        raise ValueError(f"{name} digest mismatch")
    tmp.replace(target)
    print(name, digest)
