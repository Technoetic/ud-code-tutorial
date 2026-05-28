// @MX:NOTE: 한국어 본문·UI 라벨 사전. 영문 기술 용어는 키 그대로 두고 본문에서 괄호 병기.
// 새 키 추가 시 알파벳 정렬 유지 — 검색·diff 용이.

export const ko = {
	brand: "유일 복호 가능 부호",
	subbrand: "초보자를 위한 인터랙티브 튜토리얼",
	stageLabel: (n, total) => `Stage ${n}/${total}`,
	next: "다음 →",
	prev: "← 이전",
	decode: "디코드",
	encode: "인코드",
	combine: "다음 결합",
	reset: "리셋",
	symbol: "심볼",
	code: "코드",
	freq: "빈도",
	length: "길이",
	message: "메시지",
	result: "결과",
	ambiguous: "모호",
	ok: "문제 없음",
	conflict: "충돌",

	// Stage 1
	stage1Title: "같은 비트, 두 가지 해석?",
	stage1Lead:
		"모스 부호(Morse code)에서 E는 「·」, I는 「··」, S는 「···」 입니다. 공백 없이 「···」 가 도착하면 EEE / EI / IE / S 중 무엇일까요? 코드를 직접 만들어 모호함을 만들어 보세요.",
	stage1Hint:
		"아래 코드 테이블의 코드를 자유롭게 바꾸고 메시지를 입력해 보세요. 디코더가 가능한 모든 해석을 보여 줍니다.",

	// Stage 2
	stage2Title: "아무도 누구의 시작이 아니다",
	stage2Lead:
		"접두 부호(prefix code)는 「어떤 코드도 다른 코드의 접두(prefix)가 아닌 부호」입니다. 이 한 가지 규칙만 지키면 메시지는 즉시 복호됩니다.",
	stage2Hint:
		"코드를 바꿔서 모든 쌍이 ✓가 되도록 만들어 보세요. ✓가 되면 prefix code 인증 배지가 켜집니다.",

	// Stage 3
	stage3Title: "부호 = 트리의 leaf",
	stage3Lead:
		"접두 부호는 이진 트리의 잎(leaf)에 심볼을 배치한 것과 같습니다. 트리에서 왼쪽 가지는 0, 오른쪽 가지는 1.",
	stage3Hint:
		"코드를 바꾸면 트리가 즉시 갱신됩니다. 잎에 심볼이 정확히 매칭되는지 살펴보세요.",

	// Stage 4
	stage4Title: "예산 1을 넘지 마라 — Kraft 부등식",
	stage4Lead:
		"심볼 i의 길이를 ℓᵢ라 하면 Σ 2⁻ℓᵢ ≤ 1 이어야 prefix code가 존재합니다. 막대로 직접 확인해 보세요.",
	stage4Hint:
		"슬라이더로 각 심볼의 코드 길이를 바꿔 보세요. 합이 1을 넘으면 prefix code 자체가 불가능합니다.",

	// Stage 5
	stage5Title: "최적의 prefix code — 허프만",
	stage5Lead:
		"빈도가 높은 심볼에 짧은 코드를 주면 평균 길이가 최소가 됩니다. 가장 작은 두 노드를 직접 결합해 보세요.",
	stage5Hint:
		"「다음 결합」 버튼을 누를 때마다 큐에서 가장 작은 두 노드가 합쳐집니다. 트리가 완성되면 코드 테이블과 압축률이 표시됩니다.",

	// Bonus
	bonusUtf8Title: "UTF-8 — 우리가 매일 쓰는 prefix code",
	bonusUtf8Lead:
		"카카오톡·유튜브·웹의 99%가 UTF-8을 쓰고 있습니다. 한 글자를 입력해 비트가 어떻게 쪼개지는지 보세요.",
	bonusGalleryTitle: "주변의 prefix code 사례",
	bonusGalleryLead:
		"UTF-8 / ZIP·gzip / JPEG / 모스 부호 / UMTS 3G — 다섯 사례가 모두 prefix code 위에 서 있습니다.",
	emptyTable: "코드 테이블이 비어 있습니다.",
	needMoreSymbols: "심볼이 2개 이상 필요합니다.",
	kraftSumLabel: "Kraft 합",
	kraftViolation: "합이 1을 넘었습니다 — prefix code 불가능",
	kraftOk: "이 길이 분포로 prefix code 가능",
	treeTooDeep: "깊이가 너무 큽니다 (최대 6)",
};

export default ko;
