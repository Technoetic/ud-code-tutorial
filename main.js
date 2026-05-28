// @MX:NOTE: App 부트스트랩. 5개 stage + 2 부록 카드 마운트 + 라우팅 + 진행 저장.
// @MX:ANCHOR: 진입점 (라이프사이클: new → init → start) — 모든 위젯 의존
// @MX:REASON: 초기화 순서 보장 필요 (store hydrate → widget 마운트 → 첫 stage focus)

import { ko } from "./i18n/ko.js";
import { Store } from "./store.js";
import { Widget } from "./widgets/base.js";
import { W1Ambiguity } from "./widgets/w1-ambiguity.js";
import { W2PrefixCheck } from "./widgets/w2-prefix-check.js";
import { W3CodeTree } from "./widgets/w3-code-tree.js";
import { W4KraftBars } from "./widgets/w4-kraft-bars.js";
import { W5HuffmanBuilder } from "./widgets/w5-huffman-builder.js";
import { W6Utf8Encoder } from "./widgets/w6-utf8-encoder.js";
import { W7Gallery } from "./widgets/w7-gallery.js";

const STORAGE_KEY = "udcode-tutorial-state-v1";

const TOTAL_STAGES = 5;

const STAGES = [
	{
		id: 1,
		t: ko.stage1Title,
		lead: ko.stage1Lead,
		hint: ko.stage1Hint,
		widget: W1Ambiguity,
	},
	{
		id: 2,
		t: ko.stage2Title,
		lead: ko.stage2Lead,
		hint: ko.stage2Hint,
		widget: W2PrefixCheck,
	},
	{
		id: 3,
		t: ko.stage3Title,
		lead: ko.stage3Lead,
		hint: ko.stage3Hint,
		widget: W3CodeTree,
	},
	{
		id: 4,
		t: ko.stage4Title,
		lead: ko.stage4Lead,
		hint: ko.stage4Hint,
		widget: W4KraftBars,
	},
	{
		id: 5,
		t: ko.stage5Title,
		lead: ko.stage5Lead,
		hint: ko.stage5Hint,
		widget: W5HuffmanBuilder,
	},
	{
		id: 6,
		t: ko.bonusUtf8Title,
		lead: ko.bonusUtf8Lead,
		hint: "",
		widget: W6Utf8Encoder,
		bonus: true,
	},
	{
		id: 7,
		t: ko.bonusGalleryTitle,
		lead: ko.bonusGalleryLead,
		hint: "",
		widget: W7Gallery,
		bonus: true,
	},
];

const INITIAL = {
	stage: 1,
	completed: [],
	codeTable: { A: "0", B: "10", C: "110", D: "111" },
	message: "ABCDABC",
	kraftLengths: [1, 2, 3, 3],
	huffmanFreqs: { A: 7, B: 4, C: 4, D: 3, E: 2, F: 2, G: 1, H: 1 },
};

class App {
	/** @type {Store} */
	store;
	/** @type {Map<number, Widget>} */
	widgets = new Map();

	async init() {
		this.store = new Store(INITIAL);
		this.#hydrate();
		// store 변경 시 persist
		this.store.subscribe(
			[
				"codeTable",
				"message",
				"kraftLengths",
				"huffmanFreqs",
				"stage",
				"completed",
			],
			() => this.#persist(),
		);
	}

	async start() {
		const root = document.getElementById("app-root");
		if (!root) throw new Error("#app-root not found");
		this.#renderNav();
		for (const cfg of STAGES) {
			const card = this.#renderCard(cfg);
			root.appendChild(card);
		}
		this.#wireNav();
		this.#wireKeyboard();
		// 첫 stage focus
		const first = document.getElementById(
			`stage-${this.store.get("stage") || 1}`,
		);
		if (first) first.scrollIntoView({ behavior: "auto", block: "start" });
	}

	#renderNav() {
		const nav = document.querySelector(".stage-nav");
		if (!nav) return;
		while (nav.firstChild) nav.removeChild(nav.firstChild);
		const completed = new Set(this.store.get("completed") || []);
		const current = this.store.get("stage") || 1;
		for (const s of STAGES) {
			const btn = Widget.el(
				"button",
				{
					type: "button",
					"data-stage": s.id,
					"aria-label": `Stage ${s.id}: ${s.t}`,
					"data-completed": completed.has(s.id) ? "true" : "false",
					"aria-current": s.id === current ? "true" : "false",
				},
				s.bonus ? (s.id === 6 ? "UTF-8" : "사례") : `S${s.id}`,
			);
			nav.appendChild(btn);
		}
	}

	#renderCard(cfg) {
		const widgetHost = Widget.el("div");
		const card = Widget.el(
			"section",
			{
				class: "stage-card",
				id: `stage-${cfg.id}`,
				"aria-labelledby": `stage-${cfg.id}-title`,
			},
			Widget.el(
				"div",
				{ class: "stage-card__head" },
				Widget.el(
					"div",
					{ class: "stage-card__num" },
					cfg.bonus ? "부록" : ko.stageLabel(cfg.id, TOTAL_STAGES),
				),
				Widget.el("h2", { id: `stage-${cfg.id}-title` }, cfg.t),
				Widget.el("p", { class: "stage-card__lead" }, cfg.lead),
				cfg.hint
					? Widget.el("p", { class: "stage-card__hint" }, "💡 " + cfg.hint)
					: null,
			),
			Widget.el("div", { class: "stage-card__body" }, widgetHost),
			Widget.el(
				"div",
				{ class: "stage-card__foot" },
				Widget.el(
					"button",
					{
						class: "btn",
						type: "button",
						"data-action": "prev",
						"data-target": String(Math.max(1, cfg.id - 1)),
					},
					ko.prev,
				),
				Widget.el(
					"button",
					{
						class: "btn btn--primary",
						type: "button",
						"data-action": "next",
						"data-target": String(Math.min(STAGES.length, cfg.id + 1)),
					},
					ko.next,
				),
			),
		);
		// 위젯 인스턴스 생성
		const w = new cfg.widget(this.store, widgetHost, { stageId: cfg.id });
		this.widgets.set(cfg.id, w);
		// render는 비동기 — 백그라운드로
		w.render().catch((e) => console.error("widget render error", cfg.id, e));
		return card;
	}

	#wireNav() {
		const nav = document.querySelector(".stage-nav");
		if (nav)
			nav.addEventListener("click", (e) => {
				const t = e.target.closest("button[data-stage]");
				if (!t) return;
				this.#goto(Number(t.dataset.stage));
			});
		const root = document.getElementById("app-root");
		if (root)
			root.addEventListener("click", (e) => {
				const t = e.target.closest("button[data-action]");
				if (!t) return;
				const targetId = Number(t.dataset.target);
				const action = t.dataset.action;
				if (action === "next") {
					const current =
						Number(t.closest(".stage-card")?.id?.replace("stage-", "")) || 1;
					const completed = new Set(this.store.get("completed") || []);
					completed.add(current);
					this.store.update({ completed: Array.from(completed) });
				}
				this.#goto(targetId);
			});
	}

	#wireKeyboard() {
		document.addEventListener("keydown", (e) => {
			if (e.target instanceof HTMLInputElement) return;
			if (e.key === "j" || e.key === "ArrowDown") {
				e.preventDefault();
				this.#step(1);
			}
			if (e.key === "k" || e.key === "ArrowUp") {
				e.preventDefault();
				this.#step(-1);
			}
		});
	}

	#step(d) {
		const cur = this.store.get("stage") || 1;
		this.#goto(Math.max(1, Math.min(STAGES.length, cur + d)));
	}

	#goto(id) {
		const el = document.getElementById(`stage-${id}`);
		if (!el) return;
		this.store.update({ stage: id });
		this.#renderNav();
		el.scrollIntoView({ behavior: "smooth", block: "start" });
	}

	#persist() {
		try {
			localStorage.setItem(STORAGE_KEY, this.store.serialize());
		} catch {
			/* 쿼터/사파리 사생활 모드 무시 */
		}
	}

	#hydrate() {
		try {
			const raw = localStorage.getItem(STORAGE_KEY);
			if (raw) this.store.hydrate(raw);
			// 모든 코드가 비어 있으면 학습 진입 막막 → INITIAL 복귀
			const t = this.store.get("codeTable") || {};
			const anyBits = Object.values(t).some((b) => b && b.length > 0);
			if (!anyBits) this.store.update({ codeTable: INITIAL.codeTable });
		} catch {
			/* 무시 */
		}
	}
}

(async () => {
	const app = new App();
	await app.init();
	await app.start();
	window.__udcodeApp = app; // 디버깅용
})().catch((e) => {
	console.error("boot error", e);
	const footer = document.querySelector(".status");
	if (footer) footer.textContent = `오류: ${e.message}`;
});
