// The cut-out stands like a cardboard figure: it springs up, turns its head a
// little towards whoever is moving, and gives slightly when it's pushed.
import { agent } from './agent';
import { $, $$, calm, clamp, pick, type Loose } from './world';

class Spring {
	at = 0;
	speed = 0;
	constructor(
		private stiffness: number,
		private damping: number,
	) {}
	step(goal: number, dt: number) {
		this.speed += ((goal - this.at) * this.stiffness - this.speed * this.damping) * dt;
		this.at += this.speed * dt;
	}
}

let pokes = 0;

export class Cutout {
	private lean = new Spring(150, 13);
	private turn = new Spring(60, 15);
	private lift = new Spring(60, 15);
	private rise = new Spring(130, 14);
	private up = false;
	private held: { x: number; from: number } | null = null;
	private body: HTMLElement;
	private nods: HTMLElement[];

	constructor(
		private el: HTMLElement,
		signal: AbortSignal,
	) {
		this.body = $('.lean', el)!;
		this.nods = $$('.nod', el);
		if (calm) return;

		this.rise.at = 104;
		this.draw();
		// It comes up when it's scrolled to.
		const seen = new IntersectionObserver(([entry]) => (this.up ||= entry.isIntersecting), { threshold: 0.25 });
		seen.observe(el);
		signal.addEventListener('abort', () => seen.disconnect());

		el.addEventListener('pointerdown', (event) => {
			if (event.button) return;
			event.preventDefault();
			this.held = { x: event.clientX, from: this.lean.at };
			el.classList.add('held');
			agent.visitor.holding = true;
			// A tap alone is still a push, away from the finger.
			this.push((event.clientX < this.middle ? 1 : -1) * 20);
		});
		const release = () => {
			if (!this.held) return;
			this.held = null;
			el.classList.remove('held');
			agent.visitor.holding = false;
			if (pokes++ % 4 === 0) agent.say(pick(['careful, that’s the boss', 'he’s only cardboard', 'be nice to him']), 2200);
		};
		addEventListener('pointerup', release, { signal });
		addEventListener('pointercancel', release, { signal });
	}

	private get middle() {
		const box = this.el.getBoundingClientRect();
		return box.left + box.width * 0.46;
	}

	private push(speed: number) {
		this.lean.speed += speed;
		this.turn.speed += speed * 0.15;
	}

	/** A thrown letter bounces off it. */
	bump(letter: Loose) {
		if (calm || !this.up || letter.hand || letter.rest) return;
		const speed = Math.hypot(letter.vx, letter.vy);
		if (speed < 200) return;
		const box = this.el.getBoundingClientRect();
		// Near enough: a circle for the head, and one for the shoulders.
		for (const [x, y, r] of [
			[0.46, 0.32, 0.23],
			[0.5, 1, 0.42],
		]) {
			const dx = letter.screen.x - (box.left + box.width * x);
			const dy = letter.screen.y - (box.top + box.height * y);
			const d = Math.hypot(dx, dy) || 1;
			const into = -(letter.vx * dx + letter.vy * dy) / d;
			if (d > box.width * r + letter.radius * 0.6 || into < 120) continue;
			letter.vx += (dx / d) * into * 1.5;
			letter.vy += (dy / d) * into * 1.5;
			this.push(clamp((-dx / d) * into * 0.05, -45, 45));
			return;
		}
	}

	step(dt: number) {
		if (calm || !this.up) return;
		this.rise.step(0, dt);
		const box = this.el.getBoundingClientRect();
		if (box.bottom < -50 || box.top > innerHeight + 50) return;

		// Watch the letter being written, or the visitor, or else the agent.
		const { visitor } = agent;
		const writing = document.activeElement?.closest('.letter');
		const paper = writing?.getBoundingClientRect();
		const look = paper
			? { x: paper.left + paper.width * 0.4, y: paper.top + paper.height * 0.4 }
			: performance.now() - visitor.moved < 2500
				? visitor
				: agent;
		const dx = clamp((look.x - this.middle) / 600, -1, 1);
		const dy = clamp((look.y - (box.top + box.width * 0.35)) / 500, -1, 1);
		this.turn.step(dx, dt);
		this.lift.step(dy, dt);

		const pulled = this.held && this.held.from + ((visitor.x - this.held.x) / box.height) * 12;
		if (pulled === null) this.lean.step(0, dt);
		else {
			const before = this.lean.at;
			this.lean.at += (clamp(pulled, -3, 3) - before) * (1 - Math.exp(-18 * dt));
			this.lean.speed = (this.lean.at - before) / dt;
		}
		this.lean.at = clamp(this.lean.at, -3.5, 3.5);
		this.draw();
	}

	private draw() {
		const n = (value: number) => value.toFixed(2);
		this.body.style.transform = `translateY(${n(Math.max(this.rise.at, -2.2))}%) rotate(${n(this.lean.at)}deg)`;
		const turn = clamp(this.turn.at, -1.3, 1.3);
		for (const nod of this.nods) {
			nod.style.transform = `translate(${n(turn * 0.4)}%, ${n(this.lift.at * 0.3)}%) rotate(${n(turn * 1.3)}deg)`;
		}
	}
}
