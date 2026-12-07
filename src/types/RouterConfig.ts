import type { FallbackRouteConfig, RouteConfig } from "./RouteConfig";
import type { RouteContext, RouteLeaveContext } from "./RouteContext";

/**
 * 라우터 설정
 */
export interface RouterConfig {
    /**
   * 라우터가 연결될 최상위 엘리먼트
   */
  root: HTMLElement;
  
  /**
   * 라우터의 기본 경로
   * - 라우터의 기본 경로는 URL의 시작점입니다.
   * - URLPattern을 사용하여 경로를 탐색합니다.
   * @default  '/'
   */
  basepath?: string;

  /**
   * 라우트를 주소의 어디에서 읽는가.
   * - `'history'`: 경로(`/app/orders/1`). 서버가 앱의 모든 경로에 같은 문서를 돌려줘야 새로고침·딥링크가 동작한다.
   * - `'hash'`: `#` 뒤(`/app/#/orders/1`). 서버는 문서 하나만 서빙하면 된다 — 정적 호스팅에서 서버 설정 없이 딥링크가
   *   동작한다. `basepath` 와 라우트 경로는 `#` 뒤에 적용된다. 라우트 안의 조각 식별자(`#section`)는 쓸 수 없다.
   * - `'memory'`: 주소와 기록을 라우터 안에만 둔다 — 페이지의 주소 · 기록 · 뒤로 단추와 무관하다. 화면을 주소로 여는 시험과
   *   다른 페이지 안에 끼운 화면을 위한 것이다. 시작 주소는 `initialPath`, 뒤로 · 앞으로는 `router.back()` · `router.forward()`.
   *   한 페이지에 하나만 둔다 — `destroy()` 하면 페이지의 주소로 돌아간다.
   * @default 'history'
   */
  mode?: 'history' | 'hash' | 'memory';

  /**
   * `mode: 'memory'` 의 시작 주소(경로 + 쿼리 + 해시). 상대 경로는 `basepath` 에 붙는다. 다른 모드에서는 쓰지 않는다.
   * @default basepath 의 루트
   */
  initialPath?: string;

  /**
   * 라우트 설정
   * - 라우트는 URLPattern을 사용하여 경로를 탐색합니다.
   * - 라우트는 렌더링할 엘리먼트 또는 컴포넌트를 지정합니다.
   */
  routes?: RouteConfig[];

  /**
   * 모든 라우트 전환 전에 호출되는 글로벌 enter 함수입니다.
   * - `string` 반환: 해당 경로로 redirect
   * - `false` 반환: 네비게이션 취소
   * - `true` 반환: 통과
   * @example
   * ```typescript
   * enter: async (ctx) => {
   *   if (!isAuthenticated() && ctx.pathname !== '/login') return '/login';
   * }
   * ```
   */
  enter?: (ctx: RouteContext) => Promise<string | boolean> | string | boolean;

  /**
   * 모든 라우트 전환 전에 호출되는 글로벌 leave 함수입니다 — 라우트별 `leave` 뒤에 부릅니다.
   * `false` 면 이동을 취소합니다. 언제 부르는가는 `RouteConfig.leave` 와 같습니다.
   */
  leave?: (ctx: RouteLeaveContext) => Promise<boolean> | boolean;

  /**
   * 라우트 매칭 실패 또는 오류 발생 시 대체 라우트 설정
   * - 지정된 설정이 없을 경우, 기본 오류 페이지가 렌더링됩니다.
   */
  fallback?: FallbackRouteConfig;

  /**
   * `a` 태그 클릭 시 클라이언트 라우팅을 수행할지 여부를 설정합니다.
   * @default true
   */
  useIntercept?: boolean;

  /**
   * 초기 로드 시 현재 URL로 라우팅을 자동으로 수행할지 여부를 설정합니다.
   * @default true
   */
  initialLoad?: boolean;

  /**
   * 기록 항목마다 스크롤 위치를 기억하고 되돌린다.
   * - 뒤로·앞으로 가기와 새로 고침으로 항목에 돌아오면, 화면이 선 뒤 그 항목에서 보던 자리로 — 데이터를 받은 뒤 높이가
   *   생기는 화면은 내용이 그 위치까지 자랄 때까지 잠시 기다린다(사람이 먼저 굴리면 멈춘다).
   * - 새 이동은 맨 위로(주소에 해시가 있으면 그 요소로) · 교체(`replace`)는 그대로.
   * - `container` 는 스크롤하는 상자 — 셸이 문서가 아니라 안쪽 상자를 굴리면 그것을 준다(기본 문서). 켜면
   *   `history.scrollRestoration` 을 `'manual'` 로 둔다(브라우저의 문서 복원과 겹치지 않게).
   * @default false
   * @example
   * ```typescript
   * scrollRestoration: { container: () => document.querySelector('main') }
   * ```
   */
  scrollRestoration?: boolean | { container?: () => Element | null | undefined };
}