/**
 * go() 메서드에 전달할 네비게이션 옵션
 */
export interface NavigateOptions {
  /**
   * 리다이렉트로 인한 네비게이션 여부.
   * - `true`이면 히스토리에 새 항목을 추가하지 않고 현재 항목을 교체합니다(replaceState).
   * - 뒤로가기 버튼이 리다이렉트 경유지를 건너뛰게 됩니다.
   * - 리다이렉트 사이클 감지에 사용됩니다.
   * @default false
   */
  isRedirect?: boolean;

  /**
   * 히스토리에 새 항목을 추가하지 않고 현재 항목을 교체합니다(replaceState).
   * - `isRedirect`와 달리 리다이렉트 체인 추적에는 영향을 주지 않습니다.
   * @default false
   */
  replace?: boolean;

  /**
   * 새 항목을 쌓되 보던 자리를 그대로 둡니다 — 같은 화면의 거름 · 정렬 · 탭을 주소에 적는 이동에 씁니다(화면이 바뀌는 것이 아니다).
   * - `scrollRestoration` 을 켰을 때만 뜻이 있습니다(끄면 라우터가 스크롤을 건드리지 않는다). 주소의 해시보다 앞섭니다.
   * - 뒤로 가면 앞 항목에서 보던 자리로 돌아가는 것은 같습니다.
   * @default false
   * @example router.go('?partner=acme', { keepScroll: true })
   */
  keepScroll?: boolean;

  /**
   * 페이지 쿼리에서 바꿀 키 — `mode: 'hash'` 에서 `#` «앞» 의 쿼리(`/app/?drawing=A#/`)입니다. 값은 그 키에 쓰고 `null` 은 지우며,
   * 적지 않은 키는 그대로 둡니다. 경로와 함께 한 번의 이동(기록 항목 하나)으로 바뀝니다.
   * - 서버를 거치는 주소(로그인에서 돌아올 주소)에는 `#` 뒤가 실리지 않으므로, 그런 상태는 여기에 둡니다.
   * - 다른 모드에서는 페이지 쿼리가 곧 라우트 쿼리라 `href` 의 쿼리에 얹힙니다 — 같은 코드가 어느 모드에서나 통합니다.
   * - 지금 값은 `RouteContext.pageQuery` 로 읽습니다.
   * @example navigate('/', { pageQuery: { drawing: 'A-101' } })
   */
  pageQuery?: Record<string, string | null>;

  /**
   * pushState / replaceState 호출 시 함께 저장할 커스텀 상태 객체.
   * - `history.state`로 다시 읽을 수 있습니다 — 뒤로·앞으로 가기나 새로 고침으로 그 기록 항목에 돌아와도 남습니다.
   * - 같은 주소로 다시 이동하면 기존 상태 위에 얹힙니다. 다른 주소로의 교체(`replace` · 리다이렉트)는 잇지 않습니다.
   * @example { from: '/login', referrer: 'email-link' }
   */
  state?: Record<string, unknown>;
}
