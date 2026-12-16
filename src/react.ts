import React from 'react';
import { createComponent } from '@lit/react';

import { ULink as ULinkElement } from './components/ULink.js';
import { UOutlet as UOutletElement } from './components/UOutlet.js';
import { currentRoute, subscribeCurrentRoute, type CurrentRoute } from './internals/current-route.js';
import type { SelectionChannel } from './selection.js';

export type { CurrentRoute } from './internals/current-route.js';

/**
 * `u-link` 웹 컴포넌트를 React에서 사용할 수 있도록 래핑한 컴포넌트입니다.
 */
export const ULink = createComponent({
  react: React,
  tagName: 'u-link',
  elementClass: ULinkElement,
  events: {}
});

/**
 * `u-outlet` 웹 컴포넌트를 React에서 사용할 수 있도록 래핑한 컴포넌트입니다.
 */
export const UOutlet = createComponent({
  react: React,
  tagName: 'u-outlet',
  elementClass: UOutletElement,
  events: {}
});

/**
 * 지금 라우트를 React 상태로 — 이동이 끝날 때마다 다시 그린다. 첫 이동이 끝나기 전에는 `undefined`.
 *
 * 라우트의 `render` 가 돌려준 React 엘리먼트는 아웃렛이 제 React 루트에 그리므로 앱의 컨텍스트가 닿지 않는다. 컨텍스트를
 * 읽거나 다른 화면으로 가도 살아 있어야 하는 화면은 `render` 없이 라우트만 선언하고, 이 값으로 앱 자신의 트리에서 고른다.
 *
 * ```tsx
 * const current = useRoute();
 * if (current?.error) return <Failed error={current.error} />;
 * return current?.route?.id === 'request' ? <RequestPage id={current.params.id} /> : <HomePage />;
 * ```
 */
export function useRoute(): CurrentRoute | undefined {
  return React.useSyncExternalStore(subscribeCurrentRoute, currentRoute, currentRoute);
}

/**
 * 선택 채널(`selection()`)을 React 상태로 — 값이 바뀌면 다시 그린다. 이 값으로 시작한 비동기 작업은 `channel.signal` 을
 * 넘겨 늦은 응답을 버린다.
 *
 * ```tsx
 * const order = selection<string>('order', { query: 'order' });
 * const [id, setId] = useSelection(order);
 * ```
 */
export function useSelection<T>(channel: SelectionChannel<T>): [T | undefined, (value: T | undefined) => void] {
  const value = React.useSyncExternalStore(
    (onChange) => channel.subscribe(() => onChange()),
    () => channel.value,
    () => channel.value,
  );
  const set = React.useCallback((next: T | undefined) => channel.set(next), [channel]);
  return [value, set];
}
