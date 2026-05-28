// @MX:NOTE: Stage 3 — prefix code → 이진 트리 SVG 렌더링.

import { validate } from "../codec/table.js";
import { build, layout } from "../codec/tree.js";
import { svg, Widget } from "./base.js";
import { CodeTableEditor } from "./code-table-editor.js";

const W = 600;
const H = 360;

export class W3CodeTree extends Widget {
	async render() {
		this.clear();
		const tableHost = Widget.el("div");
		const editor = new CodeTableEditor(this.store, tableHost);
		await editor.render();

		const treeWrap = Widget.el("div", { class: "tree-wrap tree" });

		this.container.appendChild(
			Widget.el(
				"div",
				{ class: "stack" },
				Widget.el("div", { class: "label" }, "코드 테이블"),
				tableHost,
				Widget.el("div", { class: "label" }, "이진 트리"),
				treeWrap,
			),
		);

		const update = () => this.#draw(treeWrap);
		update();
		this.on(["codeTable"], update);
	}

	#draw(host) {
		while (host.firstChild) host.removeChild(host.firstChild);
		const table = this.store.get("codeTable") || {};
		const v = validate(table);
		if (!v.isPrefixCode) {
			host.appendChild(
				Widget.el(
					"div",
					{ class: "banner banner--warn" },
					v.hasDuplicateCodes
						? "같은 코드 중복 — 트리 표현 불가"
						: "아직 prefix code가 아닙니다. 충돌을 제거하면 트리가 나타납니다.",
				),
			);
			return;
		}
		const root = build(table);
		if (!root) {
			host.appendChild(
				Widget.el(
					"div",
					{ class: "banner banner--warn" },
					"트리를 만들 수 없습니다 (입력 확인).",
				),
			);
			return;
		}
		const positions = layout(root, W, H);
		const s = svg("svg", {
			viewBox: `0 0 ${W} ${H}`,
			width: "100%",
			height: H,
			"aria-label": "코드 트리",
		});
		// 가지
		for (const p of positions) {
			if (!p.parent) continue;
			const isLeftChild = (p.node.path || "").endsWith("0");
			// 라벨 위치 (가지 중간)
			const mx = (p.x + p.parent.x) / 2;
			const my = (p.y + p.parent.y) / 2;
			s.appendChild(
				svg("line", {
					x1: p.parent.x,
					y1: p.parent.y,
					x2: p.x,
					y2: p.y,
					class: "branch",
				}),
			);
			s.appendChild(
				svg(
					"text",
					{
						x: mx + (isLeftChild ? -8 : 8),
						y: my,
						class: "branch-label",
						"text-anchor": isLeftChild ? "end" : "start",
					},
					isLeftChild ? "0" : "1",
				),
			);
		}
		// 노드 (가지 위에 그리기)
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
}
