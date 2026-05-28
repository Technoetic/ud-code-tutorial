// @MX:NOTE: prefix code ↔ 이진 트리 변환 + SVG 좌표 부여
// @MX:WARN: 재귀 깊이 — 사용자 입력 코드 길이를 6으로 상한 (입력단에서 가드)
// @MX:REASON: 깊이 6 이상은 화면에서 의미 없는 가독성 손실 + 스택 안전 보장

/**
 * @typedef {Object} TreeNode
 * @property {'leaf'|'internal'} type
 * @property {string} [symbol]
 * @property {TreeNode} [left]
 * @property {TreeNode} [right]
 * @property {number} depth
 * @property {string} path  '' 또는 '0'/'1' 조합
 * @property {number} [weight]
 */

const MAX_DEPTH = 6;

/**
 * prefix code일 때만 트리 빌드. 아니면 null.
 * @param {Record<string,string>} table
 * @returns {TreeNode | null}
 */
export function build(table) {
	/** @type {TreeNode} */
	const root = { type: "internal", depth: 0, path: "" };
	const entries = Object.entries(table).filter(
		([, b]) => b !== "" && b != null,
	);
	for (const [sym, bits] of entries) {
		if (bits.length > MAX_DEPTH) return null;
		if (!/^[01]+$/.test(bits)) return null;
		let node = root;
		for (let i = 0; i < bits.length; i++) {
			const c = bits[i];
			const branch = c === "0" ? "left" : "right";
			if (node[branch] == null) {
				node[branch] = {
					type: "internal",
					depth: i + 1,
					path: bits.slice(0, i + 1),
				};
			} else if (node[branch].type === "leaf") {
				// prefix 위반 — 위에 잎이 있는데 더 내려가려 함
				return null;
			}
			node = node[branch];
		}
		// 도착 위치에 이미 다른 서브트리가 있으면 prefix 위반
		if (node.left != null || node.right != null) return null;
		node.type = "leaf";
		node.symbol = sym;
	}
	return root;
}

/**
 * SVG 좌표 부여 (직사각형 영역 안에 트리 배치).
 * 깊이별 y 등간격, 잎 노드를 가로 균등 분포 후 부모는 자식 중간.
 * @param {TreeNode} root
 * @param {number} width
 * @param {number} height
 * @returns {Array<{x:number, y:number, node:TreeNode, parent?:{x:number,y:number}}>}
 */
export function layout(root, width, height) {
	if (!root) return [];
	const leaves = [];
	collectLeaves(root, leaves);
	const maxDepth = treeMaxDepth(root);
	const yStep = maxDepth === 0 ? 0 : (height - 60) / Math.max(maxDepth, 1);

	/** @type {Map<TreeNode, {x:number,y:number}>} */
	const pos = new Map();
	// 잎 노드 가로 균등 분포
	const total = leaves.length || 1;
	leaves.forEach((leaf, i) => {
		const x = ((i + 0.5) / total) * width;
		const y = 30 + leaf.depth * yStep;
		pos.set(leaf, { x, y });
	});
	// 내부 노드는 자식 중점
	function place(node) {
		if (node.type === "leaf") return pos.get(node);
		const c = [];
		if (node.left) c.push(place(node.left));
		if (node.right) c.push(place(node.right));
		if (c.length === 0) return null;
		const x = c.reduce((s, p) => s + p.x, 0) / c.length;
		const y = 30 + node.depth * yStep;
		pos.set(node, { x, y });
		return { x, y };
	}
	place(root);

	const out = [];
	walk(root, null);
	return out;

	function walk(node, parent) {
		const p = pos.get(node);
		if (!p) return;
		out.push({
			x: p.x,
			y: p.y,
			node,
			parent: parent ? pos.get(parent) : undefined,
		});
		if (node.left) walk(node.left, node);
		if (node.right) walk(node.right, node);
	}
}

function collectLeaves(node, acc) {
	if (!node) return;
	if (node.type === "leaf") {
		acc.push(node);
		return;
	}
	if (node.left) collectLeaves(node.left, acc);
	if (node.right) collectLeaves(node.right, acc);
}

function treeMaxDepth(node) {
	if (!node) return 0;
	if (node.type === "leaf") return node.depth;
	return Math.max(
		node.left ? treeMaxDepth(node.left) : 0,
		node.right ? treeMaxDepth(node.right) : 0,
	);
}

/**
 * Kraft 길이 분포에서 임의 prefix 트리 (canonical) 생성.
 * 길이 짧은 순부터 좌측 잎으로 채움.
 * @param {Array<{symbol:string, length:number}>} items
 * @returns {TreeNode | null}
 */
export function fromLengths(items) {
	const sorted = items
		.slice()
		.sort((a, b) => a.length - b.length || a.symbol.localeCompare(b.symbol));
	// canonical assignment: 다음 코드는 현재 코드 +1 후 길이 보정
	/** @type {Array<{symbol:string, bits:string}>} */
	const result = [];
	let code = 0;
	let prevLen = 0;
	for (const it of sorted) {
		if (it.length > MAX_DEPTH || it.length < 1) return null;
		if (result.length > 0) {
			code = (code + 1) << (it.length - prevLen);
		}
		const bits = code.toString(2).padStart(it.length, "0");
		if (bits.length > it.length) return null; // overflow → 불가능
		result.push({ symbol: it.symbol, bits });
		prevLen = it.length;
	}
	const table = Object.fromEntries(result.map((r) => [r.symbol, r.bits]));
	return build(table);
}
