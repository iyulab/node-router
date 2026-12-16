// @vitest-environment happy-dom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createContext, createElement, useContext, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import { Router } from '../src/Router.js';
import { useRoute } from '../src/react.js';
import { NotFoundError } from '../src/types/RouteError.js';
import type { RouteConfig } from '../src/types/RouteConfig.js';

/**
 * `useRoute()` — the app picks its screen inside its own React tree, so its contexts reach the screen and a screen can
 * outlive a navigation. The routes it picks from have no `render`.
 */
const Host = createContext('default');

describe('useRoute', () => {
  let outletRoot: HTMLElement;
  let appHost: HTMLElement;
  let app: Root;
  let router: Router | undefined;
  let mounts: number;

  function Canvas() {
    useEffect(() => { mounts += 1; }, []);
    const [label] = useState(() => `canvas-${mounts}`);
    return createElement('i', null, label);
  }
  function Screen() {
    const host = useContext(Host);
    const current = useRoute();
    const text = !current ? 'none'
      : current.error ? `error ${current.error.code} ${current.route?.id ?? '-'}`
        : `${current.route?.id} ${current.params.id ?? '-'} ${current.query.get('tab') ?? '-'} ${current.path}`;
    return createElement('p', null, `${host} | ${text}`, createElement(Canvas));
  }
  const text = () => {
    flushSync(() => {});
    return appHost.querySelector('p')!.firstChild!.textContent;
  };
  const make = (routes: RouteConfig[]) =>
    (router = new Router({ root: outletRoot, basepath: '/', routes, initialLoad: false }));

  beforeEach(() => {
    mounts = 0;
    history.replaceState(null, '', '/');
    outletRoot = document.createElement('div');
    outletRoot.append(document.createElement('u-outlet'));
    appHost = document.createElement('div');
    document.body.append(outletRoot, appHost);
    app = createRoot(appHost);
    flushSync(() => app.render(createElement(Host.Provider, { value: 'app' }, createElement(Screen))));
  });
  afterEach(() => {
    router?.destroy();
    app.unmount();
    document.body.replaceChildren();
  });

  const ROUTES: RouteConfig[] = [{ id: 'home', index: true }, { id: 'request', path: '/requests/:id' }];

  it('gives the matched route to a component in the app tree, with its contexts', async () => {
    const r = make(ROUTES);
    expect(text()).toBe('app | none');
    await r.go('/requests/7?tab=log');
    expect(text()).toBe('app | request 7 log /requests/7?tab=log');
    await r.go('/');
    expect(text()).toBe('app | home - - /');
  });

  it('keeps the app tree mounted across navigations', async () => {
    const r = make(ROUTES);
    await r.go('/requests/7');
    await r.go('/requests/8');
    await r.go('/');
    expect(text()).toContain('home');
    expect(mounts).toBe(1);
  });

  it('reports a failed navigation — no match, or the route itself refused', async () => {
    const r = make([...ROUTES, { id: 'gone', path: '/gone', render: () => { throw new NotFoundError('/gone'); } }]);
    await r.go('/nowhere');
    expect(text()).toBe('app | error 404 -');
    await r.go('/gone');
    expect(text()).toBe('app | error 404 gone');
    await r.go('/');
    expect(text()).toBe('app | home - - /');
  });

  it('a route without render empties the outlet — the previous screen and the fallback do not stay', async () => {
    const r = make([...ROUTES, { id: 'drawn', path: '/drawn', render: () => createElement('b', null, 'drawn') }]);
    const outlet = outletRoot.querySelector('u-outlet')!;
    await r.go('/drawn');
    expect(outlet.textContent).toBe('drawn');
    await r.go('/');
    expect(outlet.childNodes).toHaveLength(0);
    await r.go('/nowhere');
    expect(outlet.childNodes.length).toBeGreaterThan(0);
    await r.go('/');
    expect(outlet.childNodes).toHaveLength(0);
    await r.go('/drawn');
    expect(outlet.textContent).toBe('drawn');
  });

  it('is empty again after the router is destroyed', async () => {
    const r = make(ROUTES);
    await r.go('/requests/7');
    r.destroy();
    expect(text()).toBe('app | none');
  });

  it('a component connected after the navigation reads the route at once', async () => {
    const r = make(ROUTES);
    await r.go('/requests/9');
    const late = document.createElement('div');
    const lateRoot = createRoot(late);
    flushSync(() => lateRoot.render(createElement(Screen)));
    expect(late.querySelector('p')!.firstChild!.textContent).toBe('default | request 9 - /requests/9');
    lateRoot.unmount();
  });
});
