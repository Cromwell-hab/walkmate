# WalkMate

좋아하는 캐릭터와 함께 걷는 캐릭터 기반 만보기 MVP입니다.

## 주요 기능

- `DeviceMotionEvent` 기반 걸음 감지와 데스크톱 테스트용 수동 걸음 추가
- 걸음 수, 거리, 속도, 평균 속도, 칼로리, 활동 시간 계산
- 보폭과 목표 걸음 설정
- 걸음 수와 미활동 시간에 따른 캐릭터 상태 및 대사 변경
- 상태별 이미지와 대사를 포함한 캐릭터 추가, 수정, 선택, 삭제
- 오늘 기록, 누적 걸음, 최근 7일 차트 및 캐릭터 정보 LocalStorage 저장
- 모바일 반응형 UI와 GitHub Pages 자동 배포 설정

## 실행

```bash
npm install
npm run dev
```

프로덕션 빌드:

```bash
npm run build
```

## 걸음 센서 참고

모바일 브라우저의 센서 정책에 따라 HTTPS 환경과 사용자 권한이 필요할 수 있습니다. GitHub Pages는 HTTPS를 제공하며, 센서를 사용할 수 없는 환경에서는 `테스트 +100` 버튼으로 전체 상태 흐름을 확인할 수 있습니다.

## GitHub Pages

저장소의 Pages 설정에서 소스를 **GitHub Actions**로 선택한 뒤 `main` 브랜치에 푸시하면 `.github/workflows/deploy.yml`이 빌드와 배포를 진행합니다.
