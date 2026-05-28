// @MX:NOTE: 한 글자의 Unicode code point → UTF-8 바이트 비트열로 분해.
// 사례 학습용. 실제 인코딩은 TextEncoder가 빠르지만 비트 패턴 시각화를 위해 수동 계산.

/**
 * @param {number} cp Unicode code point (0..0x10FFFF)
 * @returns {Array<{bits: string, lead: boolean}>} 1~4개 바이트
 */
export function utf8Bytes(cp) {
	if (typeof cp !== "number" || cp < 0 || cp > 0x10ffff || !Number.isFinite(cp))
		return [];
	// 1바이트 0xxxxxxx
	if (cp < 0x80) {
		return [{ bits: "0" + pad(cp.toString(2), 7), lead: true }];
	}
	// 2바이트 110xxxxx 10xxxxxx
	if (cp < 0x800) {
		const b1 = 0xc0 | (cp >> 6);
		const b2 = 0x80 | (cp & 0x3f);
		return [
			{ bits: pad(b1.toString(2), 8), lead: true },
			{ bits: pad(b2.toString(2), 8), lead: false },
		];
	}
	// 3바이트 1110xxxx 10xxxxxx 10xxxxxx
	if (cp < 0x10000) {
		const b1 = 0xe0 | (cp >> 12);
		const b2 = 0x80 | ((cp >> 6) & 0x3f);
		const b3 = 0x80 | (cp & 0x3f);
		return [
			{ bits: pad(b1.toString(2), 8), lead: true },
			{ bits: pad(b2.toString(2), 8), lead: false },
			{ bits: pad(b3.toString(2), 8), lead: false },
		];
	}
	// 4바이트 11110xxx 10xxxxxx 10xxxxxx 10xxxxxx
	const b1 = 0xf0 | (cp >> 18);
	const b2 = 0x80 | ((cp >> 12) & 0x3f);
	const b3 = 0x80 | ((cp >> 6) & 0x3f);
	const b4 = 0x80 | (cp & 0x3f);
	return [
		{ bits: pad(b1.toString(2), 8), lead: true },
		{ bits: pad(b2.toString(2), 8), lead: false },
		{ bits: pad(b3.toString(2), 8), lead: false },
		{ bits: pad(b4.toString(2), 8), lead: false },
	];
}

function pad(s, n) {
	return s.length >= n ? s : "0".repeat(n - s.length) + s;
}
