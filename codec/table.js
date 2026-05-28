// @MX:NOTE: 코드 테이블 = { 심볼 → 0/1 비트 문자열 } 검증/인코딩/디코딩
// @MX:ANCHOR: 본 모듈은 5개 위젯의 핵심 (fan_in ≥ 5)
// @MX:REASON: prefix code 정의가 단일 책임으로 묶여 있어야 일관성·테스트 가능성 보장.

/**
 * @typedef {Object} ValidationResult
 * @property {boolean} isPrefixCode
 * @property {Array<{shorter:string, longer:string}>} conflicts
 * @property {boolean} isUniquelyDecodable  // prefix code이면 true (보수적 판정)
 * @property {number} kraftSum
 * @property {boolean} kraftViolation
 * @property {boolean} hasDuplicateCodes
 */

/**
 * 코드 테이블 검증.
 * @param {Record<string, string>} table
 * @returns {ValidationResult}
 */
export function validate(table) {
	const entries = Object.entries(table).filter(
		([, b]) => b !== "" && b != null,
	);
	const conflicts = [];
	// duplicate codes
	const seen = new Map();
	let hasDuplicateCodes = false;
	for (const [sym, bits] of entries) {
		if (seen.has(bits)) hasDuplicateCodes = true;
		else seen.set(bits, sym);
	}
	// prefix check (모든 페어)
	for (let i = 0; i < entries.length; i++) {
		for (let j = 0; j < entries.length; j++) {
			if (i === j) continue;
			const [aSym, aBits] = entries[i];
			const [bSym, bBits] = entries[j];
			if (aBits.length < bBits.length && bBits.startsWith(aBits)) {
				conflicts.push({ shorter: aSym, longer: bSym });
			}
		}
	}
	const kraftSum = entries.reduce((s, [, b]) => s + 2 ** -b.length, 0);
	const kraftViolation = kraftSum > 1 + 1e-9;
	const isPrefixCode = conflicts.length === 0 && !hasDuplicateCodes;
	return {
		isPrefixCode,
		conflicts,
		isUniquelyDecodable: isPrefixCode, // 보수적
		kraftSum,
		kraftViolation,
		hasDuplicateCodes,
	};
}

/**
 * 인코드: 심볼 시퀀스 → 비트 문자열.
 * @param {string[]|string} msg 심볼 배열 (또는 단일 글자 문자열)
 * @param {Record<string,string>} table
 * @returns {string}
 */
export function encode(msg, table) {
	const syms = Array.isArray(msg) ? msg : Array.from(msg);
	let out = "";
	for (const s of syms) {
		if (table[s] == null) throw new Error(`unknown symbol: ${s}`);
		out += table[s];
	}
	return out;
}

/**
 * 디코드. 모호하면 여러 후보 반환.
 * 상한: 후보 50개, 깊이 200.
 * @param {string} bits
 * @param {Record<string,string>} table
 * @returns {string[]} 가능한 복호 결과 배열 (빈 배열 = 복호 불가)
 */
export function decode(bits, table) {
	if (!/^[01]*$/.test(bits)) return [];
	const entries = Object.entries(table).filter(
		([, b]) => b !== "" && b != null,
	);
	if (entries.length === 0) return [];
	const results = new Set();
	const MAX = 50;
	function go(pos, acc) {
		if (results.size >= MAX) return;
		if (pos === bits.length) {
			results.add(acc);
			return;
		}
		for (const [sym, bs] of entries) {
			if (
				pos + bs.length <= bits.length &&
				bits.substring(pos, pos + bs.length) === bs
			) {
				go(pos + bs.length, acc + sym);
			}
		}
	}
	go(0, "");
	return Array.from(results);
}
