import { DurableObject } from 'cloudflare:workers';

const START = 100; // 널 프로토콜이 처음 가진 기여도(%)

/** 모든 방문자가 함께 보는 기여도 하나를 보관합니다. 한 곳에서만 고치므로 동시에 참여해도 값이 어긋나지 않습니다. */
export class NullProtocol extends DurableObject {
  async read() { return { contribution: (await this.ctx.storage.get('contribution')) ?? START }; }
  async write(value) { await this.ctx.storage.put('contribution', value); return this.read(); }
}

const json = (body, status = 200, extra = {}) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...extra } });

// 비밀 키 길이나 앞부분이 응답 시간으로 드러나지 않게 해시끼리 비교합니다
async function sameKey(given, secret) {
  const hash = (v) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(v));
  const [a, b] = await Promise.all([hash(given), hash(secret)]);
  return crypto.subtle.timingSafeEqual(a, b);
}

/** GET /api/state: 현재 기여도. POST /api/contribution: 운영자가 값을 바꿉니다(NULL_ADMIN_KEY 필요). */
export async function nullApi(request, env, path) {
  try {
    const book = env.NULL_PROTOCOL.get(env.NULL_PROTOCOL.idFromName('main'));
    if (path === 'state') return request.method === 'GET' ? json(await book.read()) : json({ code: 'METHOD' }, 405, { Allow: 'GET' });
    if (path !== 'contribution') return json({ code: 'NOT_FOUND' }, 404);
    if (request.method !== 'POST') return json({ code: 'METHOD' }, 405, { Allow: 'POST' });
    const key = (request.headers.get('Authorization') ?? '').replace(/^Bearer /, '');
    if (!env.NULL_ADMIN_KEY || !(await sameKey(key, env.NULL_ADMIN_KEY))) return json({ code: 'UNAUTHORIZED' }, 401);
    const raw = await request.text();
    let value;
    try { value = raw.length < 200 ? JSON.parse(raw)?.value : undefined; } catch { value = undefined; }
    if (typeof value !== 'number' || !(value >= 0 && value <= 100)) return json({ code: 'BAD_VALUE', message: 'value는 0에서 100 사이의 숫자여야 합니다.' }, 400);
    return json(await book.write(Math.round(value * 100) / 100));
  } catch (error) {
    console.error('null-protocol', error);
    return json({ code: 'SERVER', message: '잠시 후 다시 시도해 주세요.' }, 500);
  }
}
