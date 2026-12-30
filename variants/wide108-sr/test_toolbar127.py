"""Check real pointer targets on the offline map using a synthetic drive."""
from test_dashboard116 import load_page, sync_playwright, shutil, SENSORS


def test():
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'),
                                    args=['--no-sandbox'])
        page, errors = load_page(browser, width=1440, height=540)
        run = page.evaluate
        run(SENSORS)
        run('driveTest(0)')

        def tap(id):
            center = run("""id=>{
              const b=el(id).getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;
              return document.elementFromPoint(x,y)?.closest('button')===el(id)?[x,y]:null
            }""", id)
            assert center, (page.viewport_size, id)
            page.mouse.click(*center)

        for width, height in [(1440, 540), (1024, 400), (820, 310)]:
            page.set_viewport_size({'width': width, 'height': height})
            for mirror in (False, True):
                for split in (35, 50):
                    run("""([mirror,split])=>{
                      srPrefs.mirror116=mirror; srPrefs.split116=split; driveTest(t116-10000+400)
                    }""", [mirror, split])
                    assert run("""()=>{
                      const visible=id=>!!el(id).offsetWidth;
                      return ['theme','leave','dest104','more127','setup','trip'].every(visible)&&
                        !['tools127','top','frontButton116','tray116'].some(visible)
                    }""")
                    tap('more127')
                    assert run("""()=>{
                      const r=id=>el(id).getBoundingClientRect(),menu=r('tools127'),map=r('map116');
                      return el('more127').getAttribute('aria-expanded')==='true'&&menu.top>r('actions').bottom&&
                        menu.left>=0&&menu.right<=innerWidth&&menu.bottom<innerHeight&&
                        (menu.left>=map.right||menu.right<=map.left)&&
                        ['top','frontButton116','tray116','closeTools127'].every(id=>{
                          const b=r(id);return b.width>=40&&b.height>=40&&
                            document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest('button')===el(id)
                        })
                    }"""), (width, height, mirror, split)
                    tap('closeTools127')
                    assert run("el('tools127').hidden&&el('more127').getAttribute('aria-expanded')==='false'")
        tap('more127')
        page.mouse.click(3, 3)
        assert run("el('tools127').hidden")
        tap('more127')
        page.keyboard.press('Escape')
        assert run("el('tools127').hidden&&document.activeElement===el('more127')")
        page.keyboard.press('Enter')
        assert run("document.activeElement===el('top')")
        tap('top')
        assert run("overhead&&el('tools127').hidden&&el('top').textContent==='透視'")
        tap('more127')
        tap('top')
        assert run("!overhead")
        tap('more127')
        tap('frontButton116')
        assert run("!el('front116').hidden&&el('tools127').hidden")
        tap('camClose116')
        assert run("el('front116').hidden")
        tap('more127')
        tap('tray116')
        assert run("!el('drivePanel116').hidden&&el('tools127').hidden")
        page.keyboard.press('Escape')
        assert run("el('drivePanel116').hidden")
        assert run("!window.GooglePanel116&&!el('embedded116')")
        assert not errors,errors
        print('PASS collapsed toolbar, mirrored/split layouts, keyboard, camera and layout')
        browser.close()


if __name__=='__main__':
    test()
