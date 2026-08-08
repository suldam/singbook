# 🎵 설담의 노래책

버튜버 노래책 사이트. 앨범 표지와 함께 노래를 모아두고, 룰렛으로 랜덤 뽑기를 할 수 있어요.

Next.js (App Router) + TypeScript + Tailwind CSS로 만들어졌고, Vercel에 무료로 배포할 수 있어요.

## ✨ 주요 기능

- **노래책** (`/songs`): 앨범 표지 갤러리 + 장르(카테고리) 필터, 클릭하면 확대
- **랜덤 뽑기** (`/roulette`): 룰렛 애니메이션으로 카테고리별 무작위 추천
- **귀여운 파스텔 디자인**: 따뜻한 배경, 둥근 카드, 부드러운 애니메이션
- **API 키 불필요**: 모든 곡 정보는 미리 JSON에 저장되어 있어, 방문객은 외부 API를 호출하지 않습니다.

## 🚀 로컬에서 실행하기

```bash
# 1. 의존성 설치
npm install

# 2. 개발 서버 실행
npm run dev
# → http://localhost:3000 열기
```

빌드 확인:
```bash
npm run build
npm run start
```

## ➕ 노래 추가하기

두 가지 방법이 있어요.

### 방법 1: iTunes에서 검색해서 추가 (`npm run add-song`)

iTunes에 있는 곡은 검색으로 바로 추가할 수 있어요. 앨범 표지와 메타데이터를 자동으로 가져옵니다.

```bash
# 대화형 (검색어/장르를 직접 입력)
npm run add-song

# 인자로 바로 전달
npm run add-song "봄날"
npm run add-song "봄날 방탄소년단" 발라드
```

실행 흐름:
1. iTunes에서 검색 → 결과 목록 출력
2. 번호로 곡 선택
3. 장르(카테고리) 입력 — 예: 발라드, 댄스, J-POP, 애니, 보카로, R&B, OST
4. **난이도 입력** (1~5 별점, 기본 3)
5. `data/songs.json`에 자동 추가 (커버는 600×600 고해상도로 저장)

### 방법 2: 직접 수동 등록 (`npm run add-manual`)

iTunes에 없는 곡(자작곡, 비공개 커버 등)은 직접 입력으로 등록할 수 있어요.

```bash
npm run add-manual
```

**커버 이미지 준비**: 먼저 이미지 파일을 `public/covers/` 폴더에 넣어주세요.
```
public/covers/my-cover.jpg   ← 이미지 파일을 여기에
```
그 다음 스크립트에서 커버 경로를 `/covers/my-cover.jpg` 처럼 입력하면 됩니다.

실행 흐름:
1. 곡 제목, 아티스트, 장르 입력
2. 난이도 입력 (1~5)
3. 커버 경로 입력 (`/covers/파일명.jpg`)
4. 원곡자(커버곡 경우), 메모 (선택)
5. `data/songs.json`에 추가

> 팁: 장르는 자유 문자열이라 새 카테고리를 그냥 입력해도 됩니다. 사이트 필터는 등록된 장르를 자동으로 보여줘요.

## ⭐ 난이도

각 곡마다 1~5 별점 난이도가 있어요. 노래책 카드와 상세 모달에 표시되고, 사이드바(데스크톱) 또는 상단 칩(모바일)에서 난이도별로 필터링할 수 있어요. 룰렛 뽑기에서도 난이도를 고를 수 있습니다.

## 📦 Vercel에 무료 배포하기

1. GitHub에 이 프로젝트를 push 합니다.
2. [vercel.com](https://vercel.com) 에서 **Add New → Project** → 레포 선택.
3. Framework Preset이 **Next.js**로 자동 인식됩니다. 그대로 **Deploy**.
4. 끝! 환경 변수 설정이나 API 키가 필요 없어요.

이후 노래를 추가할 때마다 `data/songs.json`을 커밋·push 하면 자동으로 다시 배포됩니다.

## 📁 구조

```
app/                # 페이지 (App Router)
  page.tsx          # 홈
  songs/page.tsx    # 노래책
  roulette/page.tsx # 랜덤 뽑기
components/         # 재사용 UI 컴포넌트
lib/                # 데이터 로직, 타입, iTunes 유틸
scripts/add-song.ts # 곡 추가 CLI
data/songs.json     # 노래 데이터 (이 파일만 편집/추가하면 됨)
```

## 🎨 커스터마이즈

- **색 테마**: `tailwind.config.ts`의 `peach/mint/lavender/butter` 팔레트 수정
- **제목/이름**: `app/layout.tsx`의 `metadata`, `app/page.tsx`의 히어로 텍스트
- **데이터 직접 편집**: `data/songs.json`을 텍스트 에디터로 직접 고쳐도 됩니다.

## 📝 라이선스/출처

- 앨범 표지는 [iTunes Search API](https://performance-partners.apple.com/search-api)에서 제공받았습니다. 하단에 출처를 표시하고 있어요.
- 이 프로젝트 코드는 개인 용도로 자유롭게 사용하세요.
