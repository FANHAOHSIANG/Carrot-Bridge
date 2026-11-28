"""Passive capture of original SmartSpeed input/output, exact wide.88 base only."""
from pathlib import Path
import re

OWNER = 'Lcom/navipilot/obf/'
CALL = OWNER + 'vV;->i(' + OWNER + 'qV;)' + OWNER + 'wV;'
HOOK = OWNER + 'WideNativePreTrace;->capture(' + OWNER + 'qV;' + OWNER + 'wV;)V'
METHOD = re.compile(r'(?ms)^\.method [^\n]*\bi\(Landroid/content/Intent;\)V\n.*?^\.end method')
SITE = re.compile(r'(?m)^    invoke-virtual \{v3, v4\}, '+re.escape(CALL)+r'\s*\n(?:\s*\.line \d+\s*\n|\s*\n)*    move-result-object v3\s*\n')

def patch_text(source):
    methods = list(METHOD.finditer(source))
    if len(methods) != 1 or HOOK in source:
        raise ValueError('unexpected or already patched h4')
    m = methods[0]
    sites = list(SITE.finditer(m.group(0)))
    if len(sites) != 1 or source.count(CALL) != 1:
        raise ValueError('unexpected native SmartSpeed call site; stop')
    pos = m.start() + sites[0].end()
    return source[:pos] + '    invoke-static {v4, v3}, ' + HOOK + '\n\n' + source[pos:]

def apply(pkg):
    pkg = Path(pkg)
    target = pkg / 'h4.smali'
    helper = pkg / 'WideNativePreTrace.smali'
    if helper.exists():
        raise ValueError('trace class already exists')
    result = patch_text(target.read_text())
    payload = Path(__file__).with_name(helper.name).read_text()
    target.write_text(result)
    helper.write_text(payload)
