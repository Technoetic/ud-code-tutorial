// @MX:NOTE: Stage 5 — 허프만 트리 단계 빌더 + 코드 테이블 + 압축률.

import { layout } from "../codec/tree.js";
import { svg, Widget } from "./base.js";

const W = 600;
const H = 360;

export class W5HuffmanBuilder extends Widget {
	#step = 0;
	#internalQueue = null;

	async render() {
		this.clear();
		const freqsHost = Widget.el("div", { class: "stack" });
		const stepLabel = Widget.el("div", {
			class: "label",
			"aria-live": "polite",
		});
		const treeWrap = Widget.el("div", { class: "tree-wrap tree" });
		const codes = Widget.el("div", { class: "stack" });
		const stats = Widget.el("div");
		const combineBtn = Widget.el(
			"button",
			{
				class: "btn btn--primary",
				type: "button",
				on: { click: () => this.#advance() },
			},
			"다음 결합",
		);
		const resetBtn = Widget.el(
			"button",
			{
				class: "btn",
				type: "button",
				on: { click: () => this.#reset() },
			},
			"리셋",
		);

		this.container.appendChild(
			Widget.el(
				"div",
				{ class: "stack" },
				Widget.el("div", { class: "label" }, "심볼별 빈도"),
				freqsHost,
				Widget.el("div", { class: "row" }, combineBtn, resetBtn, stepLabel),
				Widget.el("div", { class: "label" }, "현재 트리"),
				treeWrap,
				Widget.el("div", { class: "label" }, "코드 테이블 (완성 시)"),
				codes,
				stats,
			),
		);

		this.#redrawFreqs(freqsHost);
		this.#reset();
		this.on(["huffmanFreqs"], () => {
			this.#redrawFreqs(freqsHost);
			this.#reset();
			this.#renderTree(treeWrap, stepLabel);
			this.#renderResult(codes, stats);
		});
		this.#renderTree(treeWrap, stepLabel);
		this.#renderResult(codes, stats);
		// 컨테이너 안의 element 캐시
		this._refs = { treeWrap, stepLabel, codes, stats, combineBtn };
	}

	#redrawFreqs(host) {
		while (host.firstChild) host.removeChild(host.firstChild);
		const freqs = this.store.get("huffmanFreqs") || {};
		const entries = Object.entries(freqs);
		for (const [sym, f] of entries) {
			const slider = Widget.el("input", {
				class: "range",
				type: "range",
				min: 0,
				max: 20,
				step: 1,
				value: f,
				"aria-label": `${sym}의 빈도`,
				style: { flex: "1 1 0", minWidth: "0" },
				on: { input: (e) => this.#setFreq(sym, Number(e.target.value)) },
			});
			const val = Widget.el(
				"span",
				{
					class: "mono accent",
					style: { minWidth: "32px", textAlign: "right" },
				},
				String(f),
			);
			host.appendChild(
				Widget.el(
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
							class: "mono accent",
							style: {
								minWidth: "24px",
								flexShrink: "0",
								fontWeight: "700",
							},
						},
						sym,
					),
					slider,
					val,
				),
			);
		}
	}

	#setFreq(sym, f) {
		const freqs = { ...(this.store.get("huffmanFreqs") || {}) };
		freqs[sym] = Math.max(0, f);
		this.store.update({ huffmanFreqs: freqs });
	}

	#reset() {
		this.#step = 0;
		const freqs = this.store.get("huffmanFreqs") || {};
		this.#internalQueue = Object.entries(freqs)
			.filter(([, w]) => w > 0)
			.map(([symbol, weight]) => ({ symbol, weight }));
	}

	#advance() {
		if (!this.#internalQueue || this.#internalQueue.length <= 1) return;
		this.#internalQueue.sort((a, b) => a.weight - b.weight);
		const a = this.#internalQueue.shift();
		const b = this.#internalQueue.shift();
		this.#internalQueue.push({
			weight: a.weight + b.weight,
			left: a,
			right: b,
		});
		this.#step++;
		if (this._refs) {
			this.#renderTree(this._refs.treeWrap, this._refs.stepLabel);
			this.#renderResult(this._refs.codes, this._refs.stats);
		}
	}

	#renderTree(host, stepLabel) {
		while (host.firstChild) host.removeChild(host.firstChild);
		if (!this.#internalQueue || this.#internalQueue.length === 0) {
			host.appendChild(
				Widget.el(
					"div",
					{ class: "banner banner--info" },
					"빈도 0인 심볼만 있음 — 빈도를 올려 보세요.",
				),
			);
			stepLabel.textContent = "";
			return;
		}
		const queue = this.#internalQueue;
		if (queue.length === 1 && queue[0].symbol == null) {
			// 완성된 트리 시각화
			const root = toTreeNode(queue[0]);
			const positions = layout(root, W, H);
			this.#renderSvg(host, positions);
			stepLabel.textContent = `완성 — ${this.#step} 결합 후 단일 트리`;
			return;
		}
		if (queue.length === 1) {
			stepLabel.textContent = "단일 심볼만 있음";
			host.appendChild(Widget.el("div", { class: "muted" }, queue[0].symbol));
			return;
		}
		// 진행 중 — 큐의 모든 항목을 미니 트리로 그림
		queue.sort((a, b) => a.weight - b.weight);
		const list = Widget.el("div", {
			class: "row",
			style: { flexWrap: "wrap", gap: "12px" },
		});
		for (const item of queue) {
			list.appendChild(this.#miniNode(item, queue.indexOf(item) < 2));
		}
		host.appendChild(list);
		stepLabel.textContent = `${this.#step}회 결합 — 큐 ${queue.length}개 (가장 작은 2개가 다음 결합 대상)`;
	}

	#miniNode(item, highlight) {
		if (item.symbol != null) {
			return Widget.el(
				"div",
				{
					class: "mono",
					style: {
						minWidth: "60px",
						padding: "8px 12px",
						background: highlight ? "var(--accent-soft)" : "var(--code-bg)",
						border: `2px solid ${highlight ? "var(--accent)" : "var(--border)"}`,
						borderRadius: "var(--r-2)",
						textAlign: "center",
					},
				},
				Widget.el("div", { class: "accent" }, item.symbol),
				Widget.el(
					"div",
					{ class: "muted", style: { fontSize: "12px" } },
					`w=${item.weight}`,
				),
			);
		}
		// 내부 노드 — 작은 트리 미리보기
		return Widget.el(
			"div",
			{
				style: {
					minWidth: "80px",
					padding: "8px 12px",
					background: highlight ? "var(--accent-soft)" : "var(--code-bg)",
					border: `2px solid ${highlight ? "var(--accent)" : "var(--border)"}`,
					borderRadius: "var(--r-2)",
					textAlign: "center",
					fontFamily: "var(--ff-mono)",
				},
			},
			Widget.el(
				"div",
				{ class: "muted", style: { fontSize: "12px" } },
				`(${countLeaves(item)} leaves)`,
			),
			Widget.el("div", { class: "accent" }, `w=${item.weight}`),
		);
	}

	#renderSvg(host, positions) {
		const s = svg("svg", {
			viewBox: `0 0 ${W} ${H}`,
			width: "100%",
			height: H,
			"aria-label": "허프만 트리",
		});
		for (const p of positions) {
			if (!p.parent) continue;
			const isLeft = (p.node.path || "").endsWith("0");
			s.appendChild(
				svg("line", {
					x1: p.parent.x,
					y1: p.parent.y,
					x2: p.x,
					y2: p.y,
					class: "branch",
				}),
			);
			const mx = (p.x + p.parent.x) / 2;
			const my = (p.y + p.parent.y) / 2;
			s.appendChild(
				svg(
					"text",
					{
						x: mx + (isLeft ? -8 : 8),
						y: my,
						class: "branch-label",
						"text-anchor": isLeft ? "end" : "start",
					},
					isLeft ? "0" : "1",
				),
			);
		}
		for (const p of positions) {
			const isLeaf = p.node.type === "leaf";
			const g = svg("g", { class: isLeaf ? "node-leaf" : "node-internal" });
			g.appendChild(
				svg("circle", { cx: p.x, cy: p.y, r: 18, class: "node-circ" }),
			);
			g.appendChild(
				svg(
					"text",
					{ x: p.x, y: p.y, class: "node-label" },
					isLeaf ? p.node.symbol : "",
				),
			);
			s.appendChild(g);
		}
		host.appendChild(s);
	}

	#renderResult(codes, stats) {
		while (codes.firstChild) codes.removeChild(codes.firstChild);
		while (stats.firstChild) stats.removeChild(stats.firstChild);
		if (
			!this.#internalQueue ||
			this.#internalQueue.length !== 1 ||
			this.#internalQueue[0].symbol != null
		)
			return;
		const root = toTreeNode(this.#internalQueue[0]);
		// root.symbol === undefined → table 추출 by build path
		const freqs = this.store.get("huffmanFreqs") || {};
		const table = extractCodeTable(root);
		for (const [sym, bits] of Object.entries(table)) {
			codes.appendChild(
				Widget.el(
					"div",
					{ class: "row" },
					Widget.el(
						"span",
						{ class: "mono accent", style: { minWidth: "32px" } },
						sym,
					),
					Widget.el(
						"span",
						{
							class: "mono",
							style: {
								background: "var(--code-bg)",
								padding: "2px 8px",
								borderRadius: "var(--r-1)",
							},
						},
						bits,
					),
					Widget.el(
						"span",
						{ class: "muted", style: { fontSize: "13px" } },
						`(freq ${freqs[sym] || 0}, ${bits.length}비트)`,
					),
				),
			);
		}
		// 압축률 계산: 허프만 vs 8비트 고정
		let huffBits = 0,
			fixedBits = 0;
		let totalChars = 0;
		for (const [sym, f] of Object.entries(freqs)) {
			if (table[sym] == null) continue;
			huffBits += table[sym].length * f;
			fixedBits += 8 * f;
			totalChars += f;
		}
		const ratio = fixedBits > 0 ? huffBits / fixedBits : 1;
		stats.appendChild(
			Widget.el(
				"div",
				{ class: "banner banner--ok" },
				`${totalChars}자 텍스트: 허프만 ${huffBits}비트 vs 8비트 고정 ${fixedBits}비트 = ${(ratio * 100).toFixed(1)}% (${(100 * (1 - ratio)).toFixed(1)}% 절감)`,
			),
		);
	}
}

function countLeaves(node) {
	if (node.symbol != null) return 1;
	return countLeaves(node.left) + countLeaves(node.right);
}

function toTreeNode(raw, depth = 0, path = "") {
	if (raw.symbol != null) {
		return { type: "leaf", symbol: raw.symbol, depth, path };
	}
	return {
		type: "internal",
		depth,
		path,
		left: toTreeNode(raw.left, depth + 1, path + "0"),
		right: toTreeNode(raw.right, depth + 1, path + "1"),
	};
}

function extractCodeTable(node, bits = "") {
	const out = {};
	if (node.type === "leaf") {
		out[node.symbol] = bits || "0";
		return out;
	}
	if (node.left) Object.assign(out, extractCodeTable(node.left, bits + "0"));
	if (node.right) Object.assign(out, extractCodeTable(node.right, bits + "1"));
	return out;
}
