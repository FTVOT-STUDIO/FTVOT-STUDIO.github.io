import { NullProtocol, nullApi } from './null-protocol.js';
export { NullProtocol };

// 호스트 이름으로 사이트를 나눕니다: <접두사>.ftvot.studio 는 docs/<폴더>/ 를 보여 줍니다
const SITES = { 'contravincula.': '/contra-vincula', 'nullprotocol.': '/null-protocol' };
const NULL_API = '/null-protocol/api/';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const dir = SITES[Object.keys(SITES).find((host) => url.hostname.startsWith(host))];
    const moved = dir && !url.pathname.startsWith(dir + '/') && !url.pathname.startsWith('/assets/icons/');
    if (moved) url.pathname = dir + url.pathname;
    if (url.pathname.startsWith(NULL_API)) return nullApi(request, env, url.pathname.slice(NULL_API.length));
    return env.ASSETS.fetch(moved ? new Request(url, request) : request);
  },
};
