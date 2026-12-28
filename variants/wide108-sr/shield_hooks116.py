"""Connect the original shield producer to the SR layer, without starting capture."""
from pathlib import Path


def patch(root, dex):
    primary = Path(root) / 'com/navipilot/obf'
    sr = Path(dex) / 'com/navipilot/obf'
    def insert(path, needle, extra):
        old = path.read_text()
        if old.count(needle) != 1 or extra in old:
            raise ValueError(f'unexpected SR base layout in {path.name}')
        path.write_text(old.replace(needle, extra + needle))

    log = primary / 'WideBridgeLog.smali'
    signature = '.method public static event(Ljava/lang/String;Ljava/lang/Object;)V\n    .locals 5\n'
    old = log.read_text()
    hook = '    invoke-static {p0, p1}, Lcom/navipilot/obf/Shield116;->event(Ljava/lang/String;Ljava/lang/Object;)V\n'
    if old.count(signature) != 1 or hook in old:
        raise ValueError('unexpected projection event entry')
    log.write_text(old.replace(signature, signature + hook))
    insert(primary / 'WideDirect$Pane.smali',
           '    invoke-static {v0}, Lcom/navipilot/obf/Wide69Shield;->clear(Landroid/view/TextureView;)V',
           '    invoke-static {}, Lcom/navipilot/obf/Shield116;->clear()V\n')
    insert(sr / 'SrTw.smali',
           '    invoke-virtual {v0}, Landroid/app/Dialog;->show()V',
           '    invoke-static {v0}, Lcom/navipilot/obf/Shield116;->prepare(Landroid/app/Dialog;)V\n')
