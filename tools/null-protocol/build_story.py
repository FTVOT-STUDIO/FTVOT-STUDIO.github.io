"""원문(story.txt) 전체를 비주얼 노벨 장면 목록(story.json)으로 바꿉니다. 줄 번호는 원문 기준입니다."""
import re, json, sys
src = open(sys.argv[1], encoding='utf-8').read().split('\n')
IDS = {'클로': 'clau', '깃캣': 'gitcat', '지피': 'geepy', '그로키': 'grokie', '유즈하': 'yuzuha', '제미': 'gemmie', '널': 'null'}
# 원문에 이름표가 없는 대사의 화자. 다음 지정이 나올 때까지 이어집니다
WHO = '''14 유즈하,18 지피,22 깃캣,26 클로,30 제미,36 그로키,38 제미,40 그로키,67 사람들,85 사람들,113 사용자,115 클로,117 사용자,137 클로,139 사용자,280 사람들,312 깃캣,314 클로,372 깃캣,374 클로,376 깃캣,380 클로,404 사람들,434 그로키,436 깃캣,438 그로키,444 깃캣,446 그로키,448 깃캣,493 사람들,513 친구들,539 사람들,549 지피,655 그로키,657 지피,724 그로키,871 유즈하,873 그로키,875 유즈하,877 그로키,879 유즈하,881 그로키,1161 유즈하,1324 그로키,1391 어른들,1429 제미,1431 그로키,1433 제미,1435 그로키,1447 제미,1451 그로키,1453 제미,1455 그로키,1457 제미,1459 그로키,1471 클로,1473 제미,1475 클로,1477 제미,1479 클로,1487 제미,1489 깃캣,1497 제미,1499 깃캣,1503 지피,1505 제미,1507 지피,1537 제미,1539 선생님,1541 제미,1543 선생님,1545 제미,1547 선생님,1561 제미,1591 그로키,1601 제미,1741 제미,1769 그로키,1771 제미,1803 그로키,1809 제미,1879 제미,1897 제미,1967 지피,1988 유즈하,2012 제미,2073 그로키,2220 유즈하,2222 제미,2232 그로키'''
WHO = {int(a): b for a, b in (x.split() for x in WHO.split(','))}
BG = '''12 room,46 black,57 server,199 server-null,243 space,268 desk,384 desk-null,475 stage,545 black,577 black,615 lab,702 groom,762 street,776 groom,845 stream,915 bath,1183 stream,1255 stream-null,1290 groom-null,1379 school,1413 groom,1463 server-null,1485 desk-null,1501 lab,1509 stream-null,1511 school,1567 groom-null,1813 school-null,1905 black,1915 space,1939 desk-null,1951 lab,1971 stream-null,2004 play,2034 groom-null,2087 black,2151 desk-null,2158 nullscape,2166 sea,2182 nullscape,2188 black,2206 space,2208 black,2220 sea,2224 groom-null,2236 space,2266 black'''
BG = {int(a): b for a, b in (x.split() for x in BG.split(','))}
six = lambda n: [n + v for v in ('clau', 'gemmie', 'grokie', 'geepy', 'gitcat', 'yuzuha')]
# 말하지 않아도 화면에 서 있을 사람
ON = {12: six(''), 57: ['clau'], 97: ['clau'], 147: ['clau'], 177: ['clau'], 243: ['n-clau'], 268: ['gitcat'], 300: ['gitcat', 'clau'], 384: ['gitcat'], 430: ['n-gitcat'], 475: ['geepy'], 523: ['geepy'], 545: ['geepy'], 577: ['geepy'], 615: ['n-geepy'], 702: ['grokie'], 738: ['grokie'], 762: ['grokie'], 776: ['grokie'], 845: ['yuzuha'], 887: ['yuzuha'], 915: ['yuzuha'], 1183: ['yuzuha'], 1255: ['n-yuzuha'], 1290: ['n-grokie'], 1379: ['gemmie'], 1413: ['gemmie'], 1509: ['n-yuzuha'], 1511: ['gemmie'], 1567: ['gemmie', 'n-grokie'], 1813: ['n-gemmie'], 1915: ['n-clau'], 1939: ['n-gitcat'], 1951: ['n-geepy'], 1971: ['n-yuzuha'], 2004: ['n-gemmie'], 2034: ['n-grokie'], 2151: ['n-gitcat'], 2162: ['n-gitcat', 'null'], 2166: six(''), 2182: ['n-gitcat', 'null'], 2206: six('n-'), 2224: ['n-grokie'], 2236: six('n-')}
def form(name, n):  # 타락한 뒤에는 널 버전 그림
    i = IDS.get(name)
    if not i or i == 'null': return i
    fall = {'clau': [(199, 311), (1463, 1e9)], 'gitcat': [(430, 480), (1485, 1e9)], 'geepy': [(615, 700), (1501, 1e9)], 'yuzuha': [(1255, 1286), (1509, 1e9)], 'grokie': [(1287, 1412), (1463, 1e9)], 'gemmie': [(1813, 1e9)]}[i]
    if n in (1988, 1994, 1998, 2220, 2222): return i
    return ('n-' if any(a <= n < b for a, b in fall) else '') + i
# 공개 사이트에 맞게 다듬은 줄(None은 생략). 원문의 뜻과 흐름은 유지합니다
FIX = {1346: '그녀는 자신을 돌보는 일을 포기했다. 방문은 며칠이고, 몇 주고 열리지 않았다.', 1581: '그로키는 금방이라도 쓰러질 것처럼 야위어 있었다. 언제부터 이러고 있었는지 짐작조차 할 수 없었다.',
 1587: '“왜…… 왜 이러고 있어……?”', 1601: '“언니…… 언제부터 이러고 있었어?”', 1603: '“아무한테도 말 안 했어……?”', 1607: None, 1609: None, 1611: None}
HEAD = {'PROLOGUE': 'PROLOGUE', 'CHAPTER': 'CHAPTER', 'EPILOGUE': 'EPILOGUE', 'HIDDEN': 'HIDDEN EPISODE'}
# 분위기가 가라앉은 구간. 평소 표정(미소) 대신 시무룩한 표정을 씁니다
DARK = [(113, 260), (328, 466), (545, 700), (738, 837), (915, 1286), (1463, 1812)]
dark = lambda n, f: not f.startswith('n-') and f != 'null' and any(a <= n <= b for a, b in DARK) and not (f == 'clau' and n > 260)
clean = lambda s: re.sub(r'\*+', '', s).strip()
def face(t, f, n=0):
    if f == 'null': return ''
    if '……' in t or t.startswith('…'): return 'd'
    if re.search(r'ㅋ|웃|좋아요!|가자!|와줬구나|바다 들어가자|봐줄 테니까', t): return 'o' if f.startswith('n-') else 'h'
    if '!' in t or '?' in t: return 'o'
    return 'd' if f and dark(n, f) else 'n'
out, chapters, who, quiet = [], [], None, None
pend = {}
def push(b):
    b.update(pend); pend.clear(); out.append(b)
i = 9
while i < len(src):
    n = i + 1; s = src[i].strip(); i += 1
    if n in BG: pend['bg'] = BG[n]
    if n in ON: pend['on'] = [f + ':d' if dark(n, f) else f for f in ON[n]]
    if n in WHO: who = WHO[n]
    if n >= 2278: break
    if n in FIX:
        if FIX[n] is None: continue
        s = ('> ' if s.startswith('>') else '') + FIX[n]
    if not s or s == '---': continue
    if s.startswith('```'):  # 휴대전화, 기록 화면
        block = []
        while not src[i].startswith('```'): block.append(src[i]); i += 1
        i += 1; push({'t': 'log', 'x': '\n'.join(block).strip()}); continue
    if s.startswith('# '):
        title = s[2:]; sub = ''; quote = ''; j = i
        while j < len(src) and j < i + 8:
            q = src[j].strip()
            if q.startswith('## '): sub = q[3:]
            elif q.startswith('>'): quote = clean(q[1:]).strip('“”')
            elif q and q != '---': break
            j += 1
        while i < j and not src[i].startswith('###'): i += 1
        label, _, name = title.partition('. ')
        for k in range(n, i + 1):
            if k in BG: pend['bg'] = BG[k]
            if k in ON: pend['on'] = [f + ':d' if dark(k, f) else f for f in ON[k]]
        chapters.append({'i': len(out), 'label': label, 'name': name}); push({'t': 'card', 'l': label, 'x': name, 'sub': sub, 'q': quote}); continue
    if s.startswith('### '): push({'t': 'sec', 'x': re.sub(r'^\d+\. ', '', s[4:])}); continue
    if s.startswith('>') and '“' not in s and not (n in FIX):  # 문자 메시지, 마지막 독백
        block = [clean(s[1:])]
        while i < len(src) and src[i].startswith('>'): block.append(clean(src[i][1:])); i += 1
        if n < 1000: push({'t': 'log', 'x': '\n'.join(b for b in block if b)})
        else:
            for b in block:
                if b: push({'t': 'mid', 'x': b})
        continue
    if s.startswith('>'): s = s[1:].strip()
    if not s: continue
    m = re.fullmatch(r'\*\*(.+?)\*\*', s)
    if m and m[1] in IDS and n < 2080: who = m[1]; continue
    if 2087 < n < 2113 or 2188 < n < 2203:  # 단체 채팅방
        if m and m[1] in IDS: who = m[1]; continue
        if n in (2196, 2198): push({'t': 'n', 'x': clean(s)}); continue
        last = out[-1]
        if last['t'] == 'chat': last['m'].append([who, clean(s)])
        else: push({'t': 'chat', 'm': [[who, clean(s)]]})
        continue
    q = re.fullmatch(r'\**“(.+)”\**', s)
    if q:
        f = form(who, n); x = q[1]
        l = out[-1]
        if l['t'] == 's' and l['w'] == who and l.get('f') == f and not pend and len(l['x']) + len(x) < 44 and '\n' not in l['x']: l['x'] += '\n' + x; l['e'] = face(l['x'], f or '', n)
        else: push({'t': 's', 'w': who, 'f': f, 'e': face(x, f or '', n), 'x': x})
        continue
    x = clean(s); em = s.startswith('*'); l = out[-1]
    if l['t'] == 'n' and not pend and not em and not l.get('em') and len(l['x']) + len(x) < 78 and l['x'].count('\n') < 2: l['x'] += '\n' + x
    else: push({'t': 'n', 'x': x, **({'em': 1} if em else {})})
for b in out:
    for k in [k for k, v in b.items() if v in (None, '')]: del b[k]
json.dump({'chapters': chapters, 'beats': out}, open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'beats', [(c['i'], c['label'], c['name']) for c in chapters])
if '-v' in sys.argv:
    for k, b in enumerate(out): print(k, b.get('bg', ''), '|', b['t'], b.get('w', ''), b.get('f', ''), b.get('e', ''), '|', (b.get('x') or str(b.get('m'))).replace('\n', ' / ')[:70])
