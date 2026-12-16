// The home page: three small working pieces of real projects.
import { agent, type Tool } from './agent';
import { $, $$, calm, centre, clamp, Loose, random, type Point } from './world';

export function home(letters: Loose[], signal: AbortSignal) {
	/* ---------- Socialic: the week ---------- */

	const days = $$('.day');
	const sent = $$('.sent span');
	const post = new Loose($('.post')!, false);
	let day = 1;
	let sending = 0;

	const spotFor = (i: number): Point => {
		const spot = centre(days[i]);
		return { x: spot.x, y: spot.y + 11 };
	};
	const restFor = (i: number): Point => {
		const spot = spotFor(i);
		return { x: spot.x + scrollX - post.home.x, y: spot.y + scrollY - post.home.y };
	};
	const dayAt = (x: number) =>
		days.reduce((best, el, i) => (Math.abs(centre(el).x - x) < Math.abs(centre(days[best]).x - x) ? i : best), 0);

	function land() {
		day = dayAt(post.screen.x);
		post.settle(restFor(day));
		days.forEach((el) => el.classList.remove('over'));
		clearInterval(sending);
		sent.forEach((el) => el.classList.remove('on'));
		let i = 0;
		sending = window.setInterval(() => {
			sent[i++]?.classList.add('on');
			if (i >= sent.length) clearInterval(sending);
		}, 110);
	}
	const place = () => {
		post.measure();
		Object.assign(post, restFor(day));
		post.draw();
	};
	place();

	/* ---------- VertexT: the plot ---------- */

	const svg = $<SVGSVGElement>('.land svg')!;
	const polygon = $<SVGPolygonElement>('.land polygon')!;
	const corners = $$<SVGRectElement>('.corner');
	const reading = $('.land output')!;
	const fresh = (): Point[] => [
		{ x: 34, y: 28 },
		{ x: 214, y: 14 },
		{ x: 236, y: 132 },
		{ x: 58, y: 148 },
	];
	let plot = fresh();
	const GOAL = 20;
	const PERCH = 820; // drawing units to one perch
	const METRE = Math.sqrt(PERCH / 25.293); // and to one metre
	const sides = $$<SVGTextElement>('.land text');
	const areaOf = (points: Point[]) =>
		Math.abs(
			points.reduce((sum, p, i) => {
				const q = points[(i + 1) % points.length];
				return sum + p.x * q.y - q.x * p.y;
			}, 0) / 2,
		) / PERCH;
	const inside = (p: Point) => p.x > 8 && p.x < 252 && p.y > 8 && p.y < 162;

	function drawPlot() {
		polygon.setAttribute('points', plot.map((p) => `${p.x},${p.y}`).join(' '));
		corners.forEach((el, i) => {
			el.setAttribute('x', String(plot[i].x - 7.5));
			el.setAttribute('y', String(plot[i].y - 7.5));
		});
		// Each side's length, just inside the line and never upside down.
		const middle = { x: plot.reduce((sum, p) => sum + p.x, 0) / 4, y: plot.reduce((sum, p) => sum + p.y, 0) / 4 };
		sides.forEach((el, i) => {
			const p = plot[i];
			const q = plot[(i + 1) % 4];
			const length = Math.hypot(q.x - p.x, q.y - p.y) || 1;
			const normal = { x: (p.y - q.y) / length, y: (q.x - p.x) / length };
			const at = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
			const inward = (middle.x - at.x) * normal.x + (middle.y - at.y) * normal.y > 0 ? 12 : -12;
			let turn = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
			if (Math.abs(turn) > 90) turn -= 180 * Math.sign(turn);
			el.setAttribute('transform', `translate(${at.x + normal.x * inward} ${at.y + normal.y * inward}) rotate(${turn})`);
			el.textContent = length > 45 ? `${(length / METRE).toFixed(1)} m` : '';
		});
		reading.textContent = `${areaOf(plot).toFixed(1)} perches`;
	}
	const scale = () => svg.getBoundingClientRect().width / 260;
	const fromPlot = (p: Point): Point => {
		const box = svg.getBoundingClientRect();
		return { x: p.x * scale() + box.left, y: p.y * scale() + box.top };
	};
	const moveCorner = (i: number, p: Point) => {
		plot[i] = { x: clamp(p.x, 8, 252), y: clamp(p.y, 8, 162) };
		drawPlot();
	};
	corners.forEach((el, i) => {
		let held = false;
		el.addEventListener('pointerdown', (event) => {
			held = true;
			el.setPointerCapture(event.pointerId);
			agent.interrupt();
		});
		el.addEventListener('pointermove', (event) => {
			if (!held) return;
			const box = svg.getBoundingClientRect();
			moveCorner(i, { x: (event.clientX - box.left) / scale(), y: (event.clientY - box.top) / scale() });
		});
		for (const end of ['pointerup', 'pointercancel'] as const) el.addEventListener(end, () => (held = false));
	});
	drawPlot();

	/** The shortest way to pull one corner so the plot comes to GOAL exactly. */
	function solve() {
		// Area changes in a straight line as one corner moves along a ray from the
		// middle, so the right spot can be worked out from a single step.
		const now = areaOf(plot);
		return plot
			.flatMap((p, i) => {
				const at = (k: number) => ({ x: p.x + (p.x - 130) * k, y: p.y + (p.y - 85) * k });
				const rate = areaOf(plot.map((q, j) => (j === i ? at(0.1) : q))) - now;
				const k = ((GOAL - now) / rate) * 0.1;
				return Number.isFinite(k) && k > -0.9 && inside(at(k)) ? [{ i, k, at }] : [];
			})
			.sort((a, b) => Math.abs(a.k) - Math.abs(b.k))[0];
	}

	/* ---------- Climate Learning Platform: the lessons ---------- */

	const lessons = $$<HTMLButtonElement>('.lms button');
	const done = (el: HTMLElement) => el.getAttribute('aria-pressed') === 'true';
	// They open one after another, so undoing one undoes those after it.
	const tick = (el: HTMLButtonElement, value = !done(el)) => {
		const at = lessons.indexOf(el);
		if (value && lessons.slice(0, at).some((lesson) => !done(lesson))) return agent.say('in order, please');
		lessons.forEach((lesson, i) => {
			if (i === at || (i > at && !value)) lesson.setAttribute('aria-pressed', String(value));
		});
		lessons.forEach((lesson, i) => lesson.setAttribute('aria-disabled', String(i > 0 && !done(lessons[i - 1]))));
		$('.certificate')!.textContent = lessons.every(done) ? 'Certificate' : '';
		$('.progress i')!.style.transform = `scaleX(${lessons.filter(done).length / lessons.length})`;
	};
	lessons.forEach((el) => el.addEventListener('click', () => tick(el)));
	const tickbox = (el: HTMLElement) => () => {
		const box = el.getBoundingClientRect();
		return { x: box.left + 12, y: box.top + box.height / 2 };
	};

	/* ---------- jobs ---------- */

	const tools: Tool[] = [
		{
			name: 'schedule_post',
			label: 'schedule a post',
			async run() {
				const next = (day + 1 + Math.floor(Math.random() * 6)) % 7;
				const name = days[next].textContent!.trim();
				await agent.bring($('.week')!);
				agent.say(`${name} looks good`);
				await agent.carry(post, () => spotFor(next));
				land();
				return name;
			},
		},
		{
			name: 'set_area',
			label: 'make the plot 20 perches',
			async run() {
				await agent.bring($('.land')!);
				if (Math.abs(areaOf(plot) - GOAL) < 0.04) {
					agent.say('it’s 20 already. I’ll stretch it and go again', 2200);
					plot = fresh();
					drawPlot();
					await agent.pause(700);
				}
				let way = solve();
				if (!way) {
					agent.say('too bent. starting over');
					plot = fresh();
					drawPlot();
					way = solve();
				}
				const { i, k, at } = way;
				await agent.go(() => fromPlot(plot[i]));
				agent.grip(true);
				// Past it, back, and there: how anyone sets a number by hand.
				let now = 0;
				for (const [stop, hurry] of [
					[k * 1.25, 0.8],
					[k * 0.93, 0.9],
					[k, 0.7],
				]) {
					const start = now;
					await agent.go(() => fromPlot(at(stop)), hurry, (e) => moveCorner(i, at(start + (stop - start) * e)));
					now = stop;
					await agent.pause(110);
				}
				agent.grip(false);
				const result = `${areaOf(plot).toFixed(1)} perches`;
				agent.say(`${result}, done`);
				return result;
			},
		},
		{
			name: 'complete_lesson',
			label: 'finish a lesson',
			async run() {
				await agent.bring($('.lms')!);
				if (lessons.every(done)) {
					agent.say('all passed. again?');
					for (const el of [...lessons].reverse()) {
						await agent.go(tickbox(el), 1.6);
						tick(el, false);
					}
				}
				const next = lessons.find((el) => !done(el))!;
				await agent.go(tickbox(next));
				agent.grip(true);
				await agent.pause(90);
				tick(next, true);
				agent.grip(false);
				if (lessons.every(done)) agent.say('that’s a certificate');
				return next.textContent!.trim();
			},
		},
		{
			name: 'open_page',
			label: 'show me your projects',
			async run() {
				agent.say('this way');
				await agent.press($('.bar a[href="/projects"]')!);
				return 'projects';
			},
		},
	];

	// The first name looks after itself: its letters jump up as the portrait
	// does, and hop again when the cursor runs over them.
	const first = letters.filter((l) => l.el.parentElement!.nextElementSibling);
	const hop = (letter: Loose, frames: Keyframe[], duration: number, delay = 0) =>
		letter.el.animate(frames, { duration, delay, easing: 'cubic-bezier(.3, .7, .4, 1)', fill: 'backwards' });
	if (!calm) {
		for (const letter of first) {
			let hopping: Animation | undefined;
			letter.el.addEventListener('pointerenter', (event) => {
				const loose = letter.hand || letter.x || letter.y || letter.rest;
				if (event.pointerType === 'touch' || loose || hopping?.playState === 'running') return;
				hopping = hop(letter, [{}, { translate: '0 -0.16em', rotate: '-5deg' }, { translate: '0 0.02em' }, {}], 420);
			});
		}
	}

	// The last name starts in pieces. Putting it together is the agent's first
	// job, and the first thing a visitor sees. Dealt over a loose grid around
	// where it belongs, so every letter can be seen and none is far to fetch.
	const deal = () => {
		first.forEach((letter, i) =>
			hop(
				letter,
				[
					{ translate: '0 0.9em', rotate: '14deg', opacity: 0 },
					{ opacity: 1, offset: 0.25 },
					{ translate: '0 -0.2em', rotate: '-4deg', offset: 0.6 },
					{ translate: '0 0.03em', offset: 0.85 },
					{},
				],
				480,
				120 + i * 55,
			),
		);
		const last = letters.filter((l) => !first.includes(l));
		const box = $('.stage')!.getBoundingClientRect();
		const phone = box.width < 760;
		const width = box.width * (phone ? 0.84 : 0.56);
		const tall = last[0].el.offsetHeight;
		const top = last[0].homeOnScreen.y - tall * 0.15;
		const across = Math.ceil(last.length / 2);
		const spots = last.map((_, i) => i).sort(() => Math.random() - 0.5);
		last.forEach((letter, i) => {
			const column = (spots[i] % across) + 0.3 + Math.random() * 0.4;
			const row = Math.floor(spots[i] / across) + Math.random() * 0.3;
			letter.x = box.left + box.width * (phone ? 0.08 : 0.03) + (width * column) / across - letter.homeOnScreen.x;
			letter.y = top + tall * 0.95 * row - letter.homeOnScreen.y;
			letter.turn = random(35, 150) * (Math.random() < 0.5 ? -1 : 1);
			letter.draw();
		});
		agent.say('oh no', 900);
	};

	signal.addEventListener('abort', () => clearInterval(sending));
	return {
		tools,
		post,
		land,
		place,
		deal: calm ? () => {} : deal,
		hover() {
			if (!post.hand) return;
			const over = dayAt(post.screen.x);
			days.forEach((el, i) => el.classList.toggle('over', i === over));
		},
	};
}
