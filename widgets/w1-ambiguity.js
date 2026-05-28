// @MX:NOTE: Stage 1 — 사용자가 만든 코드의 모호성 체험. decode 후보 N개 표시.

import { decode, encode, validate } from "../codec/table.js";
import { Widget } from "./base.js";
import { CodeTableEditor } from "./code-table-editor.js";

export class W1Ambiguity extends Widget {
	async render() {
		this.clear();
		const tableHost = Widget.el("div");
		const editor = new CodeTableEditor(this.store, tableHost);
		await editor.render();

		const msgInput = Widget.el("input", {
			class: "input-text",
			type: "text",
			value: this.store.get("message") || "",
			placeholder: "예: ABCAB",
			maxlength: 30,
			"aria-label": "인코딩할 메시지",
			on: { input: (e) => this.store.update({ message: e.target.value }) },
		});

		const result = Widget.el("div", { class: "stack" });

		this.container.appendChild(
			Widget.el(
				"div",
				{ class: "stack" },
				Widget.el("div", { class: "label" }, "코드 테이블"),
				tableHost,
				Widget.el("div", { class: "label" }, "메시지 (심볼 시퀀스)"),
				msgInput,
				Widget.el("div", { class: "label" }, "인코딩 → 디코딩 결과"),
				result,
			),
		);

		const update = () => this.#updateResult(result);
		update();
		this.on(["codeTable", "message"], update);
	}

	#updateResult(host) {
		while (host.firstChild) host.removeChild(host.firstChild);
		const table = this.store.get("codeTable") || {};
		const msg = String(this.store.get("message") || "");
		const v = validate(table);

		// 빈 입력 가드
		if (msg.length === 0) {
			host.appendChild(
				Widget.el(
					"div",
					{ class: "banner banner--info" },
					"메시지를 입력해 보세요.",
				),
			);
			return;
		}
		// 미정의 심볼
		const unknown = Array.from(msg).filter((s) => table[s] == null);
		if (unknown.length > 0) {
			host.appendChild(
				Widget.el(
					"div",
					{ class: "banner banner--warn" },
					`정의되지 않은 심볼: ${unknown.join(", ")}`,
				),
			);
			return;
		}

		let bits;
		try {
			bits = encode(msg, table);
		} catch (e) {
			host.appendChild(
				Widget.el(
					"div",
					{ class: "banner banner--warn" },
					`오류: ${e.message}`,
				),
			);
			return;
		}

		host.appendChild(Widget.el("div", { class: "bitstream" }, bits || "∅"));

		const candidates = decode(bits, table);
		const list = Widget.el("div", { class: "candidates" });
		if (candidates.length === 0) {
			list.appendChild(
				Widget.el(
					"div",
					{ class: "banner banner--warn" },
					"복호 불가 (코드 테이블이 비어 있음)",
				),
			);
		} else {
			candidates.slice(0, 8).forEach((c) => {
				list.appendChild(
					Widget.el(
						"div",
						{
							class:
								candidates.length > 1
									? "candidate candidate--multi"
									: "candidate",
						},
						c,
					),
				);
			});
			if (candidates.length > 8) {
				list.appendChild(
					Widget.el(
						"div",
						{ class: "muted" },
						`... 외 ${candidates.length - 8}개 더`,
					),
				);
			}
		}
		host.appendChild(list);

		const banner =
			candidates.length > 1
				? Widget.el(
						"div",
						{ class: "banner banner--warn" },
						`⚠ 모호: 가능한 복호 ${candidates.length}가지`,
					)
				: v.isPrefixCode
					? Widget.el(
							"div",
							{ class: "banner banner--ok" },
							"✓ 이 코드는 prefix code — 즉시 복호 가능",
						)
					: Widget.el(
							"div",
							{ class: "banner banner--info" },
							"단 1가지로 복호됨 (그러나 prefix code는 아님 — 즉시 복호 불가)",
						);
		host.appendChild(banner);
	}
}
