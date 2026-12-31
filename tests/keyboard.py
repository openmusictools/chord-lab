"""Run with Playwright and a local server URL to check the actual keys in both layouts."""
from sys import argv
from urllib.parse import quote
from playwright.sync_api import sync_playwright

cases = {'C':[60,64,67], 'C/E':[64,67,72], 'C/G':[67,72,76],
         'C7/E':[64,67,70,72], 'C/D':[62,64,67,72]}
if len(argv)<2:
    raise SystemExit('Provide the standalone and/or offline page URL')
with sync_playwright() as pw:
    import shutil
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':280,'height':640},reduced_motion='reduce')
    for url in argv[1:]:
        for chord, expected in cases.items():
            page.goto(url+'?c='+quote(chord,safe=''))
            page.locator('#keys-toggle').wait_for()
            page.locator('.pk.hl').first.wait_for()
            keys = page.locator('.pk.hl').evaluate_all("""ks=>ks.map(k=>[
                +k.dataset.midi,k.innerText.trim(),k.classList.contains('bass'),k.getBoundingClientRect().x
            ]).sort((a,b)=>a[3]-b[3])""")
            notes = page.locator('#notes-row b').evaluate_all("""ns=>ns.map(n=>[
                n.innerText.trim(),n.getBoundingClientRect().x,n.getBoundingClientRect().y
            ])""")
            assert [k[0] for k in keys]==expected, (chord,keys)
            assert [k[1] for k in keys]==[n[0] for n in notes], chord
            assert all(a[1]<b[1] and abs(a[2]-b[2])<2 for a,b in zip(notes,notes[1:])), notes
            assert [k[2] for k in keys]==['/' in chord]+[False]*(len(keys)-1)
            print(chord,expected,[k[1] for k in keys])
    browser.close()
