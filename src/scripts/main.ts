// Sets up each page, and runs the one loop that moves everything.
import { agent, drawAgent, live, type Tool } from './agent';
import { home } from './home';
import { letterJob, listJobs, markJob, nextJob, shortVersion, timelineJob, waitJob } from './jobs';
import { Cutout } from './portrait';
import { $, $$, calm, clamp, collide, Loose, pick, random, scatter } from './world';

const { visitor } = agent;
let page = new AbortController();
let letters: Loose[] = [];
let front: ReturnType<typeof home> | null = null;
let holding: Loose | null = null;
let portraits: Cutout[] = [];

/* ---------- the visitor's hand ---------- */

function hold(item: Loose) {
	item.el.addEventListener('pointerdown', (event) => {
		if (event.button) return;
		event.preventDefault();
		Object.assign(visitor, { x: event.clientX, y: event.clientY, holding: true });
		if (item.hand === 'agent') agent.robbed();
		holding = item;
		item.take('visitor', visitor);
	});
}
function release() {
	const item = holding;
	if (!item) return;
	holding = null;
	visitor.holding = false;
	item.drop();
	if (item === front?.post) return front.land();
	item.spin = clamp(item.vx * 0.35, -500, 500);
	visitor.mess++;
}
addEventListener('pointermove', (event) => Object.assign(visitor, { x: event.clientX, y: event.clientY, moved: performance.now() }), {
	passive: true,
});
addEventListener('pointerup', release);
addEventListener('pointercancel', release);

/* ---------- pages ---------- */

let visits = 0;

async function open() {
	page = new AbortController();
	const { signal } = page;
	await document.fonts.ready;
	if (signal.aborted) return;

	letters = $$('.loose i').map((el) => new Loose(el));
	letters.forEach((letter) => letter.measure());
	front = $('.stage') ? home(letters, signal) : null;
	[...letters, ...(front ? [front.post] : [])].forEach(hold);

	const project = $('[data-project]')?.dataset.project;
	if (project) sessionStorage.setItem('last-project', project);

	const tools: Tool[] = front
		? front.tools
		: [
				...($('.rows') ? listJobs() : []),
				...waitJob(),
				...markJob(),
				...shortVersion(project ? '.prose p' : '.role .summary'),
				...timelineJob(),
				...nextJob(),
			];
	// Double-click a title to knock the whole thing over.
	$('.loose')?.addEventListener('dblclick', () => scatter(letters, 900));

	const mail = letterJob(signal);
	portraits = $$('.cutout').map((el) => new Cutout(el, signal));
	agent.setTable({ letters, tools: [...tools, ...mail] });
	// Sent here from another page to start a message.
	if ($('.letter') && sessionStorage.getItem('start-email')) {
		sessionStorage.removeItem('start-email');
		agent.give(mail[0]);
	}
	timeline(signal);

	if (front && !visits) front.deal();
	else if (letters.length && !calm) {
		// Every other page arrives with one letter not quite right.
		const letter = pick(letters);
		Object.assign(letter, { x: random(-30, 30), y: random(18, 60), turn: pick([-1, 1]) * random(20, 60) });
		letter.draw();
	}
	// The sheet brought only the title across. The rest fades in around it.
	if (visits && !calm) {
		for (const el of $$('main > :not(.top, .stage), .stage > .thing')) {
			el.animate([{ opacity: 0 }, {}], { duration: 350, easing: 'ease-out' });
		}
	}
	visits++;

	addEventListener(
		'resize',
		() => {
			letters.forEach((letter) => letter.measure());
			front?.place();
		},
		{ signal },
	);
	document.documentElement.classList.add('ready');
	agent.arrived();
}

/** A date line follows the cursor along the Gantt chart. */
function timeline(signal: AbortSignal) {
	const chart = $('.chart');
	const line = chart && $('.scrub', chart);
	if (!chart || !line) return;
	const last = Number(chart.dataset.last);
	const span = Number(chart.dataset.span);
	const month = new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric' });
	const seen = new IntersectionObserver(
		([entry]) => entry.isIntersecting && chart.classList.add('drawn'),
		{ threshold: 0.3 },
	);
	seen.observe(chart);
	signal.addEventListener('abort', () => seen.disconnect());
	chart.addEventListener('pointermove', (event) => {
		const box = chart.getBoundingClientRect();
		const x = clamp(event.clientX - box.left, 0, box.width);
		// The newest year is on the left.
		const year = Math.min(last - (x / box.width) * span, last - 0.01);
		line.style.translate = `${x}px 0`;
		line.classList.add('on');
		line.classList.toggle('flip', x > box.width - 110);
		$('span', line)!.textContent = month.format(new Date(Math.floor(year), Math.floor((year % 1) * 12)));
	});
	chart.addEventListener('pointerleave', () => line.classList.remove('on'));
}

/** The colour of a page, known before the page itself is. */
const paperOf = ({ pathname }: URL) =>
	/^\/projects\/./.test(pathname)
		? 'detail'
		: pathname.startsWith('/projects')
			? 'projects'
			: pathname.startsWith('/about')
				? 'card'
				: pathname.startsWith('/contact')
					? 'contact'
					: 'home';

document.addEventListener('astro:before-preparation', (event) => {
	const load = event.loader;
	event.loader = async () => {
		holding = null;
		visitor.holding = false;
		// Answer the click straight away, and load the page meanwhile.
		const pulled = agent.pull(paperOf(event.to), event.direction === 'back').catch(() => {
			// Another link was clicked halfway across. That one takes over.
		});
		const slow = setTimeout(() => agent.say('one second', 20_000), 900);
		await load().finally(() => clearTimeout(slow));
		if (event.defaultPrevented || event.signal.aborted) return;
		agent.show($('.top, .name', event.newDocument.body)?.cloneNode(true));
		await pulled;
	};
});
document.addEventListener('astro:before-swap', (event) => {
	// The agent has already made the change of page. Skip the browser's version.
	event.viewTransition.ready.catch(() => {});
	event.viewTransition.skipTransition();
	page.abort();
	letters = [];
	portraits = [];
	front = null;
});
document.addEventListener('astro:page-load', () => void open());

/* ---------- clocks ---------- */

const tick = () => {
	for (const clock of $$('time[data-zone]')) {
		clock.textContent = new Intl.DateTimeFormat('en-GB', {
			timeZone: clock.dataset.zone,
			hour: '2-digit',
			minute: '2-digit',
		}).format(new Date());
	}
};
document.addEventListener('astro:page-load', tick);
setInterval(tick, 10_000);

/* ---------- frame loop ---------- */

let last = performance.now();
function frame(now: number) {
	const dt = clamp((now - last) / 1000, 0.001, 0.032);
	last = now;
	const table = $('[data-table]')?.getBoundingClientRect();
	if (table) {
		const hands = { visitor, agent };
		for (const letter of letters) letter.step(dt, hands, table);
		front?.post.step(dt, hands, table);
		collide(letters);
		front?.hover();
	}
	for (const portrait of portraits) {
		portrait.step(dt);
		letters.forEach((letter) => portrait.bump(letter));
	}
	drawAgent();
	requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
void live();
