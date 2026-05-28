# 유일 복호 가능 부호 — 인터랙티브 튜토리얼

prefix code · Kraft 부등식 · 허프만 부호를 초보자가 직접 만지며 배우는 단일 HTML 웹 튜토리얼.

🌐 Live: https://Technoetic.github.io/ud-code-tutorial/

## 학습 흐름

| Stage | 주제 | 인터랙션 |
|:---|:---|:---|
| 1 | 같은 비트, 두 가지 해석? | 코드 테이블 편집 → 모호한 복호 후보 |
| 2 | Prefix 규칙 | 쌍별 prefix 충돌 매트릭스 |
| 3 | 부호 = 트리의 leaf | SVG 이진 트리 |
| 4 | Kraft 부등식 | 길이 슬라이더 + 누적 막대 |
| 5 | 허프만 알고리즘 | 점진 결합 + 압축률 |
| 부록 | UTF-8 인코더 | 한 글자 → 4바이트 비트 분해 |
| 부록 | 사례 갤러리 | UTF-8 / ZIP / JPEG / Morse / UMTS |

## 기술 스택

- vanilla JS + SVG, 외부 의존성 0
- 단일 HTML + ESM 모듈 분할
- gzip 20 KB
- WCAG 2 AA (axe-core 위반 0)
- 모바일/태블릿/데스크톱 반응형

## 로컬 실행

```bash
python -m http.server 8000
# http://localhost:8000/
```

## 라이선스

MIT
