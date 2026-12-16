// The table: loose letters (and the Socialic post) that can be picked up,
// thrown and knocked about. Positions are in page pixels; hands are in screen
// pixels, the way a cursor is.

export interface Point {
	x: number;
	y: number;
}
export type Hand = 'visitor' | 'agent' | null;

export const $ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s);
export const $$ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => [
	...root.querySelectorAll<T>(s),
];
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const random = (a: number, b: number) => a + Math.random() * (b - a);
export const pick = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The middle of an element, on screen. */
export const centre = (el: Element): Point => {
	const box = el.getBoundingClientRect();
	return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
};

export class Loose {
	// Where it belongs on the page, and how far from there it is now.
	home: Point = { x: 0, y: 0 };
	x = 0;
	y = 0;
	turn = 0;
	vx = 0;
	vy = 0;
	spin = 0;
	radius = 20;
	hand: Hand = null;
	/** Set while it eases into its resting place. */
	rest: Point | null = null;
	private grip: Point = { x: 0, y: 0 };

	constructor(
		public el: HTMLElement,
		public letter = true,
	) {}

	get at(): Point {
		return { x: this.home.x + this.x, y: this.home.y + this.y };
	}
	get screen(): Point {
		return { x: this.at.x - scrollX, y: this.at.y - scrollY };
	}
	get homeOnScreen(): Point {
		return { x: this.home.x - scrollX, y: this.home.y - scrollY };
	}
	/** Out of place, and lying still where it can be fetched. */
	get stray() {
		return (
			!this.hand &&
			!this.rest &&
			(Math.hypot(this.x, this.y) > 2 || Math.abs(this.turn) > 1.5) &&
			Math.hypot(this.vx, this.vy) < 25 &&
			[this.screen, this.homeOnScreen].every((p) => p.y > 10 && p.y < innerHeight - 50)
		);
	}
	measure() {
		this.el.style.transform = 'none';
		const box = this.el.getBoundingClientRect();
		this.home = { x: box.left + box.width / 2 + scrollX, y: box.top + box.height / 2 + scrollY };
		this.radius = this.letter ? Math.min(box.width, box.height * 0.62) * 0.5 : 20;
		this.draw();
	}
	draw() {
		const moved = this.x || this.y || this.turn;
		this.el.style.transform = moved
			? `translate(${this.x.toFixed(1)}px, ${this.y.toFixed(1)}px) rotate(${this.turn.toFixed(2)}deg)`
			: 'none';
	}
	take(hand: Hand, at: Point) {
		this.hand = hand;
		this.rest = null;
		this.grip = { x: this.screen.x - at.x, y: this.screen.y - at.y };
		this.vx = this.vy = this.spin = 0;
		this.el.classList.add('held');
	}
	get gripOffset() {
		return this.grip;
	}
	drop() {
		this.hand = null;
		this.el.classList.remove('held');
	}
	settle(rest: Point = { x: 0, y: 0 }) {
		this.vx = this.vy = this.spin = 0;
		// Unwind whole turns, so it never spins back round on the spot.
		this.turn = ((((this.turn + 180) % 360) + 360) % 360) - 180;
		this.rest = rest;
	}

	step(dt: number, hands: Record<'visitor' | 'agent', Point>, table: DOMRect) {
		if (this.hand) this.follow(hands[this.hand], dt);
		else if (this.rest) this.easeHome(dt);
		else if (this.vx || this.vy || this.spin) this.slide(dt, table);
		else return;
		this.draw();
	}
	/** Follow whoever is holding it, swinging a little behind. */
	private follow(hand: Point, dt: number) {
		const before = this.at;
		const k = 1 - Math.exp(-26 * dt);
		this.x += (hand.x + scrollX + this.grip.x - this.home.x - this.x) * k;
		this.y += (hand.y + scrollY + this.grip.y - this.home.y - this.y) * k;
		this.vx += ((this.at.x - before.x) / dt - this.vx) * 0.35;
		this.vy += ((this.at.y - before.y) / dt - this.vy) * 0.35;
		this.turn += (clamp(this.vx * 0.016, -22, 22) - this.turn) * (1 - Math.exp(-9 * dt));
	}
	private easeHome(dt: number) {
		const rest = this.rest!;
		const k = 1 - Math.exp(-18 * dt);
		this.x += (rest.x - this.x) * k;
		this.y += (rest.y - this.y) * k;
		this.turn -= this.turn * k;
		if (Math.hypot(rest.x - this.x, rest.y - this.y) > 0.2 || Math.abs(this.turn) > 0.2) return;
		Object.assign(this, { x: rest.x, y: rest.y, turn: 0, rest: null });
	}
	/** Slide across the table and bounce off its edges. */
	private slide(dt: number, table: DOMRect) {
		this.x += this.vx * dt;
		this.y += this.vy * dt;
		this.turn += this.spin * dt;
		const drag = Math.exp(-2.6 * dt);
		this.vx *= drag;
		this.vy *= drag;
		this.spin *= drag;
		if (Math.hypot(this.vx, this.vy) < 3) this.vx = this.vy = this.spin = 0;
		const { x, y } = this.at;
		const r = this.radius;
		const left = table.left + scrollX + r;
		const right = table.right + scrollX - r;
		const top = table.top + scrollY + r;
		const bottom = table.bottom + scrollY - r;
		if (x < left || x > right) {
			this.x = clamp(x, left, right) - this.home.x;
			this.vx *= -0.55;
			this.spin *= -0.6;
		}
		if (y < top || y > bottom) {
			this.y = clamp(y, top, bottom) - this.home.y;
			this.vy *= -0.55;
			this.spin *= -0.6;
		}
	}
}

/** A thrown letter knocks the others about. */
export function collide(letters: Loose[]) {
	for (const a of letters) {
		if (Math.hypot(a.vx, a.vy) < 60 || a.hand === 'agent') continue;
		for (const b of letters) {
			if (a === b || b.hand === 'agent') continue;
			const dx = b.at.x - a.at.x;
			const dy = b.at.y - a.at.y;
			const d = Math.hypot(dx, dy) || 1;
			if (d > (a.radius + b.radius) * 0.9) continue;
			const nx = dx / d;
			const ny = dy / d;
			const push = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
			if (push <= 40) continue;
			for (const [item, way] of [
				[a, -1],
				[b, 1],
			] as const) {
				if (item.hand) continue;
				item.rest = null;
				item.vx += way * push * nx * 0.75;
				item.vy += way * push * ny * 0.75;
				item.spin += random(-0.6, 0.6) * push;
			}
		}
	}
}

export function scatter(letters: Loose[], force: number) {
	for (const letter of letters) {
		if (letter.hand) continue;
		const angle = random(0, Math.PI * 2);
		const speed = random(force * 0.5, force * 1.5);
		letter.rest = null;
		letter.vx = Math.cos(angle) * speed;
		letter.vy = Math.sin(angle) * speed;
		letter.spin = random(-400, 400);
	}
}
