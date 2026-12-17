// Jobs for the pages with something to read.
import { agent, type Tool } from './agent';
import { $, $$, calm, clamp, pick } from './world';

/* ---------- project list ---------- */

async function reorder(rows: HTMLElement[]) {
	const list = $('.rows')!;
	let moves = 0;
	for (let i = 0; i < rows.length; i++) {
		const row = rows[i];
		const there = list.children[i] as HTMLElement;
		if (there === row) continue;
		await agent.bring(row);
		await agent.go(() => {
			const box = row.getBoundingClientRect();
			return { x: box.left + 34, y: box.top + 40 };
		}, 1.7);
		agent.grip(true);
		row.classList.add('held');
		const by = there.offsetTop - row.offsetTop;
		const start = row.getBoundingClientRect().top + scrollY;
		try {
			await agent.go(
				() => ({ x: agent.x, y: start + by + 40 - scrollY }),
				1.5,
				(e) => (row.style.transform = `translateY(${by * e}px) rotate(${Math.sin(e * Math.PI) * -1.2}deg)`),
			);
		} finally {
			row.classList.remove('held');
			row.style.transform = '';
			agent.grip(false);
		}
		// Everyone else shuffles down to make room.
		const before = new Map([...list.children].map((el) => [el, el.getBoundingClientRect().top]));
		list.insertBefore(row, there);
		for (const [el, top] of before) {
			const shift = top - el.getBoundingClientRect().top;
			if (el === row || !shift || calm) continue;
			el.animate([{ transform: `translateY(${shift}px)` }, {}], {
				duration: 320,
				easing: 'cubic-bezier(.2, .8, .2, 1)',
			});
		}
		moves++;
	}
	if (!moves) agent.say('they already are');
	return `${moves} moved`;
}

export function listJobs(): Tool[] {
	const rows = $$('.rows > li');
	const title = (row: HTMLElement) => $('h2', row)!.textContent!.trim();
	const ai = rows.filter((row) => 'ai' in row.dataset).length;
	const jobs: Tool[] = [
		{
			name: 'sort_projects',
			label: 'put the AI work first',
			run: () => {
				const now = $$('.rows > li');
				return reorder([...now.filter((row) => 'ai' in row.dataset), ...now.filter((row) => !('ai' in row.dataset))]);
			},
		},
		{
			name: 'sort_projects',
			label: 'sort them A to Z',
			run: () => reorder([...rows].sort((a, b) => title(a).localeCompare(title(b)))),
		},
		{
			name: 'open_project',
			label: 'pick one for me',
			async run() {
				const open = $$('.rows > li').filter((row) => $('h2 a', row));
				const looked = [...open].sort(() => Math.random() - 0.5).slice(0, 3);
				for (const [i, row] of looked.entries()) {
					const link = $('h2 a', row)!;
					if (i === looked.length - 1) {
						agent.say('this one');
						const name = title(row);
						await agent.press(link, 0.3);
						return name;
					}
					await agent.bring(row);
					await agent.go(() => {
						const box = link.getBoundingClientRect();
						return { x: box.left + box.width * 0.4, y: box.top + box.height * 0.6 };
					});
					agent.say(pick(['hmm', 'good one', 'maybe']), 700);
					await agent.pause(480);
				}
				return 'none';
			},
		},
	];
	// No point in offering to sort by AI work if none, or all, of it is.
	return ai && ai < rows.length ? jobs : jobs.slice(1);
}

/* ---------- reading: marks the sentences that matter ---------- */

/** Wrap an element's first sentence in a <mark>, ready to be drawn on. */
function firstSentence(el: HTMLElement) {
	const found = $('mark', el);
	if (found) return found;
	const text = el.firstChild;
	if (text?.nodeType !== Node.TEXT_NODE) return null;
	const end = text.textContent!.match(/^.+?[.!?](?=\s|$)/s)?.[0].length ?? text.textContent!.length;
	const range = document.createRange();
	range.setStart(text, 0);
	range.setEnd(text, end);
	const mark = document.createElement('mark');
	range.surroundContents(mark);
	return mark;
}

export function shortVersion(selector: string): Tool[] {
	if (!$(selector)) return [];
	return [
		{
			name: 'summarise_page',
			label: 'give me the short version',
			async run() {
				const all = $$(selector).slice(0, 5);
				let count = 0;
				for (const el of all) {
					const mark = firstSentence(el);
					if (!mark) continue;
					mark.style.setProperty('--drawn', '0%');
					await agent.bring(el);
					const lines = () => [...mark.getClientRects()];
					const total = lines().reduce((sum, line) => sum + line.width, 0);
					const first = lines()[0];
					await agent.go(() => ({ x: lines()[0].left, y: lines()[0].top + first.height * 0.7 }), 1.4);
					agent.grip(true);
					let drawn = 0;
					for (let i = 0; i < lines().length; i++) {
						const line = () => lines()[i] ?? first;
						if (i) await agent.go(() => ({ x: line().left, y: line().top + line().height * 0.7 }), 3);
						const from = drawn;
						await agent.go(() => ({ x: line().right, y: line().top + line().height * 0.7 }), 1.1, (e) =>
							mark.style.setProperty('--drawn', `${((from + line().width * e) / total) * 100}%`),
						);
						drawn += line().width;
					}
					agent.grip(false);
					count++;
				}
				agent.say('that’s the gist');
				return `${count} sentences`;
			},
		},
	];
}

/** Plays the waiting times at the speed they really were. */
export function waitJob(): Tool[] {
	const waits = $$('.wait');
	if (!waits.length) return [];
	const longest = Math.max(...waits.map((el) => Number(el.dataset.seconds)));
	return [
		{
			name: 'replay_waits',
			label: 'replay it in real time',
			async run() {
				await agent.bring($('.waits')!);
				const bar = (el: HTMLElement) => $('i', el)!;
				const slowest = waits.find((el) => Number(el.dataset.seconds) === longest)!;
				// Grow each bar in the time the wait took.
				const runs = waits.map((el) =>
					bar(el).animate([{ transform: 'scaleX(0)' }, {}], {
						duration: calm ? 0 : Number(el.dataset.seconds) * 1000,
						delay: calm ? 0 : 700,
						fill: 'backwards',
					}),
				);
				try {
					agent.say('this is how it was', 2600);
					// Stay with the slowest one to the end, just under its tip.
					const tip = () => {
						const box = bar(slowest).getBoundingClientRect();
						return { x: Math.max(box.left + 6, box.right), y: box.bottom - 3 };
					};
					await agent.go(tip);
					const until = performance.now() + (calm ? 0 : longest * 1000);
					let sighed = false;
					while (performance.now() < until && runs.some((run) => run.playState !== 'finished')) {
						await agent.pause(16);
						Object.assign(agent, tip());
						if (!sighed && until - performance.now() < longest * 450) {
							sighed = true;
							agent.say('still waiting', 1800);
						}
					}
					agent.say('glad that’s over', 2000);
					return `${longest}s at its worst`;
				} finally {
					runs.forEach((run) => run.cancel());
				}
			},
		},
	];
}

/** Ticks off the questions that only pass now. */
export function markJob(): Tool[] {
	const row = $('.marks.again');
	if (!row) return [];
	const boxes = $$('.boxes i', row);
	const count = $('.count b', row)!;
	const passed = boxes.filter((box) => box.classList.contains('on')).length;
	const before = Number(row.dataset.before);
	if (passed <= before) return [];
	const show = (n: number) => {
		boxes.forEach((box, i) => box.classList.toggle('on', i < n));
		count.textContent = String(n);
	};
	return [
		{
			name: 'mark_answers',
			label: 'mark it again',
			async run() {
				await agent.bring(row);
				try {
					show(before);
					agent.say('these used to fail', 1500);
					await agent.pause(700);
					for (let n = before; n < passed; n++) {
						await agent.go(() => {
							const box = boxes[n].getBoundingClientRect();
							return { x: box.left + box.width * 0.55, y: box.top + box.height * 0.6 };
						}, 1.3);
						agent.grip(true);
						await agent.pause(70);
						show(n + 1);
						agent.grip(false);
					}
					return `${passed - before} more pass`;
				} finally {
					show(passed);
				}
			},
		},
	];
}

export function nextJob(): Tool[] {
	const link = $('.next a');
	if (!link) return [];
	return [
		{
			name: 'open_project',
			label: 'next project',
			async run() {
				const name = link.textContent!.trim();
				await agent.press(link);
				return name;
			},
		},
	];
}

export function timelineJob(): Tool[] {
	const bars = $$('.task, .milestone');
	if (!bars.length) return [];
	return [
		{
			name: 'read_timeline',
			label: 'read me the timeline',
			async run() {
				await agent.bring($('.chart')!);
				for (const bar of bars) {
					const strip = () => {
						const box = bar.getBoundingClientRect();
						return { left: box.left + 8, right: box.right - 8, y: box.bottom - 14 };
					};
					await agent.go(() => ({ x: strip().left, y: strip().y }), 1.2);
					agent.say(bar.dataset.say!, 2600);
					await agent.go(() => ({ x: strip().right, y: strip().y }), 0.42);
					await agent.pause(350);
				}
				return `${bars.length} entries`;
			},
		},
	];
}

/* ---------- contact ---------- */

/** Sends the letter, and has the agent take it away once it has really gone. */
function letterPost(form: HTMLFormElement, paper: HTMLTextAreaElement, signal: AbortSignal) {
	const button = $<HTMLButtonElement>('button', form)!;
	const problem = $('.problem', form)!;
	const note = $('.sent')!;
	const label = button.textContent!;
	const mailto = () =>
		`mailto:${form.dataset.to}?subject=${encodeURIComponent('Hello from your site')}&body=${encodeURIComponent(paper.value)}`;

	const reopen = () => {
		form.hidden = false;
		note.hidden = true;
	};

	const carryOff: Tool = {
		name: 'send_message',
		label: '',
		async run() {
			try {
				await agent.go(() => {
					const box = form.getBoundingClientRect();
					return { x: box.left + 30, y: clamp(box.top + 40, 60, innerHeight - 60) };
				}, 1.4);
				agent.grip(true);
				await agent.pause(120);
				const from = { x: agent.x, y: agent.y };
				const by = innerWidth - form.getBoundingClientRect().left + 60;
				form.style.transformOrigin = '30px 40px';
				await agent.go(
					() => ({ x: from.x + by, y: from.y - 50 }),
					1,
					(e) => (form.style.transform = `translate(${by * e}px, ${-50 * e}px) rotate(${5 * Math.sin((e * Math.PI) / 2)}deg)`),
				);
				return 'delivered';
			} finally {
				// However that went, the message has been sent.
				agent.grip(false);
				form.hidden = true;
				form.inert = false;
				form.style.transform = '';
				paper.value = '';
			}
		},
	};

	async function send() {
		const data = new FormData(form);
		const name = String(data.get('name')).trim();
		data.set('subject', `${name} wrote to you from your website`);
		form.inert = true;
		problem.textContent = '';
		button.textContent = 'Sending…';
		try {
			const reply = await fetch(form.action, {
				method: 'POST',
				body: data,
				headers: { Accept: 'application/json' },
				// Still goes if they leave the page straight away.
				keepalive: true,
				signal: AbortSignal.timeout(20000),
			});
			if (!reply.ok || !(await reply.json()).success) throw new Error(`Web3Forms said ${reply.status}`);
		} catch (error) {
			console.warn(error);
			form.inert = false;
			button.textContent = label;
			const link = document.createElement('a');
			link.href = mailto();
			link.textContent = 'send it from your email app';
			problem.replaceChildren('That didn’t go through. Your message is still here, so try again, or ', link, '.');
			button.focus();
			return;
		}
		button.textContent = label;
		if (!form.isConnected) return;
		$('p', note)!.textContent = `Thanks, ${name}. My reply will go to ${data.get('email')}.`;
		note.hidden = false;
		note.focus();
		agent.give(carryOff, true);
	}

	form.addEventListener(
		'submit',
		(event) => {
			event.preventDefault();
			agent.interrupt();
			if (form.method === 'post') send();
			else location.href = mailto();
		},
		{ signal },
	);
	$('button', note)!.addEventListener('click', () => {
		reopen();
		paper.focus();
	});
	return { reopen };
}

export function letterJob(signal: AbortSignal): Tool[] {
	const form = $<HTMLFormElement>('.letter');
	const paper = form && $<HTMLTextAreaElement>('textarea', form);
	// Anywhere else, the agent goes to the contact page first.
	if (!form || !paper) {
		return [
			{
				name: 'open_page',
				label: 'start a message',
				async run() {
					sessionStorage.setItem('start-email', 'yes');
					await agent.press($('.bar a[href="/contact"]')!);
					return 'contact';
				},
			},
		];
	}

	const post = letterPost(form, paper, signal);
	// If the visitor starts writing, it's their letter.
	for (const type of ['keydown', 'pointerdown']) form.addEventListener(type, () => agent.interrupt(), { signal });

	const copy = $('.copy')!;
	copy.addEventListener('click', async () => {
		try {
			await navigator.clipboard.writeText(copy.dataset.copy!);
			copy.textContent = 'Copied';
		} catch {
			copy.textContent = 'Couldn’t copy';
		}
		setTimeout(() => (copy.textContent = 'Copy'), 2000);
	});

	return [
		{
			name: 'draft_message',
			label: 'start a message',
			async run() {
				if (form.inert) return 'already sent one';
				post.reopen();
				await agent.bring(form);
				await agent.go(() => {
					const box = paper.getBoundingClientRect();
					return { x: box.left + 30, y: box.top + 40 };
				});
				if (paper.value.trim()) {
					agent.say('you’ve started already. it’s good');
					return 'left as is';
				}
				const seen = sessionStorage.getItem('last-project');
				const text = `Hi ${form.dataset.name},\n\n${seen ? `I was looking at ${seen} on your site and` : 'I had a look around your site and'} `;
				for (const char of text) {
					paper.value += char;
					await agent.pause(char === ',' || char === '\n' ? 130 : 24);
				}
				paper.focus({ preventScroll: true });
				agent.say('the rest is yours', 2400);
				return `${text.length} characters`;
			},
		},
		{
			name: 'copy_email',
			label: 'copy the address',
			async run() {
				await agent.press(copy);
				await agent.pause(150);
				return copy.textContent!.toLowerCase();
			},
		},
	];
}
