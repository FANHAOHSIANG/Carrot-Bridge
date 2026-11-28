"""Opt-in offline diagnostic derivative, not a release.
Same parameters as adjacent build.py; output stays unsigned and same version.
"""
import runpy
from pathlib import Path
import native_pre_trace
import live_patch

here = Path(__file__).resolve().parent
original_apply = live_patch.apply

def combined(pkg):
    original_apply(pkg)
    native_pre_trace.apply(pkg)

live_patch.apply = combined
runpy.run_path(str(here / 'build.py'), run_name='__main__')
