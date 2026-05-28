// @MX:NOTE: 부록 W7 — 친숙 앱 사례 카드 5장.

import { Widget } from "./base.js";

const CARDS = [
	{
		title: "UTF-8",
		desc: "카카오톡·유튜브·웹 99%가 사용하는 가변 길이 문자 인코딩. 시작 바이트가 서로 prefix가 아닌 깔끔한 prefix code.",
		tag: "self-synchronizing prefix code",
	},
	{
		title: "ZIP · gzip",
		desc: "DEFLATE 알고리즘 안에 LZ77 + 허프만이 들어 있어요. 압축 파일 1번 열면 그 안에서 허프만 트리가 돌아갑니다.",
		tag: "Huffman code",
	},
	{
		title: "JPEG · MP3",
		desc: "이미지·오디오 코덱이 엔트로피 코딩 단계에서 허프만 부호를 씁니다. 인스타 사진 1장에도 prefix code가 숨어 있어요.",
		tag: "Huffman code",
	},
	{
		title: "모스 부호",
		desc: "역사적 가변 길이 부호. 그런데 사실 prefix code는 아니에요 — E(·)는 I(··)의 prefix. 그래서 글자 사이에 공백을 둡니다.",
		tag: "NOT prefix-free",
	},
	{
		title: "UMTS 3G W-CDMA",
		desc: "셀룰러 동기화에 쓰는 Secondary Synchronization Code도 prefix code의 한 사례.",
		tag: "prefix code",
	},
];

export class W7Gallery extends Widget {
	async render() {
		this.clear();
		const grid = Widget.el("div", { class: "gallery" });
		for (const c of CARDS) {
			grid.appendChild(
				Widget.el(
					"div",
					{ class: "gallery-card" },
					Widget.el("h3", {}, c.title),
					Widget.el("p", {}, c.desc),
					Widget.el("span", { class: "tag" }, c.tag),
				),
			);
		}
		this.container.appendChild(grid);
	}
}
