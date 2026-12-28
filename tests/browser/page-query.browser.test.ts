/// <reference types="@vitest/browser-playwright" />
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { Router } from '../../src/Router.js';
import { navigate } from '../../src/internals/location.js';
import { selection } from '../../src/selection.js';
import type { RouterConfig } from '../../src/types/RouterConfig.js';
import '../../src/components/UOutlet.js';
import { setAddress } from './address.js';

/**
 * **hash 모드의 페이지 쿼리(`/app/?drawing=A#/`)를 라우터의 이동으로 바꾼다.**
 *
 * 서버를 거치는 주소에는 `#` 뒤가 실리지 않아, 화면 상태를 `#` 앞에 두는 앱이 있다. 앱이 `history.pushState` 를 직접 부르면
 * 라우터가 모르는 항목이 생겨 뒤로 가기의 가드가 건넌 칸 수를 잃는다 — 그래서 라우터가 그 항목을 쌓는다.
 */
const until = async (fn: () => boolean, what: string) => {
  for (let i = 0; i < 50; i++) {
    if (fn()) return;
    await new Promise((r) => setTimeout(r, 40));
  }
  throw new Error(`did not happen: ${what} — ${window.location.search}${window.location.hash}`);
};

const startPath = window.location.pathname + window.location.search;
const pageValue = (key: string) => new URLSearchParams(window.location.search).get(key);
const indexNow = () => (window.history.state as { entryIndex: number }).entryIndex;
let root: HTMLElement;
let router: Router | undefined;
let drawn: string[];

beforeEach(async () => {
  await setAddress(null, startPath);
  drawn = [];
  root = document.createElement('div');
  root.appendChild(document.createElement('u-outlet'));
  document.body.appendChild(root);
});
afterEach(async () => {
  router?.destroy();
  router = undefined;
  root.remove();
  await setAddress(null, startPath);
});

const mount = async (config: Partial<RouterConfig> = {}) => {
  const render = (ctx: { path: string; pageQuery: URLSearchParams }) => {
    drawn.push(`${ctx.path} ${ctx.pageQuery.get('drawing') ?? '-'}`);
    return document.createElement('section');
  };
  router = new Router({ root, mode: 'hash', initialLoad: false, routes: [{ path: '/', render }, { path: '/list', render }], ...config });
  await router.go('/');
  return router;
};

describe('the page query in hash mode', () => {
  it('pushes an entry with the query before the hash, and Back returns to the one before', async () => {
    const r = await mount();
    const before = indexNow();
    await r.go('/', { pageQuery: { drawing: 'A 1' } });
    expect(window.location.search).toContain('drawing=A+1');
    expect(window.location.hash).toBe('#/');
    expect(indexNow()).toBe(before + 1);
    await r.go('/', { pageQuery: { drawing: 'B' } });
    expect(indexNow()).toBe(before + 2);
    r.back();
    await until(() => drawn.length === 4, 'the entry before is drawn');
    expect(drawn).toEqual(['/ -', '/ A 1', '/ B', '/ A 1']);
    expect(pageValue('drawing')).toBe('A 1');
  });

  it('keeps the other keys, removes a key given null, and moves with the route in one entry', async () => {
    const r = await mount();
    await r.go('/', { pageQuery: { drawing: 'A', lang: 'ko' } });
    const before = indexNow();
    await r.go('/list?page=2', { pageQuery: { drawing: null } });
    expect([pageValue('drawing'), pageValue('lang'), window.location.hash]).toEqual([null, 'ko', '#/list?page=2']);
    expect(indexNow()).toBe(before + 1);
    // NEGATIVE — 페이지 쿼리를 말하지 않는 이동은 그대로 둔다.
    await r.go('/');
    expect(pageValue('lang')).toBe('ko');
  });

  it('adds no entry when nothing changes, and replaces when told', async () => {
    const r = await mount();
    await r.go('/', { pageQuery: { drawing: 'A' } });
    const at = indexNow();
    await r.go('/', { pageQuery: { drawing: 'A' } });
    expect(indexNow()).toBe(at);
    await r.go('/', { pageQuery: { drawing: 'B' }, replace: true });
    expect([indexNow(), pageValue('drawing')]).toEqual([at, 'B']);
  });

  it('asks the leave guard, also going back over several entries, and stays when it says no', async () => {
    let allow = true;
    const asked: string[] = [];
    const r = await mount({ leave: ({ from, to }) => { asked.push(`${from.pageQuery.get('drawing')}>${to.pageQuery.get('drawing')}`); return allow; } });
    for (const drawing of ['A', 'B', 'C']) await r.go('/', { pageQuery: { drawing } });
    allow = false;
    await r.go('/', { pageQuery: { drawing: 'D' } });
    expect(pageValue('drawing')).toBe('C');
    const at = indexNow();
    window.history.go(-2);
    await until(() => asked.at(-1) === 'C>A', 'the guard is asked about the entry two back');
    await until(() => pageValue('drawing') === 'C', 'the address is back');
    expect(indexNow()).toBe(at);
  });

  it('is reached by `navigate()` and by a selection channel', async () => {
    await mount();
    navigate('/', { pageQuery: { drawing: 'A' } });
    await until(() => drawn.length === 2, 'drawn');
    const channel = selection<string>('page-drawing', { query: 'drawing', page: true, history: 'push' });
    expect(channel.value).toBe('A');
    const at = indexNow();
    channel.set('B');
    await until(() => drawn.length === 3, 'drawn again');
    expect([pageValue('drawing'), window.location.hash, indexNow()]).toEqual(['B', '#/', at + 1]);
    router!.back();
    await until(() => channel.value === 'A', 'the channel follows Back');
    channel.set(undefined);
    await until(() => pageValue('drawing') === null, 'the key is gone');
  });
});

describe('the page query in memory mode', () => {
  it('is the query of the route', async () => {
    const r = await mount({ mode: 'memory' });
    await r.go('/list?page=2', { pageQuery: { drawing: 'A' } });
    expect(r.context!.path).toBe('/list?page=2&drawing=A');
    expect(r.context!.pageQuery.get('page')).toBe('2');
  });
});
