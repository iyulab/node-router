// @vitest-environment happy-dom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { Router, currentRoutePath, navigate, selection } from '../src/index.js';
import type { RouterConfig } from '../src/index.js';

/** `mode: 'memory'` — the address and the history live in the router, the page's own are left alone. */

const routers: Router[] = [];
const text = (value: string) => Object.assign(document.createElement('p'), { textContent: value });

function open(config: Partial<RouterConfig> = {}) {
  const root = document.createElement('div');
  root.appendChild(document.createElement('u-outlet'));
  document.body.appendChild(root);
  const router = new Router({
    root,
    mode: 'memory',
    initialLoad: false,
    routes: [
      { path: '/', render: () => text('home') },
      { path: '/orders', render: (ctx) => text(`orders ${ctx.query.get('q') ?? ''}`.trim()) },
      { path: '/orders/:id', render: (ctx) => text(`order ${ctx.params.id}`) },
    ],
    ...config,
  });
  routers.push(router);
  return { root, router, shown: () => root.querySelector('p')?.textContent };
}

const link = (root: HTMLElement, href: string, attrs: Record<string, string> = {}) => {
  const a = document.createElement('a');
  a.setAttribute('href', href);
  for (const [name, value] of Object.entries(attrs)) a.setAttribute(name, value);
  root.appendChild(a);
  return a;
};

const click = (el: Element, init: MouseEventInit = {}) => {
  const event = new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, button: 0, ...init });
  el.dispatchEvent(event);
  return event;
};

afterEach(() => {
  while (routers.length) routers.pop()!.destroy();
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe("mode: 'memory'", () => {
  it('opens the initial path and never writes the page address or history', async () => {
    const push = vi.spyOn(window.history, 'pushState');
    const replace = vi.spyOn(window.history, 'replaceState');
    const before = window.location.href;
    const { router, shown } = open({ initialLoad: true, initialPath: '/orders?q=late' });
    await vi.waitFor(() => expect(shown()).toBe('orders late'));
    expect(router.mode).toBe('memory');
    expect(router.context?.navigation.type).toBe('push');
    await router.go('/orders/7');
    expect(shown()).toBe('order 7');
    expect(currentRoutePath()).toBe('/orders/7');
    expect(window.location.href).toBe(before);
    expect(push).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });

  it('starts at the basepath root without an initial path', () => {
    open({ basepath: '/app' });
    expect(currentRoutePath()).toBe('/app/');
  });

  it('resolves a relative initial path against the basepath', () => {
    open({ basepath: '/app', initialPath: 'orders/3' });
    expect(currentRoutePath()).toBe('/app/orders/3');
  });

  it('goes back and forward, keeps entry state, and drops forward entries on a new one', async () => {
    const { router, shown } = open({ initialPath: '/' });
    await router.go('/');
    await router.go('/orders');
    await router.go('/orders/1');
    router.back();
    await vi.waitFor(() => expect(shown()).toBe('orders'));
    expect(router.context?.navigation.type).toBe('traverse');
    router.forward();
    await vi.waitFor(() => expect(shown()).toBe('order 1'));
    router.back();
    router.back();
    await vi.waitFor(() => expect(shown()).toBe('home'));
    await router.go('/orders/2');
    router.forward();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(shown()).toBe('order 2');
  });

  it('does nothing when there is no entry to go back to', async () => {
    const { router, shown } = open({ initialPath: '/orders' });
    await router.go('/orders');
    router.back();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(shown()).toBe('orders');
    expect(currentRoutePath()).toBe('/orders');
  });

  it('asks leave on back, and stays on the entry when it refuses', async () => {
    const leave = vi.fn(() => false);
    const guarded = open({ initialPath: '/', routes: [
      { path: '/', render: () => text('home') },
      { path: '/edit', leave, render: () => text('edit') },
    ] });
    await guarded.router.go('/');
    await guarded.router.go('/edit');
    guarded.router.back();
    await vi.waitFor(() => expect(leave).toHaveBeenCalledTimes(1));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(guarded.shown()).toBe('edit');
    expect(currentRoutePath()).toBe('/edit');
    leave.mockReturnValue(true);
    guarded.router.back();
    await vi.waitFor(() => expect(guarded.shown()).toBe('home'));
  });

  it('asks an asynchronous leave and goes back once it agrees', async () => {
    const { router, shown } = open({ initialPath: '/', routes: [
      { path: '/', render: () => text('home') },
      { path: '/edit', leave: () => Promise.resolve(true), render: () => text('edit') },
    ] });
    await router.go('/');
    await router.go('/edit');
    router.back();
    await vi.waitFor(() => expect(shown()).toBe('home'));
    expect(currentRoutePath()).toBe('/');
  });

  it('serves links, navigate() and selection() from the same address', async () => {
    const { root, router, shown } = open({ basepath: '/', initialPath: '/orders' });
    await router.go('/orders');
    click(link(root, '?q=new'));
    await vi.waitFor(() => expect(shown()).toBe('orders new'));
    const routed = document.createElement('u-link');
    routed.setAttribute('href', '?q=old');
    root.appendChild(routed);
    (routed as HTMLElement).click();
    await vi.waitFor(() => expect(shown()).toBe('orders old'));
    const q = selection<string>('memory-q', { query: 'q' });
    expect(q.value).toBe('old');
    q.set('x');
    await vi.waitFor(() => expect(shown()).toBe('orders x'));
    navigate('/orders/9');
    await vi.waitFor(() => expect(shown()).toBe('order 9'));
    expect(q.value).toBeUndefined();
  });

  it('does not follow the Back button of the page', async () => {
    const { router, shown } = open({ initialPath: '/orders' });
    await router.go('/orders');
    const render = vi.fn();
    window.addEventListener('route-begin', render);
    window.dispatchEvent(new PopStateEvent('popstate'));
    await new Promise((resolve) => setTimeout(resolve, 20));
    window.removeEventListener('route-begin', render);
    expect(render).not.toHaveBeenCalled();
    expect(shown()).toBe('orders');
  });

  it('gives the page address back when it is destroyed, and only its own', async () => {
    const page = window.location.pathname;
    const first = open({ initialPath: '/orders' });
    const second = open({ initialPath: '/orders/5' });
    first.router.destroy();
    expect(currentRoutePath()).toBe('/orders/5');
    second.router.destroy();
    expect(currentRoutePath().split(/[?#]/)[0]).toBe(page);
  });

  it('a router on the page address is not served by a memory router left behind', () => {
    open({ initialPath: '/orders/5' });
    const { router } = open({ mode: 'history' });
    expect(router.mode).toBe('history');
    expect(currentRoutePath()).not.toBe('/orders/5');
  });

  it('keeps a copy of the entry state, as the browser does', async () => {
    const { router, shown } = open({ initialPath: '/' });
    const state = { from: { id: 1 } };
    await router.go('/orders', { state });
    state.from.id = 2;
    await router.go('/orders/1');
    router.back();
    await vi.waitFor(() => expect(shown()).toBe('orders'));
    await expect(router.go('/orders/2', { state: { fn: () => {} } })).rejects.toThrow();
  });
});

describe('scroll restoration without layout', () => {
  it('renders where elements have no scrollTo or scrollIntoView', async () => {
    const { router, root, shown } = open({ scrollRestoration: { container: () => root } });
    for (const name of ['scrollTo', 'scrollIntoView']) Object.defineProperty(root, name, { value: undefined });
    await router.go('/orders');
    expect(shown()).toBe('orders');
    await router.go('/orders/1');
    router.back();
    await vi.waitFor(() => expect(shown()).toBe('orders'));
  });
});

describe('plain anchors follow the rules of u-link', () => {
  it('leaves an Alt+click to the browser', () => {
    const { root } = open();
    expect(click(link(root, '/orders'), { altKey: true }).defaultPrevented).toBe(false);
  });

  it('routes target="_self" and leaves other targets to the browser', () => {
    const { root } = open();
    expect(click(link(root, '/orders', { target: '_self' })).defaultPrevented).toBe(true);
    expect(click(link(root, '/orders', { target: '_blank' })).defaultPrevented).toBe(false);
  });
});
