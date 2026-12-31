# 찬양조정기

찬양 연습을 위해 음원의 **키(음정)** 와 **속도**를 조절하고, 변경본을 파일로 저장하는 웹 앱입니다.

- 배포 주소: https://jooyoungkwang.github.io/praise-shifter/
- 임베드 모드: https://jooyoungkwang.github.io/praise-shifter/?embed=1 (`사역창고` 등 iframe 삽입용, 상단에 "새 창에서 열기" 링크 표시)

## 기능

- **음원 불러오기**: MP3 · WAV · M4A (드래그 앤 드롭 또는 파일 선택)
- **KEY · 음정**: -6 ~ +6 반음
- **TEMPO · 속도**: 원본 대비 70% ~ 130%
- **미리 듣기**: 원본 / 변경본(A-B) 즉시 전환, 파형 표시, A-B 구간 반복
- **변경본 저장**: WAV 또는 MP3로 내보내기 (`원본이름_key+2_95pct.wav` 형식)
- **모바일 대응**: 인앱 브라우저(카카오톡 등)에서 저장이 막히면 "다른 브라우저로 열기" 안내 표시

## 처리 방식 (클라이언트 전용)

- 모든 음원 처리는 **브라우저 안에서만** 이루어집니다. 파일은 서버로 전송되지 않으며, 로그인도 필요 없습니다.
- 음정·속도 처리: [Rubber Band WASM](https://www.npmjs.com/package/rubberband-wasm) (고품질) / [SoundTouchJS](https://www.npmjs.com/package/soundtouchjs) (폴백)
- MP3 인코딩: [@breezystack/lamejs](https://www.npmjs.com/package/@breezystack/lamejs)
- 빌드 결과물은 정적 파일뿐이며 GitHub Pages에서 제공됩니다.

## 개발

```bash
npm install
npm run dev      # 로컬 개발 서버
npm test         # Vitest 단위 테스트
npm run build    # tsc + vite build → dist/
```

- Vite `base: './'` 설정으로 어떤 하위 경로(`/<repo>/`)에서도 JS/CSS/WASM 자산이 상대 경로로 로드됩니다.
- `src/config/copy.ts`에서 앱 이름과 안내 문구를 한곳에서 관리합니다.

## 배포

- 현재 배포: GitHub Pages **`main` 브랜치 `/docs` 폴더** (Settings → Pages → Deploy from a branch). `docs/`에 빌드 산출물이 들어 있습니다.
- 소스를 고친 뒤: `npm test && npm run build` → `dist/`를 `docs/`에 복사 → 커밋·푸시 → 1~2분 뒤 반영.
- `.github/workflows/deploy.yml`(Actions 테스트·빌드·배포)도 준비돼 있습니다. `workflows` 쓰기 권한이 열리면 이 워크플로로 옮길 수 있으며, 그때는 Settings → Pages → Source를 **GitHub Actions**로 바꿉니다.

## 저작권 안내

본인 파일로 연습하고, 권리가 있는 파일만 공유하세요.
