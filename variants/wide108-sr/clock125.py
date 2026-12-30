"""SR125: keep the original side pane, skip map-side projector acquisition."""
from pathlib import Path
import re
def patch(base):
    path=Path(base)/'com/navipilot/obf'
    pane=path/'WideDirect$Pane.smali'
    s=pane.read_text()
    assert 'clock125' not in s
    def guard(method,action):
        nonlocal s
        pat=r'(?m)^\.method private '+method+r'\(\)V\n    \.locals (\d+)\n'
        m=re.search(pat,s)
        assert m and int(m[1])>=1
        s=s[:m.end()]+"""
    iget-boolean v0, p0, Lcom/navipilot/obf/WideDirect$Pane;->shield:Z
    if-nez v0, :side125
"""+action+"""
    return-void
    :side125
"""+s[m.end():]
    clock='    invoke-direct {p0}, Lcom/navipilot/obf/WideDirect$Pane;->clock125()V'
    for name in ['startIfNeeded','wide83AutoAttach','waiting']:guard(name,clock)
    s+="""
.method private clock125()V
    .locals 2
    iget-object v0, p0, Lcom/navipilot/obf/WideDirect$Pane;->idle:Lcom/navipilot/obf/WideIdle;
    if-eqz v0, :done125
    const/4 v1, 0x0
    invoke-virtual {v0,v1}, Landroid/view/View;->setVisibility(I)V
    iget-object v0, p0, Lcom/navipilot/obf/WideDirect$Pane;->texture:Landroid/view/TextureView;
    const/4 v1, 0x4
    invoke-virtual {v0,v1}, Landroid/view/View;->setVisibility(I)V
    iget-object v0, p0, Lcom/navipilot/obf/WideDirect$Pane;->state:Landroid/widget/LinearLayout;
    const/16 v1, 0x8
    invoke-virtual {v0,v1}, Landroid/view/View;->setVisibility(I)V
    # The SR103 base omits the header and initializes title to null.
    iget-object v0, p0, Lcom/navipilot/obf/WideDirect$Pane;->title:Landroid/widget/TextView;
    if-eqz v0, :done125
    const-string v1, "靜謐時鐘"
    invoke-virtual {v0,v1}, Landroid/widget/TextView;->setText(Ljava/lang/CharSequence;)V
    :done125
    return-void
.end method
"""
    pane.write_text(s)
    p=path/'WideIdle.smali'
    a=p.read_text()
    assert '"HH:mm"' in a and a.count('const-wide/16 v0, 0x3e8')==1
    p.write_text(a.replace('const-wide/16 v0, 0x3e8','invoke-static {}, Lcom/navipilot/obf/Minute125;->delay()J\n    move-result-wide v0'))
    # Separate keys keep the user's old choices intact. The stock default is Shield.
    side=path/'WidePanels.smali'
    t=side.read_text()
    assert 'tw.com.ainvest.outpack' in t and t.count('"side_package"')==2
    side.write_text(t.replace('"side_package"','"side_package_sr125"'))
