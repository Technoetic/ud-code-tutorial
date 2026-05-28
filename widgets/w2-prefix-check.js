// @MX:NOTE: Stage 2 — prefix 충돌 매트릭스 + 인증 배지.

import { validate } from "../codec/table.js";
import { Widget } from "./base.js";
import { CodeTableEditor } from "./code-table-editor.js";

export class W2PrefixCheck extends Widget {
	async render() {
		this.clear();
		const tableHost = Widget.el("div");
		const editor = new CodeTableEditor(this.store, tableHost);
		await editor.render();

		const banner = Widget.el("div", { id: "w2-banner" });
		const matrix = Widget.el("div", {
			class: "mono",
			style: { fontSize: "13px" },
		});

		this.container.appendChild(
			Widget.el(
				"div",
				{ class: "stack" },
				Widget.el("div", { class: "label" }, "코드 테이블"),
				tableHost,
				Widget.el("div", { class: "label" }, "판정"),
				banner,
				Widget.el("div", { class: "label" }, "쌍별 prefix 검사"),
				matrix,
			),
		);

		const update = () => this.#draw(banner, matrix);
		update();
		this.on(["codeTable"], update);
	}

	#draw(banner, matrix) {
		while (banner.firstChild) banner.removeChild(banner.firstChild);
		while (matrix.firstChild) matrix.removeChild(matrix.firstChild);
		const table = this.store.get("codeTable") || {};
		const entries = Object.entries(table).filter(([, b]) => b);
		const v = validate(table);

		if (v.isPrefixCode && entries.length >= 2) {
			banner.appendChild(
				Widget.el(
					"div",
					{ class: "banner banner--ok" },
					"✓ 이 부호는 prefix code — 즉시 복호 가능",
				),
			);
		} else if (entries.length < 2) {
			banner.appendChild(
				Widget.el(
					"div",
					{ class: "banner banner--info" },
					"심볼이 2개 이상이어야 검사 가능합니다.",
				),
			);
		} else if (v.hasDuplicateCodes) {
			banner.appendChild(
				Widget.el(
					"div",
					{ class: "banner banner--warn shake" },
					"× 같은 코드가 둘 이상 — 부호 자체가 single-valued가 아님",
				),
			);
		} else {
			banner.appendChild(
				Widget.el(
					"div",
					{ class: "banner banner--warn shake" },
					`× 충돌 ${v.conflicts.length}쌍 — prefix 규칙 위반`,
				),
			);
		}

		// 매트릭스
		const grid = Widget.el("div", {
			style: {
				display: "grid",
				gridTemplateColumns: `60px repeat(${entries.length}, minmax(60px, 1fr))`,
				gap: "4px",
			},
		});
		grid.appendChild(Widget.el("div")); // top-left empty
		for (const [s] of entries)
			grid.appendChild(Widget.el("div", { class: "mono accent" }, s));
		for (const [aSym, aBits] of entries) {
			grid.appendChild(Widget.el("div", { class: "mono accent" }, aSym));
			for (const [bSym, bBits] of entries) {
				if (aSym === bSym) {
					grid.appendChild(
						Widget.el(
							"div",
							{
								class: "muted",
								style: { padding: "4px", textAlign: "center" },
							},
							"—",
						),
					);
				} else {
					const isPrefix =
						aBits.length < bBits.length && bBits.startsWith(aBits);
					grid.appendChild(
						Widget.el(
							"div",
							{
								class: isPrefix ? "warn" : "ok",
								style: {
									padding: "4px",
									textAlign: "center",
									background: isPrefix ? "var(--warn-soft)" : "#ecfdf5",
									borderRadius: "var(--r-1)",
								},
							},
							isPrefix ? "×" : "✓",
						),
					);
				}
			}
		}
		matrix.appendChild(grid);
	}
}
