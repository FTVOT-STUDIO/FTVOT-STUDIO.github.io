"""대본(story.txt)을 장면 목록(story.json)으로 바꾸고, 없는 그림이나 소리를 부르는 줄이 있으면 멈춥니다."""
import json, sys, os, re
src, site = sys.argv[1], sys.argv[2]
NAME = dict(clau='클로', geepy='지피', gemmie='제미', grokie='그로키', gitcat='깃캣', yuzuha='유즈하', null='널' if 'ending' in sys.argv else '???')
beats, chapters, pend, phone = [], [], {}, None
# 배경마다 깔리는 환경음. 대본의 @amb 가 있으면 그쪽이 앞섭니다
NICK = dict(clau='아뉴데이', gitcat='깃브리치', geepy='지니어스', yuzuha='올뮤트', grokie='두머', gemmie='제미나인')
AMB = dict(room='birds', sea='sea birds', helper='birds', empty='clock room', twophones='hum clock', world='wind heart', desk='hum', credits='ring', calls='static heart', desk_n='hum room', podium='', medals='clock room', hexagon='ring', lab='hum heart', groom='', groom_n='clock room',
 street='rain', stream='hum', comments='static murmur', door='wind heart', bath='drip heart', line='static heart', lastlive='static heart', covered='ring room', school='crowd', teachers='murmur heart', siren='heartfast', seaset='sea', play='wind', dark='room', nullscape='wind ring', crack='sea static', fleet='room')
WHO = {v: k for k, v in dict(clau='클로', geepy='지피', gemmie='제미', grokie='그로키', gitcat='깃캣', yuzuha='유즈하').items()}
has = lambda p: os.path.exists(f'{site}/assets/{p}')
def need(p, n): assert has(p), f'{n}줄: {p} 없음'
def push(b): b.update(pend); pend.clear(); beats.append(b)
def cast(tok, n):
    who, _, face = tok.partition(':')
    need(f'c/{who}.webp', n); face and need(f'c/{who}-{face}.webp', n); return tok
for n, raw in enumerate(open(src, encoding='utf-8'), 1):
    s = raw.strip()
    if not s: continue
    if phone is not None:
        if s == '[/]':
            head, *opt = [v.strip() for v in phone[0].split('|')]; kind, _, title = head.partition(' '); b = {'t': 'phone', 'k': kind, 'l': title, 'x': '\n'.join(phone[1:])}
            assert kind in ('chat', 'live', 'card', 'sys'), f'{n}줄: {kind}'
            for o in opt:
                if o.startswith('me='): b['me'] = o[3:]
                elif o.startswith('face='): b['face'] = o[5:]
                else: b['un'] = o
            push(b); phone = None
        else: phone.append(s)
        continue
    if s.startswith('['): phone = [s.strip('[]')]; continue
    if s.startswith('# '):
        l, x, sub = [v.strip() for v in s[2:].split('|')]; chapters.append({'i': len(beats), 'l': l or '처음', 'x': x}); push({'t': 'card', 'l': l, 'x': x, 'sub': sub}); continue
    if s.startswith('@reveal'):
        f, x, sub, say = [v.strip() for v in s[8:].split('|')]; need(f'c/{f}.webp', n); push({'t': 'reveal', 'f': f, 'x': x, 'sub': sub, 'say': say}); continue
    if s == '@photo': push({'t': 'photo', 'x': '열두 명의 바다'}); continue
    if s == '@logo': push({'t': 'logo', 'x': 'NULL PROTOCOL'}); continue
    if s.startswith('@'):
        for d in re.split(r'\s+(?=@)', s):
            k, *v = d[1:].split()
            if k == 'bg': need(f'bg/{v[0]}-0.webp', n); pend['amb'] = AMB[v[0]]
            if k == 'amb': [need(f'audio/a-{x}.mp3', n) for x in v if x != 'none']; pend['amb'] = ' '.join(x for x in v if x != 'none'); continue
            if k == 'bgm' and v[0] != 'none': need(f'audio/{v[0]}.mp3', n)
            if k == 'sfx': need(f'audio/s-{v[0]}.mp3', n)
            assert k in ('bg', 'bgm', 'sfx', 'fx', 'drain', 'on', 'flood', 'call'), f'{n}줄: @{k}'
            pend[k] = [cast(t, n) for t in v] if k == 'on' else int(v[0]) if k in ('drain', 'flood', 'call') else v[0]
        continue
    if s.startswith('>'): push({'t': 'big', 'x': s[1:]}); continue
    if '|' in s:
        who, x = s.split('|', 1); key, _, face = who.partition(':'); base = re.sub('^[xn]-', '', key)
        if base in NAME: cast(who, n); push({'t': 's', 'w': (NICK[base]+' ' if key.startswith('n-') else '')+NAME[base], 'f': key, 'e': face, 'x': x})
        else: push({'t': 's', 'w': who, 'x': x})
        assert not x.endswith('.') or x.endswith('...'), f'{n}줄: 대사 끝 마침표'
    else: push({'t': 'n', 'x': s})
assert not pend and phone is None, pend
json.dump({'chapters': chapters, 'beats': beats}, open(f'{site}/{sys.argv[3] if len(sys.argv) > 3 else "story"}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(beats), '장면', len(chapters), '챕터')
