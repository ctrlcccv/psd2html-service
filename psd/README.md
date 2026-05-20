# PSD Layout JSON Extractor

PSD/PSB 파일의 문서 크기, 레이어 트리, 텍스트, 좌표, 스타일 힌트를 추출해서 AI 퍼블리싱 작업에 첨부하기 좋은 `layout.json`을 만드는 로컬 UI 앱입니다.

이 앱은 PSD를 HTML/CSS로 직접 변환하지 않습니다. 생성된 JSON을 ChatGPT, Codex, Cursor 같은 AI에게 첨부해서 일반 HTML/CSS/JavaScript/jQuery 퍼블리싱 작업의 입력 자료로 쓰는 것을 목표로 합니다.

## 주요 기능

- PSD/PSB 파일 업로드
- 드래그앤드롭 업로드
- 분석 버튼으로 PSD 파싱
- 문서 width/height 및 레이어 통계 표시
- 레이어 트리 미리보기
- 텍스트 레이어 목록 표시
- 선택 레이어 상세 정보 표시
- `layout.json` 미리보기
- 전체 또는 선택 레이어 범위의 `layout.json` 미리보기
- 전체 또는 선택 레이어 범위의 `layout.json` 다운로드
- 실제 PSD 없이 UI를 확인할 수 있는 샘플 데이터

## 설치

```bash
npm install
```

## 실행

```bash
npm run dev
```

브라우저에서 터미널에 표시되는 로컬 주소를 엽니다. 보통 `http://localhost:5173/` 입니다.

## 웹 배포

이 앱은 서버 없이 브라우저에서 PSD를 파싱하는 정적 웹 앱입니다. GitHub Pages, Netlify, Vercel 같은 정적 호스팅에 올릴 수 있습니다.

GitHub Pages 배포용 빌드는 저장소 이름이 URL 경로에 붙는 상황을 고려해 아래처럼 실행합니다.

```bash
VITE_BASE_PATH=/psd2html-service/ npm run build
```

GitHub Actions 배포가 설정되어 있으면 `main` 브랜치에 push할 때 `psd/dist`가 Pages에 배포됩니다.

배포 후 접속 주소는 보통 아래 형태입니다.

```text
https://ctrlcccv.github.io/psd2html-service/
```

## 빌드 확인

```bash
npm run build
```

## 테스트

샘플 PSD를 코드로 생성하고 파싱 결과를 확인합니다.

```bash
npm run create-sample
npm run test:parse
```

브라우저에서 실제 업로드, 파싱, 레이어 트리, 텍스트 목록, JSON 미리보기, 선택 범위 다운로드를 검증합니다.

```bash
npm run test:e2e
```

Playwright 브라우저가 없는 환경에서는 최초 1회 아래 명령이 필요할 수 있습니다.

```bash
npx playwright install chromium
```

## 사용법

1. PSD 또는 PSB 파일을 업로드 영역에 드래그하거나 `파일 선택` 버튼으로 선택합니다.
2. `분석하기` 버튼을 누릅니다.
3. 문서 정보, 레이어 트리, 텍스트 레이어 목록, 선택 레이어 상세 정보를 확인합니다.
4. `layout.json 미리보기`에서 `전체` 또는 `선택 부분` 범위를 고릅니다.
5. `다운로드` 버튼으로 현재 선택된 범위의 JSON 파일을 저장합니다.

실제 파일이 없어도 `샘플 데이터` 버튼으로 UI와 JSON 구조를 확인할 수 있습니다.

## JSON 구조

생성되는 JSON은 대략 아래 구조를 가집니다.

```json
{
  "version": "1.0.0",
  "source": {
    "fileName": "design.psd",
    "fileSize": 123456,
    "parsedAt": "2026-05-20T05:00:00.000Z",
    "parser": "ag-psd"
  },
  "document": {
    "width": 1440,
    "height": 2400,
    "colorMode": "RGB",
    "bitsPerChannel": 8
  },
  "layers": [],
  "textLayers": [],
  "stats": {},
  "todos": []
}
```

각 레이어에는 다음 정보가 포함됩니다.

- `path`, `pathSegments`, `name`
- `type`: `group`, `text`, `image`, `shape`, `unknown`
- `visible`, `opacity`
- `x`, `y`, `width`, `height`, `bounds`
- `textContent`
- `fontSize`, `fontFamily`, `color`
- `children`
- `semanticRole`: `header`, `hero`, `title`, `subtitle`, `button`, `icon`, `card`, `image`, `background` 등
- `notes`: 마스크, 블렌딩, 효과처럼 수동 확인이 필요한 항목

## 기술 스택

- Vite
- React
- TypeScript
- ag-psd
- lucide-react

## 현재 한계

- HTML/CSS 자동 생성은 의도적으로 포함하지 않았습니다.
- Photoshop 제어 또는 MCP 연동은 포함하지 않았습니다.
- 복잡한 마스크, 블렌딩, 레이어 효과, 클리핑 그룹, 고급 타이포그래피는 JSON의 `todos`와 `notes`에 수동 확인 항목으로 남깁니다.
- PSB 대용량 문서는 브라우저 메모리와 PSD 파서 지원 범위에 따라 실패할 수 있습니다.
- 폰트명, 폰트 크기, 색상은 PSD 내부 데이터가 제공되는 경우에만 채워집니다.
