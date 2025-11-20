# Web Tetris (6-piece set)

간단한 웹 기반 테트리스입니다. 6종류의 테트로미노(I, J, L, O, S, T)만 사용하며, 브라우저에서 바로 플레이할 수 있습니다.

## 실행 방법
1. 저장소를 클론한 뒤 루트 디렉터리에서 `index.html`을 브라우저로 엽니다.
2. 또는 간단한 정적 서버를 사용합니다:
   ```sh
   python -m http.server 8000
   ```
   그런 다음 `http://localhost:8000`으로 접속하세요.

## 조작법
- ⬅️ ➡️: 좌우 이동
- ⬇️: 소프트 드롭
- ⬆️: 회전
- Space: 하드 드롭
- Start: 새 게임 시작
- Reset: 보드 초기화

## 특징
- 다음 블록 미리보기 제공
- 점수/라인 집계
- 게임 오버 상태 표시
- 다크 테마 UI와 깔끔한 캔버스 렌더링

## GitHub 연동 및 배포
1. 새 GitHub 저장소를 만든 뒤 이 디렉터리에서 원격을 추가하고 푸시합니다.
   ```sh
   git init
   git remote add origin https://github.com/<your-name>/<repo>.git
   git add .
   git commit -m "Add web Tetris"
   git push -u origin main
   ```
2. GitHub Pages로 배포하려면 저장소 **Settings → Pages**에서 **Source**를 `Deploy from a branch`, **Branch**를 `main /root`(또는 사용 중인 기본 브랜치)로 설정합니다.
3. 저장 후 안내되는 Pages URL(`https://<your-name>.github.io/<repo>/`)로 접속하면 브라우저에서 바로 플레이할 수 있습니다.
