# 🎤 설담 (Suldam) 노래책 — 담이와 포롱이의 노래책

서버 비용 **월 0원**으로 운영하는 개인 버튜버 웹 노래책입니다.  
시청자에게는 스포티파이 스타일의 깔끔한 노래책 화면을 제공하고, 관리 페이지(`/#/admin`)에서 JSON을 직접 건드리지 않고도 곡을 빠르게 검색·추가·배포할 수 있습니다.

---

## ✨ 주요 기능

### 시청자 화면 (`/#/`)
- **깔끔한 스포티파이 스타일 UI**: 다크/라이트 모드 전환, `profile.json` 퍼스널 컬러 연동
- **초고속 통합 검색**: 한글 **초성검색**(`ㅂㅍㅈ` → `밤편지`, `ㅅㄱㅇㅈㅍㅅ` → `사건의 지평선`) + 일본어 원제/영문명/별칭 동시 검색
- **장르별 탐색 & 필터**: 장르 아이콘 목록, 언어별·가창 상태(`완곡` / `1절` / `연습중` / `스페셜`) 필터 및 정렬
- **숙제곡 신청하기 안내 모달**: 치즈 금액표(한국곡 3만 / 외국곡·초고음곡·4분 이상곡 각 +1만)와 3단계 신청 방법 한눈에 보기
- **원클릭 신청 문구 복사**: 채팅 신청 / 치즈 후원 / 곡명만 포맷 전환 + 포롱이 토스트 알림
- **랜덤 뽑기 (셔플 룰렛)** & **내 찜 목록** & **유튜브 MR/미리듣기**

### 개인 노래 관리 스튜디오 (`/#/admin`)
- **3초 자동완성 추가**: iTunes 공식 카탈로그 검색으로 600×600 앨범 커버·제목·가수·장르 자동 입력 + 유튜브 MR URL 모달
- **엑셀 · CSV 복붙 대량 이관 & 백업**
- **프로필 · 퍼스널 컬러 · 신청 포맷 · 안내문 실시간 편집**
- **Cloudflare Pages 서버 `.env` 보안 인증**:
  - `functions/api/auth.ts` + `functions/api/publish.ts`가 Cloudflare 서버에서 `ADMIN_PASSWORD`와 `GITHUB_TOKEN` 시크릿을 안전하게 처리합니다.
  - 비밀번호나 토큰이 공개 `profile.json`이나 브라우저 JS 번들에 전혀 노출되지 않습니다.

---

## 🚀 로컬에서 실행하기

```bash
npm install
npm run dev
```

- 시청자 노래책: `http://localhost:5173/`
- 노래 관리 스튜디오: `http://localhost:5173/#/admin` (로컬 개발 시 바로 입장)
- 데이터 유효성/중복 검사: `npm run validate`
- 프로덕션 빌드: `npm run build`

---

## ☁️ Cloudflare Pages 무료 배포 + 서버 `.env` 잠금 설정 (추천 ⭐)

> **무료 대역폭 무제한**, **수익 방송(치즈·슈퍼챗) 상업 이용 허용**, **서버 환경변수(Secret) 기반 관리자 로그인 & 1클릭 저장** 지원

1. [Cloudflare Dashboard](https://dash.cloudflare.com/) 로그인 → **Workers & Pages → Create → Pages → Connect to Git**
2. GitHub 저장소 `suldam/singbook` 선택 후 아래처럼 입력:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
3. 배포 후 **Settings → Variables and Secrets**에서 아래 환경변수를 **Secret (암호화)** 타입으로 등록:
   - `ADMIN_PASSWORD` *(필수)*: `/#/admin` 로그인에 사용할 관리자 비밀번호
   - `GITHUB_TOKEN` *(추천 — 1클릭 배포용)*: `singbook` 저장소 전용 Fine-grained PAT (`Contents: Read and write` 권한)
   - `GITHUB_REPO` *(선택, 기본값 `suldam/singbook`)*: 대상 저장소
   - `GITHUB_BRANCH` *(선택, 기본값 `main`)*: 대상 브랜치
4. **Deployments → Retry deployment** 한 번 눌러주면 완료!
   - 이제 `https://내주소.pages.dev/#/admin`에서 설정한 비밀번호로 로그인하고, 브라우저에 토큰 입력 없이 1클릭으로 노래책을 업데이트할 수 있어요.

---

## 📄 GitHub Pages 대안

`vite.config.ts`에 `base: './'` 및 Hash 라우팅이 적용되어 있어 GitHub Pages에서도 그대로 동작합니다.  
GitHub Pages 같은 순수 정적 호스팅에서는 공개 해시를 쓰지 않고, 저장소 쓰기 권한이 있는 GitHub Fine-grained PAT를 통해 `/#/admin` 본인 인증을 수행합니다.
