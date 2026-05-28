// @MX:NOTE: 부록 W6 — 한 글자 UTF-8 분해. 시작 바이트·연속 바이트 비트 색칠.

import { utf8Bytes } from "../codec/utf8.js";
import { Widget } from "./base.js";

const SAMPLES = ["A", "€", "한", "😀"];

export class W6Utf8Encoder extends Widget {
	async render() {
		this.clear();
		const input = Widget.el("input", {
			class: "input-text",
			type: "text",
			value: "한",
			maxlength: 2,
			"aria-label": "한 글자 입력",
			on: { input: (e) => this.#draw(out, e.target.value) },
		});
		const samples = Widget.el("div", { class: "row" });
		for (const s of SAMPLES) {
			samples.appendChild(
				Widget.el(
					"button",
					{
						class: "btn",
						type: "button",
						on: {
							click: () => {
								input.value = s;
								this.#draw(out, s);
							},
						},
					},
					s,
				),
			);
		}
		const out = Widget.el("div", { class: "stack" });

		this.container.appendChild(
			Widget.el(
				"div",
				{ class: "stack" },
				Widget.el("div", { class: "label" }, "한 글자 입력"),
				input,
				Widget.el("div", { class: "label" }, "예제 글자"),
				samples,
				Widget.el("div", { class: "label" }, "UTF-8 바이트"),
				out,
			),
		);

		this.#draw(out, input.value);
	}

	#draw(host, str) {
		while (host.firstChild) host.removeChild(host.firstChild);
		if (!str) {
			host.appendChild(Widget.el("div", { class: "muted" }, "입력 없음"));
			return;
		}
		const cp = str.codePointAt(0);
		const bytes = utf8Bytes(cp);
		if (bytes.length === 0) {
			host.appendChild(
				Widget.el(
					"div",
					{ class: "banner banner--warn" },
					"유효한 code point 아님",
				),
			);
			return;
		}
		host.appendChild(
			Widget.el(
				"div",
				{ class: "muted", style: { fontSize: "13px" } },
				`U+${cp.toString(16).toUpperCase().padStart(4, "0")} (${bytes.length} 바이트)`,
			),
		);
		// 패턴 마스크 (lead / cont 자릿수)
		const masks = leadMaskFor(bytes.length);
		bytes.forEach((b, i) => {
			const row = Widget.el("div", { class: "row" });
			row.appendChild(
				Widget.el(
					"span",
					{ class: "muted mono", style: { minWidth: "60px" } },
					i === 0 ? "lead" : "cont " + i,
				),
			);
			const bitsHost = Widget.el("span", { class: "mono" });
			const headLen = i === 0 ? masks[0] : 2;
			const headStr = b.bits.slice(0, headLen);
			const dataStr = b.bits.slice(headLen);
			bitsHost.appendChild(
				Widget.el(
					"span",
					{
						style: {
							background: "var(--accent-soft)",
							color: "var(--accent)",
							padding: "2px 4px",
							borderRadius: "var(--r-1)",
							marginRight: "4px",
						},
					},
					headStr,
				),
			);
			bitsHost.appendChild(
				Widget.el(
					"span",
					{
						style: {
							background: "var(--code-bg)",
							padding: "2px 4px",
							borderRadius: "var(--r-1)",
						},
					},
					dataStr,
				),
			);
			row.appendChild(bitsHost);
			host.appendChild(row);
		});
		host.appendChild(
			Widget.el(
				"div",
				{ class: "banner banner--info", style: { fontSize: "13px" } },
				"시작 바이트(파랑)는 서로 prefix가 아니고, 연속 바이트(회색)는 항상 10xxxxxx로 시작 — 그래서 임의 위치에서 시작해도 ≤3바이트로 문자 경계를 찾을 수 있어요 (self-synchronizing).",
			),
		);
	}
}

function leadMaskFor(n) {
	if (n === 1) return [1];
	if (n === 2) return [3];
	if (n === 3) return [4];
	return [5];
}
