// The second cursor. It follows rules (there is no model behind it): keep the
// title tidy, do the jobs it is given, and always give way to the visitor.
import { $, $$, calm, clamp, pick, random, type Loose, type Point } from './world';

/** Thrown through whatever the agent is doing when someone gets in first. */
export class Interrupted extends Error {}

export interface Tool {
	/** As it appears in the record, like a tool call. */
	name: string;
	/** As it appears on the button. */
	label: string;
	/** Does the job and says what came of it. */
	run: () => Promise<string>;
}

/** What the current page gives the agent to work with. */
export interface Table {
	letters: Loose[];
	tools: Tool[];
}

const visitor = { x: -999, y: -999, holding: false, mess: 0, moved: -9999 };
let table: Table = { letters: [], tools: [] };
let queue: Tool[] = [];
let turn = 0; // goes up whenever the agent has to stop what it's doing
let leading = false; // true while it is bringing in the next page
let hush = 0;

const el = () => $('.agent')!;

export const agent = {
	x: innerWidth + 40,
	y: innerHeight * 0.6,
	visitor,

	get busy() {
		return leading;
	},

	say(text: string, ms = 1600) {
		const tag = $('.agent span')!;
		tag.textContent = text;
		clearTimeout(hush);
		hush = window.setTimeout(() => (tag.textContent = 'agent'), ms);
	},

	/** Stop at once, and let go of everything. */
	interrupt() {
		turn++;
		el().classList.remove('grip');
		for (const letter of table.letters) if (letter.hand === 'agent') letter.drop();
	},

	/** The visitor took something out of its hand. */
	robbed() {
		this.interrupt();
		this.say(pick(['yours, then', 'ok, you have it', 'go ahead']));
	},

	pause(ms: number) {
		const mine = turn;
		return new Promise<void>((resolve, reject) =>
			setTimeout(() => (mine === turn ? resolve() : reject(new Interrupted())), calm ? 0 : ms),
		);
	},

	/** Travel the way a hand does: quick start, slight curve, careful finish. */
	go(target: () => Point, hurry = 1, along?: (progress: number) => void): Promise<void> {
		if (calm) {
			Object.assign(this, target());
			along?.(1);
			return Promise.resolve();
		}
		const mine = turn;
		const from = { x: this.x, y: this.y };
		const first = target();
		const distance = Math.hypot(first.x - from.x, first.y - from.y);
		const time = (130 + 115 * Math.log2(distance / 26 + 1)) / hurry;
		const bow = along ? 0 : clamp(distance * 0.12, 0, 70) * (Math.random() < 0.5 ? -1 : 1);
		const start = performance.now();
		return new Promise((resolve, reject) => {
			const step = (now: number) => {
				if (mine !== turn) return reject(new Interrupted());
				const t = clamp((now - start) / time, 0, 1);
				const e = t * t * t * (10 - 15 * t + 6 * t * t);
				const to = target();
				const dx = to.x - from.x;
				const dy = to.y - from.y;
				const length = Math.hypot(dx, dy) || 1;
				const side = Math.sin(e * Math.PI) * bow;
				this.x = from.x + dx * e - (dy / length) * side;
				this.y = from.y + dy * e + (dx / length) * side;
				along?.(e);
				if (t < 1) requestAnimationFrame(step);
				else resolve();
			};
			requestAnimationFrame(step);
		});
	},

	grip(on: boolean) {
		el().classList.toggle('grip', on);
	},

	async carry(item: Loose, to: () => Point, hurry = 1) {
		await this.go(
			() => ({ x: item.screen.x + item.radius * 0.25, y: item.screen.y + item.radius * 0.3 }),
			hurry,
		);
		if (item.hand) throw new Interrupted();
		item.take('agent', this);
		this.grip(true);
		await this.pause(45 / hurry);
		const { x, y } = item.gripOffset;
		await this.go(() => ({ x: to().x - x, y: to().y - y }), hurry);
		await this.pause(70 / hurry);
		item.drop();
		this.grip(false);
	},

	/** Scroll something into view, unless it already is. */
	async bring(target: Element, where: ScrollLogicalPosition = 'center') {
		const box = target.getBoundingClientRect();
		if (box.top > 90 && Math.min(box.bottom, box.top + 200) < innerHeight - 110) return;
		target.scrollIntoView({ block: where, behavior: calm ? 'auto' : 'smooth' });
		let before = -1;
		do {
			before = scrollY;
			await this.pause(90);
		} while (!calm && scrollY !== before);
	},

	/** Click something for the visitor. */
	async press(target: HTMLElement, at = 0.5) {
		await this.bring(target);
		await this.go(() => {
			const box = target.getBoundingClientRect();
			return { x: box.left + box.width * at, y: box.top + box.height * 0.6 };
		});
		this.grip(true);
		await this.pause(110);
		this.grip(false);
		target.click();
	},

	/**
	 * Drag the next page in over this one, by its edge. It starts the moment a
	 * link is clicked; the title is put on the sheet once it has loaded.
	 */
	async pull(paper: string, back: boolean) {
		leading = true;
		this.interrupt();
		const mine = turn;
		const sheet = $('.next-sheet')!;
		sheet.dataset.paper = paper;
		sheet.replaceChildren();
		if (calm) return;
		const from = { x: this.x, y: this.y };
		const y = clamp(this.y, innerHeight * 0.25, innerHeight * 0.7);
		const start = performance.now();
		this.grip(true);
		await new Promise<void>((resolve, reject) => {
			const step = (now: number) => {
				if (mine !== turn) return reject(new Interrupted());
				const t = clamp((now - start) / 420, 0, 1);
				// Already moving on the first frame, then a soft landing.
				const edge = innerWidth * (1 - t) ** 3;
				sheet.style.transform = `translateX(${back ? -edge : edge}px)`;
				sheet.hidden = false;
				// The agent catches the edge on its way past.
				const grab = clamp(t / 0.3, 0, 1);
				this.x = from.x + ((back ? innerWidth - edge - 14 : edge + 10) - from.x) * grab;
				this.y = from.y + (y - from.y) * grab;
				if (t < 1) requestAnimationFrame(step);
				else resolve();
			};
			step(start);
		});
		this.grip(false);
	},
	/** Put the next page's title on the sheet. */
	show(title?: Node) {
		if (title) $('.next-sheet')!.replaceChildren(title);
	},
	arrived() {
		$('.next-sheet')!.hidden = true;
		if ($('.agent span')!.textContent === 'one second') this.say('agent', 0);
		leading = false;
	},

	/** Line up a job, as if its button had been pressed. */
	give(tool: Tool, first = false) {
		if (first) queue.unshift(tool);
		else if (queue.length < 3) queue.push(tool);
	},

	setTable(next: Table) {
		table = next;
		queue = [];
		const bar = $('.jobs')!;
		bar.replaceChildren(
			...next.tools.map((tool) => {
				const button = document.createElement('button');
				button.type = 'button';
				button.textContent = tool.label;
				button.addEventListener('click', () => agent.give(tool));
				return button;
			}),
		);
	},
};

/* ---------- tidying the title ---------- */

async function tidy() {
	let count = 0;
	for (;;) {
		const strays = table.letters.filter((l) => l.stray);
		if (!strays.length) break;
		const far = (l: Loose) => Math.hypot(l.screen.x - agent.x, l.screen.y - agent.y);
		const next = strays.sort((a, b) => far(a) - far(b))[0];
		// A big mess gets worked through faster and faster, as people do.
		const hurry = strays.length + count < 4 ? 1.35 : clamp(2.5 + count * 0.35, 2.5, 4.5);
		await agent.carry(next, () => next.homeOnScreen, hurry);
		next.settle();
		count++;
	}
	// Scrolled out of reach before it got there: nothing to report.
	if (!count) throw new Interrupted();
	return `${count} letter${count === 1 ? '' : 's'}`;
}
const tidyTool: Tool = { name: 'tidy_title', label: '', run: tidy };

/* ---------- the record of what it did ---------- */

function record(name: string, result: string, ms: number) {
	const row = document.createElement('li');
	for (const text of [`${name} (${result})`, `${(ms / 1000).toFixed(1)}s`]) {
		const cell = document.createElement('span');
		cell.textContent = text;
		row.append(cell);
	}
	const list = $('.runs ol')!;
	list.prepend(row);
	while (list.children.length > 8) list.lastElementChild!.remove();
	$('.runs summary')!.replaceChildren(...row.cloneNode(true).childNodes);
	$('.runs')!.hidden = false;
}

async function run(tool: Tool) {
	const start = performance.now();
	try {
		record(tool.name, await tool.run(), performance.now() - start);
	} catch (error) {
		if (!(error instanceof Interrupted)) console.error(error);
		agent.grip(false);
	}
}

/* ---------- its day ---------- */

const remarks = [
	[1, 'got it'],
	[4, 'I had that where I wanted it'],
	[8, 'you enjoy this'],
	[14, 'I can do this all day'],
	[22, 'I don’t even get tired'],
] as const;

const rest = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function live() {
	let moved = performance.now();
	let said = 0;
	let hinted = false;
	for (;;) {
		await rest(calm ? 150 : 50);
		if (leading || document.hidden) continue;
		const job = queue.shift();
		if (job) {
			await run(job);
			moved = performance.now();
			continue;
		}
		if (!visitor.holding && table.letters.some((l) => l.stray)) {
			await rest(calm ? 600 : 220);
			const remark = remarks.findLast(([n]) => visitor.mess >= n);
			if (remark && visitor.mess > said) agent.say(remark[1], 1900);
			said = visitor.mess;
			if (!leading) await run(tidyTool);
			if (!hinted && !visitor.mess && table.letters.every((l) => !l.hand && !l.rest)) {
				hinted = true;
				agent.say('now don’t touch anything', 3200);
			}
			moved = performance.now();
			continue;
		}
		if (calm) continue;
		// Nothing to do: keep out of the visitor's way, and fidget.
		const close = Math.hypot(visitor.x - agent.x, visitor.y - agent.y) < 90;
		if (!close && performance.now() - moved < 3800) continue;
		const away = Math.atan2(agent.y - visitor.y, agent.x - visitor.x) + random(-0.6, 0.6);
		const spot = close
			? { x: agent.x + Math.cos(away) * 190, y: agent.y + Math.sin(away) * 150 }
			: { x: random(innerWidth * 0.55, innerWidth * 0.92), y: random(innerHeight * 0.55, innerHeight * 0.8) };
		const goal = { x: clamp(spot.x, 30, innerWidth - 90), y: clamp(spot.y, 30, innerHeight - 110) };
		await agent.go(() => goal, close ? 1.5 : 0.6).catch(() => {});
		moved = performance.now() - random(0, 1500);
	}
}

export function drawAgent() {
	const node = el();
	node.style.transform = `translate(${agent.x.toFixed(1)}px, ${agent.y.toFixed(1)}px)`;
	node.classList.toggle('flip', agent.x > innerWidth - 190);
}

// If the visitor scrolls, they want to look at something else.
for (const type of ['wheel', 'touchmove'] as const) {
	addEventListener(type, () => !leading && queue.length === 0 && scrolling(), { passive: true });
}
function scrolling() {
	if ($$('.held').length === 0) agent.interrupt();
}
