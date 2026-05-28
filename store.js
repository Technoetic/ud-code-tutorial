// @MX:NOTE: 단일 글로벌 store. EventTarget 기반 pub/sub. 위젯은 키 구독.
// @MX:ANCHOR: 모든 위젯이 본 store에 의존 (fan_in ≥ 7)
// @MX:REASON: 단방향 데이터 흐름 + 위젯 간 격리. 직접 위젯 ↔ 위젯 통신 금지.

export class Store extends EventTarget {
	/** @type {Record<string, any>} */
	#state;
	/** @type {Map<string, Set<Function>>} 키 → subscriber 함수 집합 */
	#subs = new Map();

	constructor(initial = {}) {
		super();
		this.#state = { ...initial };
	}

	/** 동기 읽기. 깊은 복사 없음 — 호출자는 변경 금지. */
	get(key) {
		return this.#state[key];
	}

	/** 부분 갱신. 변경된 키 구독자만 호출. */
	update(patch) {
		const changed = [];
		for (const k of Object.keys(patch)) {
			if (this.#state[k] !== patch[k]) {
				this.#state[k] = patch[k];
				changed.push(k);
			}
		}
		for (const k of changed) {
			const set = this.#subs.get(k);
			if (set)
				for (const fn of set) {
					try {
						fn(this.#state[k], k);
					} catch (e) {
						console.error("store sub error", k, e);
					}
				}
			this.dispatchEvent(
				new CustomEvent(`change:${k}`, { detail: this.#state[k] }),
			);
		}
	}

	/**
	 * @param {string[]} keys
	 * @param {(value:any, key:string) => void} fn
	 * @returns {() => void} unsubscribe
	 */
	subscribe(keys, fn) {
		for (const k of keys) {
			if (!this.#subs.has(k)) this.#subs.set(k, new Set());
			this.#subs.get(k).add(fn);
		}
		return () => {
			for (const k of keys) {
				const set = this.#subs.get(k);
				if (set) set.delete(fn);
			}
		};
	}

	/** localStorage 직렬화 (안전 키만). */
	serialize() {
		const { codeTable, message, stage, kraftLengths, huffmanFreqs } =
			this.#state;
		return JSON.stringify({
			codeTable,
			message,
			stage,
			kraftLengths,
			huffmanFreqs,
		});
	}

	/** localStorage 복원. 잘못된 JSON은 무시. */
	hydrate(json) {
		try {
			const obj = JSON.parse(json);
			this.update(obj);
		} catch {
			/* 무시 */
		}
	}
}
