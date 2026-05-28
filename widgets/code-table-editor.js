// @MX:NOTE: 공통 코드 테이블 편집 UI. W1/W2/W3가 공유.
// store["codeTable"]를 양방향 바인딩한다.

import { Widget } from "./base.js";

export class CodeTableEditor extends Widget {
	/** 마지막으로 사용자가 「+ 심볼 추가」로 만든 심볼 (다음 redraw에서 focus 대상) */
	#pendingFocus = null;

	async render() {
		this.clear();
		const wrap = Widget.el("div", {
			class: "code-table",
			role: "group",
			"aria-label": "코드 테이블",
		});
		this.container.appendChild(wrap);
		this.#redraw(wrap);
		this.on(["codeTable"], () => this.#redraw(wrap));
	}

	#redraw(wrap) {
		while (wrap.firstChild) wrap.removeChild(wrap.firstChild);
		const table = this.store.get("codeTable") || {};
		const entries = Object.entries(table);
		for (const [sym, bits] of entries) {
			wrap.appendChild(this.#row(sym, bits));
		}
		// 새로 추가된 행 focus + caret 위치 끝으로
		if (this.#pendingFocus) {
			const target = wrap.querySelector(
				`.code-table__bits-input[aria-label="${this.#pendingFocus}의 코드"]`,
			);
			if (target) {
				queueMicrotask(() => {
					target.focus({ preventScroll: false });
				});
			}
			this.#pendingFocus = null;
		}
		const add = Widget.el(
			"button",
			{
				class: "code-table__add",
				type: "button",
				"aria-label": "심볼 추가",
				on: { click: () => this.#addSymbol() },
			},
			"＋ 심볼 추가",
		);
		wrap.appendChild(add);
	}

	#row(sym, bits) {
		const symInput = Widget.el("input", {
			class: "code-table__sym",
			type: "text",
			value: sym,
			maxlength: 4,
			"aria-label": `심볼 ${sym}`,
			on: {
				change: (e) => this.#renameSymbol(sym, e.target.value),
			},
		});
		const bitsInput = Widget.el("input", {
			class: "code-table__bits-input",
			type: "text",
			inputmode: "numeric",
			pattern: "[01]*",
			value: bits,
			maxlength: 6,
			placeholder: "0과 1로 코드 입력",
			"aria-label": `${sym}의 코드`,
			on: {
				input: (e) => {
					const v = String(e.target.value).replace(/[^01]/g, "").slice(0, 6);
					e.target.value = v;
					this.#updateBits(sym, v);
				},
			},
		});
		const rem = Widget.el(
			"button",
			{
				class: "code-table__remove",
				type: "button",
				"aria-label": `심볼 ${sym} 삭제`,
				on: { click: () => this.#remove(sym) },
			},
			"×",
		);
		return Widget.el(
			"div",
			{ class: "code-table__row" },
			symInput,
			bitsInput,
			rem,
		);
	}

	#updateBits(sym, bits) {
		const t = { ...(this.store.get("codeTable") || {}) };
		t[sym] = bits;
		this.store.update({ codeTable: t });
	}

	#renameSymbol(oldSym, newSym) {
		newSym = String(newSym || "")
			.trim()
			.slice(0, 4);
		if (!newSym || newSym === oldSym) return;
		const t = { ...(this.store.get("codeTable") || {}) };
		if (t[newSym] != null) return; // 이미 존재
		t[newSym] = t[oldSym];
		delete t[oldSym];
		this.store.update({ codeTable: t });
	}

	#remove(sym) {
		const t = { ...(this.store.get("codeTable") || {}) };
		delete t[sym];
		this.store.update({ codeTable: t });
	}

	#addSymbol() {
		const t = { ...(this.store.get("codeTable") || {}) };
		// 사용 가능한 영문자 찾기
		const used = new Set(Object.keys(t));
		let next = "A";
		for (const ch of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
			if (!used.has(ch)) {
				next = ch;
				break;
			}
		}
		t[next] = "";
		this.#pendingFocus = next;
		this.store.update({ codeTable: t });
	}
}
