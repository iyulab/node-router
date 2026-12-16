import type { RouteConfig } from '../types/RouteConfig.js';
import type { RouteContext } from '../types/RouteContext.js';
import type { RouteError } from '../types/RouteError.js';

/** 지금 화면의 라우트 — 마지막으로 끝난 이동의 문맥과, 그 주소에 맞은 라우트. */
export interface CurrentRoute extends RouteContext {
  /** 주소에 맞은 가장 안쪽 라우트 — 맞은 것이 없으면(404) 없다. 앱은 `route?.id` 로 화면을 고른다. */
  route?: RouteConfig;
  /** 맞은 라우트 사슬(부모 → 자식). */
  routes: readonly RouteConfig[];
  /** 이동이 실패했으면 그 오류 — 아웃렛에는 fallback 이 그려져 있다. */
  error?: RouteError;
}

/**
 * 라우터 인스턴스를 쥐지 않은 코드(`useRoute()`)가 읽는 자리. `currentRoutePath()` 처럼 마지막에 이동을 끝낸 라우터의 것이다.
 * 이동마다 새 객체 하나 — 같은 이동을 몇 번 읽어도 같은 참조라 React 의 외부 저장소로 그대로 쓴다.
 */
let current: { owner: object; value: CurrentRoute } | undefined;
const listeners = new Set<() => void>();

export function currentRoute(): CurrentRoute | undefined {
  return current?.value;
}

export function subscribeCurrentRoute(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setCurrentRoute(owner: object, context: RouteContext, routes: readonly RouteConfig[], error?: RouteError): void {
  current = { owner, value: { ...context, routes, route: routes.at(-1), error } };
  for (const listener of [...listeners]) listener();
}

/** 치운 라우터의 것이면 비운다 — 다른 라우터가 이미 넘겨받았으면 그대로 둔다. */
export function clearCurrentRoute(owner: object): void {
  if (current?.owner !== owner) return;
  current = undefined;
  for (const listener of [...listeners]) listener();
}
