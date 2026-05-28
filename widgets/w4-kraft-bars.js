// @MX:NOTE: Stage 4 — Kraft 부등식 막대. 길이 슬라이더 → 2^(-len) 누적.

import { fromLengths } from "../codec/tree.js";
import { Widget } from "./base.js";

const HUE_BASE = [
	"#1e3a8a",
	"#1e293b",
	"#365314",
	"#713f12",
	"#7c2d12",
	"#581c87",
];

export class W4KraftBars extends Widget {
	async render() {
		this.clear();
		const rows = Widget.el("div", { class: "stack" });
		const bar = Widget.el("div", {
			class: "kraft",
			"aria-label": "Kraft 합 막대",
		});
		const sumLabel = Widget.el("div", {
			class: "label",
			"aria-live": "polite",
		});
		const banner = Widget.el("div");
		const sample = Widget.el("div", {
			class: "mono",
			style: { fontSize: "13px" },
		});

		this.container.appendChild(
			Widget.el(
				"div",
				{ class: "stack" },
				Widget.el("div", { class: "label" }, "심볼별 코드 길이 (1~6 비트)"),
				rows,
				sumLabel,
				bar,
				banner,
				Widget.el(
					"div",
					{ class: "label" },
					"예시: 위 길이 분포로 가능한 canonical prefix code",
				),
				sample,
			),
		);

		const update = () => this.#draw(rows, bar, sumLabel, banner, sample);
		update();
		this.on(["kraftLengths"], update);
	}

	#draw(rows, bar, sumLabel, banner, sample) {
		while (rows.firstChild) rows.removeChild(rows.firstChild);
		while (bar.firstChild) bar.removeChild(bar.firstChild);
		while (banner.firstChild) banner.removeChild(banner.firstChild);
		while (sample.firstChild) sample.removeChild(sample.firstChild);

		const lens = (this.store.get("kraftLengths") || []).slice();
		if (lens.length === 0) lens.push(1, 2, 3, 3);
		const symbols = lens.map((_, i) => String.fromCharCode(65 + i));

		lens.forEach((len, i) => {
			const sym = symbols[i];
			const slider = Widget.el("input", {
				class: "range",
				type: "range",
				min: 1,
				max: 6,
				step: 1,
				value: len,
				"aria-label": `${sym}의 길이`,
				style: { flex: "1 1 0", minWidth: "0" },
				on: { input: (e) => this.#setLen(i, Number(e.target.value)) },
			});
			const val = Widget.el(
				"span",
				{
					class: "mono accent",
					style: { minWidth: "32px", textAlign: "right" },
				},
				String(len),
			);
			const row = Widget.el(
				"div",
				{
					class: "row",
					style: {
						gap: "var(--sp-2)",
						alignItems: "center",
						flexWrap: "nowrap",
					},
				},
				Widget.el(
					"span",
					{
						class: "mono",
						style: {
							minWidth: "24px",
							flexShrink: "0",
							color: HUE_BASE[i % HUE_BASE.length],
							fontWeight: "700",
						},
					},
					sym,
				),
				Widget.el(
					"span",
					{
						class: "muted",
						style: {
							minWidth: "56px",
							flexShrink: "0",
							fontSize: "13px",
						},
					},
					`len ${len}`,
				),
				slider,
				val,
			);
			rows.appendChild(row);
		});

		const sum = lens.reduce((s, l) => s + 2 ** -l, 0);
		sumLabel.textContent = `Kraft 합 = ${sum.toFixed(4)}`;
		const violation = sum > 1 + 1e-9;

		// 막대 채우기 — 좁은 segment는 텍스트 숨김 (호버 title 유지)
		const totalWidth = Math.min(sum, 1);
		lens.forEach((len, i) => {
			const share = 2 ** -len;
			const widthPct = (share / Math.max(sum, 1)) * 100 * (totalWidth || 1);
			const label = widthPct < 8 ? "" : share.toFixed(3);
			const seg = Widget.el(
				"div",
				{
					class: "kraft__seg",
					style: {
						background: violation
							? "var(--warn)"
							: HUE_BASE[i % HUE_BASE.length],
						width: `${Math.max(widthPct, 4)}%`,
					},
					title: `2^(-${len}) = ${share}`,
				},
				label,
			);
			bar.appendChild(seg);
		});
		if (violation) {
			const over = Widget.el(
				"div",
				{
					class: "kraft__seg kraft__overflow",
					style: { width: `${Math.min(((sum - 1) / sum) * 100, 60)}%` },
					title: "1 초과",
				},
				"+초과",
			);
			bar.appendChild(over);
		}

		banner.appendChild(
			violation
				? Widget.el(
						"div",
						{ class: "banner banner--warn shake" },
						"× 합 > 1 — prefix code 불가능 (어떤 부호도 만들 수 없음)",
					)
				: Widget.el(
						"div",
						{ class: "banner banner--ok" },
						sum < 1 - 1e-9
							? `합 ${sum.toFixed(3)} ≤ 1 — prefix code 가능 (여유 ${(1 - sum).toFixed(3)})`
							: "합 = 1 — 완전 부호(complete code)",
					),
		);

		// canonical 예시
		if (!violation) {
			const items = lens.map((l, i) => ({ symbol: symbols[i], length: l }));
			const root = fromLengths(items);
			if (root) {
				const list = Widget.el("div", { class: "stack" });
				const codes = canonicalTable(items);
				for (const sym of symbols) {
					list.appendChild(
						Widget.el(
							"div",
							{},
							Widget.el("span", { class: "mono accent" }, sym + ": "),
							Widget.el("span", { class: "mono" }, codes[sym] || "?"),
						),
					);
				}
				sample.appendChild(list);
			} else {
				sample.appendChild(Widget.el("div", { class: "muted" }, "구성 실패"));
			}
		} else {
			sample.appendChild(Widget.el("div", { class: "muted" }, "— (불가능)"));
		}
	}

	#setLen(idx, len) {
		const lens = (this.store.get("kraftLengths") || []).slice();
		lens[idx] = Math.max(1, Math.min(6, len));
		this.store.update({ kraftLengths: lens });
	}
}

function canonicalTable(items) {
	const sorted = items
		.slice()
		.sort((a, b) => a.length - b.length || a.symbol.localeCompare(b.symbol));
	let code = 0;
	let prev = 0;
	const out = {};
	for (const it of sorted) {
		if (Object.keys(out).length > 0) code = (code + 1) << (it.length - prev);
		out[it.symbol] = code.toString(2).padStart(it.length, "0");
		prev = it.length;
	}
	return out;
}
