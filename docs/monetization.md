# SampleDeck 광고와 후원 연결

## 현재 상태

기본 배포 폴더는 `dist/`다. 광고 자리와 후원 창만 보인다. Google 광고 스크립트, 결제 위젯, 후원 요청, 서버 비밀 키는 없다. 광고를 쓰더라도 다운로드와 후원은 독립적이다.

## 후원 링크 열기

[dist/support.mjs](../dist/support.mjs)의 `providers` 배열에서 사용할 서비스의 세 번째 값에 공개 후원 페이지의 전체 HTTPS 주소를 넣는다. 빈 문자열은 ‘준비 중’으로 표시된다. 사이트는 등록한 주소의 도메인을 검사하고 새 탭으로 연결한다. 사이트 자체에서 돈이나 결제 정보를 받지 않는다. 토큰, 정산 계좌, 웹훅 주소는 넣지 않는다.

| 서비스 | 준비할 내용 |
|---|---|
| [GitHub Sponsors](https://github.com/open-source/sponsors) | 활성화된 개발자 또는 조직의 `https://github.com/sponsors/계정명`을 넣는다. 저장소에도 버튼을 붙이려면 기본 브랜치의 `.github/FUNDING.yml`에 실제 계정명을 등록한다. [GitHub 설정 안내](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/displaying-a-sponsor-button-in-your-repository) |
| [Buy Me a Coffee](https://help.buymeacoffee.com/en/articles/10182730-what-is-buy-me-a-coffee-and-how-does-it-work) | 개설한 프로필의 `https://buymeacoffee.com/계정명`을 넣는다. 일회성 후원·멤버십 설정은 서비스에서 관리한다. |
| [Fairy](https://fairy.hada.io/) | SampleDeck 프로젝트를 등록하고 발급된 `fairy.hada.io` 공개 후원 주소를 복사한다. 프로젝트 단위 후원을 받는 용도로 적합하다. |

주소를 추가한 후 로그아웃 상태에서도 받는 사람이 맞는지 확인하고, 등록한 링크만 열리는지 확인한다. 광고용 빌드를 별도로 사용한다면 링크를 바꾼 후 다시 생성한다.

## AdSense 준비

[사이트 관리](https://support.google.com/adsense/answer/12131223?hl=ko)에서 실제 운영 도메인을 등록한다. 현재 HTML의 canonical은 기존 호스팅 하위 도메인이다. 운영 도메인이 달라지면 canonical을 바꾼다. 현재 호스팅에서 도메인 소유권 확인, 루트 파일 게시와 외부 스크립트가 가능한지는 실제 계정에서 확인해야 한다. 호스팅 환경에 따라 직접 제어하는 도메인이 필요할 수 있다.

Node.js 22 이상에서 프로젝트 루트의 PowerShell을 사용한다. 각 명령은 `build/`에 새 폴더를 만들며 기존 사이트를 덮어쓰거나 자동 배포하지 않는다. 기본 `.openai/hosting.json`은 계속 `dist/`를 가리킨다.

### 1. 소유권 확인

```powershell
$publisher = Read-Host 'AdSense 게시자 ID (ca-pub-와 숫자 16자리)'
rtk node scripts/adsense.mjs verify $publisher
```

출력된 `build/verify-…/`의 내용을 운영 사이트 루트에 게시하면 소유권 메타 태그와 [ads.txt](https://support.google.com/adsense/answer/12171612?hl=ko)가 제공된다. 확인용 빌드에는 광고 스크립트가 없다. `https://운영도메인/ads.txt`의 게시자 ID를 확인한다. 기존에 다른 판매자 행이 있다면 게시 전에 합친다. AdSense에서 소유권 확인과 검토 요청을 마치고 승인 상태를 확인한다.

### 2. 광고 지면 연결

AdSense에서 반응형 디스플레이 광고 단위를 만들고 발급된 숫자형 `data-ad-slot`을 준비한다. 페이지 하단에만 표시하려면 계정의 자동 광고 설정도 확인한다. 사용자 동의가 필요한 지역의 광고 설정과 개인정보 안내를 먼저 준비한다. [Google의 유럽 지역 동의 관리 요건](https://support.google.com/adsense/answer/13554020?hl=ko)을 확인한다. 이 도구는 동의 수집이나 지역별 차단을 대신하지 않는다.

```powershell
$slot = Read-Host '광고 단위 ID (숫자)'
rtk node scripts/adsense.mjs display $publisher $slot
```

출력된 `build/display-…/`에는 [가로형 반응형 광고](https://support.google.com/adsense/answer/9183460?hl=ko) 1개, 비동기 로더, 로컬 초기화 스크립트와 확인용 메타 태그 및 ads.txt가 들어간다. 표시용 빌드만 CSP에 Google 광고 관련 출처와 광고 스타일을 허용한다. 운영 서버가 별도 CSP 헤더를 설정하는 경우 함께 점검한다. Google의 추가 리소스와 동의 플랫폼에 필요한 출처는 실제 환경에서 확인한다.

광고가 활성화되면 Google의 외부 스크립트가 페이지에서 실행된다. 배포 전 개인정보 안내에 쿠키와 외부 요청을 반영하고, 설정 링크와 파일명에 민감한 정보를 입력하지 않도록 고지한다. 서버의 광고 승인, 광고 채움, 모든 형식의 CSP 호환성은 모의 검사로 검증되지 않는다.

### 3. 운영 전 확인

- [광고 배치 정책](https://support.google.com/adsense/answer/1346295?hl=ko)에 따라 다운로드 버튼, 샘플 목록의 개별 행, 후원 창과 광고를 구분한다. 광고는 도구 바깥 하단에만 배치한다.
- 실제 광고를 직접 클릭하지 않는다. 광고가 차단되거나 응답이 없어도 파일과 ZIP 생성, 문구 복사, 데이터 내보내기가 동작해야 한다.
- 기본 버전으로 복귀하려면 기존 `dist/`를 다시 게시한다. 소유권 정보가 필요하면 `verify` 결과물을 사용한다. 이전 배포의 ads.txt 및 추가 스크립트가 남아 있는지 호스팅 환경에서 확인한다.

