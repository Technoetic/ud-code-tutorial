// @MX:NOTE: Huffman 알고리즘 — bottom-up greedy. 단계 콜백 onStep으로 점진 빌드 지원.

import { build as buildTree } from "./tree.js";

/**
 * @typedef {import('./tree.js').TreeNode} TreeNode
 */

/**
 * 동기 즉시 빌드.
 * @param {Record<string, number>} freqs
 * @returns {TreeNode | null}
 */
export function complete(freqs) {
	const queue = entriesToQueue(freqs);
	if (queue.length === 0) return null;
	if (queue.length === 1) {
		// 심볼 1개 — 0 코드 1자리 부여
		const only = queue[0];
		return buildTree({ [only.symbol]: "0" });
	}
	while (queue.length > 1) {
		queue.sort((a, b) => a.weight - b.weight);
		const a = queue.shift();
		const b = queue.shift();
		queue.push({
			weight: a.weight + b.weight,
			left: a,
			right: b,
		});
	}
	const root = queue[0];
	return assignBits(root);
}

/**
 * 단계 콜백.
 * @param {Record<string, number>} freqs
 * @param {(info:{pair:[any,any], merged:any, queue:any[]})=>Promise<void>} onStep
 * @returns {Promise<TreeNode | null>}
 */
export async function stepwise(freqs, onStep) {
	const queue = entriesToQueue(freqs);
	if (queue.length === 0) return null;
	if (queue.length === 1) {
		const only = queue[0];
		return buildTree({ [only.symbol]: "0" });
	}
	while (queue.length > 1) {
		queue.sort((a, b) => a.weight - b.weight);
		const a = queue.shift();
		const b = queue.shift();
		const merged = { weight: a.weight + b.weight, left: a, right: b };
		queue.push(merged);
		if (onStep) await onStep({ pair: [a, b], merged, queue: queue.slice() });
	}
	return assignBits(queue[0]);
}

function entriesToQueue(freqs) {
	const entries = Object.entries(freqs).filter(([, w]) => w > 0);
	return entries.map(([symbol, weight]) => ({ symbol, weight }));
}

/** 내부 노드에 left=0 right=1 부여 → TreeNode 형식으로 변환 */
function assignBits(root) {
	/** @type {Record<string,string>} */
	const table = {};
	function walk(node, bits) {
		if (node.symbol != null) {
			table[node.symbol] = bits || "0";
			return;
		}
		if (node.left) walk(node.left, bits + "0");
		if (node.right) walk(node.right, bits + "1");
	}
	walk(root, "");
	return buildTree(table);
}
