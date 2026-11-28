"""Compatibility entry point; wide.91 build now includes native PRE capture."""
from pathlib import Path
import runpy
runpy.run_path(str(Path(__file__).resolve().with_name('build.py')), run_name='__main__')
