"""Generate the app's voice files from tools/phrases.json -> audio/*.mp3 + audio/manifest.json.

Run:  node tools/phrases.js && tools/.venv/Scripts/python.exe tools/gen_audio.py   (add --force to redo everything)

NOTE: edge-tts uses Microsoft's Edge read-aloud service. Fine for private testing. Before SELLING the app,
switch to a licensed voice (Azure Speech, or your own recordings) and re-run this script.
"""
import asyncio, hashlib, json, pathlib, sys

import edge_tts

ROOT = pathlib.Path(__file__).resolve().parent.parent
# One voice per cast member, following the Brand Kit's voice direction (p.11-14).
VOICES = {
    'pip':    ('en-US-AnaNeural', '-4%', '+0Hz'),        # bright, young, slightly breathy
    'ellie':  ('en-GB-MaisieNeural', '-4%', '+0Hz'),     # cheerful and melodic
    'leo':    ('en-US-GuyNeural', '-6%', '+6Hz'),         # big, warm, sing-song
    'dusty':  ('en-US-AndrewNeural', '-14%', '-2Hz'),     # slow, gentle drawl
    'hoot':   ('en-GB-RyanNeural', '-12%', '-4Hz'),       # cosy, unhurried grandparent
    'dovey':  ('en-US-AvaNeural', '-14%', '+0Hz'),        # soft, slow and warm
    'hettie': ('en-GB-SoniaNeural', '-10%', '+0Hz'),      # warm, motherly and calm
}
OUT = ROOT / 'audio'
force = '--force' in sys.argv


async def one(sem, item, manifest):
    voice, rate, pitch = VOICES.get(item.get('voice', 'pip'), VOICES['pip'])
    name = hashlib.sha1(f"{voice}|{rate}|{pitch}|{item['text']}".encode()).hexdigest()[:10] + '.mp3'
    path = OUT / name
    manifest[item['key']] = 'audio/' + name
    if path.exists() and not force:
        return
    async with sem:
        for attempt in range(4):
            try:
                await edge_tts.Communicate(item['text'], voice, rate=rate, pitch=pitch).save(str(path))
                return
            except Exception as e:  # network hiccup: retry
                if attempt == 3:
                    print('FAILED', item['key'], e)
                await asyncio.sleep(1.5)


async def main():
    OUT.mkdir(exist_ok=True)
    items = json.loads((ROOT / 'tools' / 'phrases.json').read_text(encoding='utf-8'))
    manifest, sem = {}, asyncio.Semaphore(5)
    await asyncio.gather(*(one(sem, i, manifest) for i in items))
    missing = [k for k, f in manifest.items() if not (ROOT / f).exists()]
    keep = {pathlib.Path(f).name for f in manifest.values()}
    for stale in OUT.glob('*.mp3'):
        if stale.name not in keep:
            stale.unlink()
    (OUT / 'manifest.json').write_text(json.dumps(manifest, indent=1), encoding='utf-8')
    print(f'{len(manifest)} phrases, {len(missing)} missing, {sum(p.stat().st_size for p in OUT.glob("*.mp3")) // 1024} KB')


asyncio.run(main())
