// @MX:NOTE: Widget 추상 베이스. 생성자 주입 + async render() + destroy()
// @MX:ANCHOR: 7개 위젯이 본 베이스를 상속 (fan_in = 7)
// @MX:REASON: 라이프사이클(render/destroy)·store 구독 해제 일관성 보장 — 메모리 누수 방어.

export class Widget {
	/** @type {import('../store.js').Store} */
	store;
	/** @type {HTMLElement} */
	container;
	/** @type {Array<() => void>} 구독 해제 함수 모음 */
	#unsubs = [];

	constructor(store, container, opts = {}) {
		if (!store) throw new Error("Widget: store required");
		if (!container) throw new Error("Widget: container required");
		this.store = store;
		this.container = container;
		this.opts = opts;
	}

	/** 자식 클래스가 override. */
	async render() {
		throw new Error("Widget.render() must be implemented");
	}

	/** store.subscribe 결과를 자동 정리. */
	on(keys, fn) {
		this.#unsubs.push(this.store.subscribe(keys, fn));
	}

	/** 안전한 DOM 비우기. */
	clear() {
		while (this.container.firstChild)
			this.container.removeChild(this.container.firstChild);
	}

	destroy() {
		for (const u of this.#unsubs)
			try {
				u();
			} catch {
				/* 무시 */
			}
		this.#unsubs = [];
		this.clear();
	}

	/** 안전한 텍스트 노드 생성. */
	static text(s) {
		return document.createTextNode(String(s ?? ""));
	}

	/**
	 * 안전한 element 생성. attrs.children 가능. innerHTML 금지.
	 * @param {string} tag
	 * @param {Record<string, any>} attrs
	 * @param  {...(Node|string)} children
	 */
	static el(tag, attrs = {}, ...children) {
		const isSvg = tag === "svg" || (attrs && attrs.svg);
		const ns = isSvg ? "http://www.w3.org/2000/svg" : null;
		const el = ns
			? document.createElementNS(ns, tag)
			: document.createElement(tag);
		for (const [k, v] of Object.entries(attrs || {})) {
			if (k === "svg" || v == null || v === false) continue;
			if (k === "class" || k === "className")
				el.setAttribute("class", String(v));
			else if (k === "on") {
				for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
			} else if (k === "style" && typeof v === "object") {
				Object.assign(el.style, v);
			} else if (k === "dataset" && typeof v === "object") {
				for (const [dk, dv] of Object.entries(v)) el.dataset[dk] = String(dv);
			} else if (k === "children") {
				// 컬렉션 인자
				for (const c of v) {
					if (c == null) continue;
					el.appendChild(typeof c === "string" ? Widget.text(c) : c);
				}
			} else {
				el.setAttribute(k, String(v));
			}
		}
		for (const c of children) {
			if (c == null) continue;
			el.appendChild(typeof c === "string" ? Widget.text(c) : c);
		}
		return el;
	}
}

/** SVG 전용 헬퍼. */
export function svg(tag, attrs = {}, ...children) {
	return Widget.el(tag, { ...attrs, svg: true }, ...children);
}
