"""Fetch real animal / instrument sounds from Openverse (CC0 only, mostly Freesound).
Run: tools/.venv/Scripts/python.exe tools/fetch_sounds.py [--force]
Writes sounds/<id>.mp3 and sounds/LICENSES.md (source, author, licence for every file).

Downloads are untrusted data: they land in sounds/_dl/ first, are checked (size, MP3 header),
and only then moved into sounds/. Nothing downloaded is ever executed.
"""
import json, pathlib, shutil, sys, time, urllib.error, urllib.parse, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'sounds'; DL = OUT / '_dl'
OUT.mkdir(exist_ok=True); DL.mkdir(exist_ok=True)
force = '--force' in sys.argv
only = [a for a in sys.argv[1:] if not a.startswith('--')]   # e.g. fetch_sounds.py monkey bird
UA = {'User-Agent': 'toddler-app-sound-fetcher/1.0'}

# Words that make a clip wrong for toddlers (scary, fake, or not really the animal).
BAN = ['angry', 'creepy', 'growls', 'robot', 'baby', 'language', 'cartoon', 'interview', 'alarm', 'toy', 'scream', 'imitation', 'impression', 'human', 'voice', 'vocal', 'growl', 'attack', 'angry', 'fight', 'click', 'synth', 'distort', 'burp', 'kill', 'dying', 'horror']

# Hand-checked clips allowed even if a ban word is in the title (title must match exactly).
ALLOW = {'elephant': 'Elephant Trumpets Growls.flac'}

# id -> (search query, words that must appear in the title, max seconds)
WANT = {
    'cow': ('cow moo', ['moo', 'cow'], 5), 'dog': ('dog bark', ['bark', 'dog'], 4), 'cat': ('cat meow', ['meow', 'cat'], 4),
    'duck': ('duck quack', ['quack', 'duck'], 4), 'sheep': ('sheep baa', ['sheep', 'baa', 'bleat'], 5), 'pig': ('pig oink', ['pig', 'oink', 'grunt'], 5),
    'horse': ('horse neigh', ['horse', 'neigh', 'whinny'], 5), 'chicken': ('hen clucking', ['chicken', 'hen', 'cluck'], 5),
    'rooster': ('rooster crow', ['rooster', 'crow', 'cock'], 6), 'lion': ('lion roar', ['lion', 'roar'], 6),
    'elephant': ('elephant trumpeting', ['elephant'], 8), 'owl': ('owl hoot', ['owl', 'hoot'], 5), 'frog': ('frog croak', ['frog', 'croak'], 5),
    'bird': ('bird tweet', ['bird', 'chirp', 'tweet', 'song', 'robin', 'sparrow', 'finch'], 5), 'bee': ('bee buzz', ['bee', 'buzz'], 5), 'donkey': ('donkey bray', ['donkey', 'bray'], 6),
    'monkey': ('howler monkey', ['monkey', 'chimp', 'gibbon', 'macaque'], 6), 'goat': ('goat bleat', ['goat'], 5),
    'drum': ('drum hit', ['drum', 'tom', 'kick'], 2.5), 'bell': ('bell ding', ['bell', 'ding'], 4),
    'xylophone': ('xylophone note', ['xylophone', 'glockenspiel', 'marimba'], 3), 'shaker': ('shaker maraca', ['shaker', 'maraca', 'rattle'], 3),
}


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
        return r.read()


def search(q):
    # anonymous Openverse callers may ask for at most 20 results per page; back off when rate-limited
    qs = urllib.parse.urlencode({'q': q, 'license': 'cc0', 'page_size': 20})
    for wait in (0, 20, 45, 90):
        time.sleep(wait)
        try:
            return json.loads(get(f'https://api.openverse.org/v1/audio/?{qs}')).get('results', [])
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
    return []


def ok_mp3(b):   # MP3 (ID3 tag or frame sync) or Ogg container; anything else is rejected
    return len(b) > 3000 and (b[:3] == b'ID3' or b[:4] == b'OggS' or (b[0] == 0xFF and (b[1] & 0xE0) == 0xE0))


log = []
for sid, (q, words, maxs) in WANT.items():
    dest = OUT / f'{sid}.mp3'
    if dest.exists() and not force and sid not in only:
        prev = json.loads((OUT / 'sources.json').read_text()).get(sid) if (OUT / 'sources.json').exists() else None
        if prev: log.append((sid, prev)); continue
    try:
        res = search(q)
    except Exception as e:
        print('search failed', sid, e); continue
    picks = [r for r in res if r.get('license') == 'cc0' and r.get('filetype') in ('mp3', 'ogg') and r.get('duration') and 600 <= r['duration'] <= maxs * 1000
             and any(w in (r.get('title') or '').lower() for w in words)
             and (r.get('title') == ALLOW.get(sid) or not any(b in (r.get('title') or '').lower() for b in BAN))]
    picks.sort(key=lambda r: abs(r['duration'] - min(2500, maxs * 700)))
    for r in picks[:4]:
        try:
            b = get(r['url'])
        except Exception:
            continue
        tmp = DL / f'{sid}.part'
        tmp.write_bytes(b)
        if ok_mp3(b):
            shutil.move(str(tmp), dest)
            meta = dict(title=r.get('title'), creator=r.get('creator'), provider=r.get('provider'), license='CC0 1.0',
                        page=r.get('foreign_landing_url'), seconds=round(r['duration'] / 1000, 1))
            log.append((sid, meta)); print('ok  ', sid, meta['seconds'], 's', meta['title'][:40]); break
        tmp.unlink(missing_ok=True)
    else:
        print('MISS', sid, f'({len(picks)} candidates)')
    time.sleep(4)

shutil.rmtree(DL, ignore_errors=True)
src = dict(log)
(OUT / 'sources.json').write_text(json.dumps(src, indent=1), encoding='utf-8')
lines = ['# Sound licences', '', 'All files are CC0 1.0 (public domain): free for commercial use, no attribution required.',
         'Credited here anyway, with thanks.', '', '| File | Title | Creator | Source |', '|---|---|---|---|']
lines += [f"| {k}.mp3 | {v['title']} | {v['creator']} | [{v['provider']}]({v['page']}) |" for k, v in sorted(src.items())]
(OUT / 'LICENSES.md').write_text('\n'.join(lines) + '\n', encoding='utf-8')
print(len(src), 'of', len(WANT), 'sounds ready')
