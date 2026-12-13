# usage: python run.py <jsfile> [url] [screenshot]  -> evaluates async JS body, prints JSON result + console errors
import sys, json, asyncio
from playwright.async_api import async_playwright
CHROME = r'C:\Users\arack\AppData\Local\ms-playwright\chromium-1208\chrome-win64\chrome.exe'
js = open(sys.argv[1], encoding='utf8').read()
url = sys.argv[2] if len(sys.argv) > 2 else 'http://localhost:8781/?debug'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, headless=True,
                                    args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': 1280, 'height': 800})
        logs = []
        pg.on('console', lambda m: logs.append(f'[{m.type}] {m.text}') if m.type in ('error', 'warning') else None)
        pg.on('pageerror', lambda e: logs.append(f'[pageerror] {e}'))
        await pg.goto(url)
        try:
          await pg.wait_for_function('window.__g && window.__g.parts && window.__g.parts.length > 0 && Object.keys(window.__g.MODEL_GEO).length >= 22', timeout=120000)
        except Exception as e:
          print('TIMEOUT', logs); raise
        await pg.wait_for_timeout(1500)
        r = await pg.evaluate('async () => {' + js + '}')
        print(json.dumps(r, indent=1) if not isinstance(r, str) else r)
        if len(sys.argv) > 3:
            await pg.wait_for_timeout(800)
            await pg.screenshot(path=sys.argv[3])
        print('CONSOLE:', logs if logs else 'clean')
        await b.close()
asyncio.run(main())
