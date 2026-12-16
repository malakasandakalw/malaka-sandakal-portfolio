// Adds the newer work (agents and MCP, the land survey app, the LMS) and the
// text that goes with it. Run: npm run drafts
// Everything is saved as a draft: nothing on the site changes until you have
// read it and pressed Publish. Drafts you already have are left alone.
import { randomUUID } from 'node:crypto';
import { getCliClient } from 'sanity/cli';

const client = getCliClient({ apiVersion: '2026-12-01', perspective: 'raw' });
const key = () => randomUUID().slice(0, 12);

type Fields = { [field: string]: any };

const blocks = (...parts: string[]) =>
	parts.map((part) => {
		const heading = part.startsWith('# ');
		return {
			_type: 'block',
			_key: key(),
			style: heading ? 'h2' : 'normal',
			markDefs: [],
			children: [{ _type: 'span', _key: key(), text: heading ? part.slice(2) : part, marks: [] }],
		};
	});
const link = (label: string, url: string) => ({ _type: 'link', _key: key(), label, url });
const slug = (current: string) => ({ _type: 'slug', current });

const created: Record<string, Fields> = {
	'project-socialic-agents': {
		_type: 'project',
		title: 'Socialic agents and MCP',
		slug: slug('socialic-agents'),
		summary: 'AI agents for Socialic, and an MCP server that lets people run their social media from an AI assistant.',
		featured: true,
		ai: true,
		order: 12,
		role: 'Agent and MCP development',
		tech: ['MCP', 'LangChain', 'LangGraph', 'LangSmith'],
		body: blocks(
			'Most of my recent work is on AI agents, and on the MCP server that opens Socialic to other people’s.',
			'# The MCP server',
			'Connect an AI assistant to Socialic and it can draft, schedule and publish posts for you, without opening the app.',
			'# The agents',
			'I develop the agents with LangChain, LangGraph and LangSmith. We also build agents that run locally, for our own internal work.',
		),
	},
	'project-land-survey-app': {
		_type: 'project',
		title: 'Land survey app',
		slug: slug('land-survey-app'),
		summary: 'A map-based app for surveyors in Sri Lanka, built to replace AutoCAD and the manual work around it.',
		featured: true,
		demo: 'plot',
		order: 14,
		role: 'Everything, from the code to the servers',
		tech: ['Docker', 'CI/CD'],
		body: blocks(
			'Surveyors in Sri Lanka use AutoCAD, with a lot of manual work around it. This app is built to bring both into one map.',
			'# All of it, end to end',
			'I did the development, set up CI/CD, packaged it with Docker and manage the servers it runs on.',
		),
	},
	'project-climate-finance-lms': {
		_type: 'project',
		title: 'Climate finance LMS',
		slug: slug('climate-finance-lms'),
		summary: 'A learning management system for an NGO that works on climate financing.',
		featured: true,
		demo: 'lessons',
		order: 16,
		role: 'Everything, from the code to the servers',
		tech: ['Docker', 'CI/CD'],
		body: blocks(
			'This is the learning platform of an NGO that works on climate financing.',
			'# All of it, end to end',
			'I did the development, set up CI/CD, packaged it with Docker and manage the servers it runs on.',
		),
	},
};

/** Changes to what is already there. Each gets the published version to start from. */
const add = (list: string[] = [], ...items: string[]) => [...list, ...items.filter((item) => !list.includes(item))];
const changed: Record<string, (doc: Fields) => Fields> = {
	siteSettings: () => ({
		headline: 'I build AI agents, and the apps they work in.',
		intro:
			'Full-stack developer with a First Class degree in software engineering, building for the web since 2021. Lately that means AI agents and MCP servers, a social media platform, a survey app and a learning platform, often from the first commit to the server it runs on.',
		seoDescription:
			'Portfolio of Malaka Sandakal, a full-stack developer in Sri Lanka building AI agents, MCP servers and web applications, from the code to the servers.',
	}),
	'project-socialic': (doc) => ({
		summary: 'An AI-powered social media platform for content creators. It publishes to seven networks from one workflow.',
		period: '2024 to now, live',
		ai: true,
		demo: 'posts',
		links: doc.links?.length ? doc.links : [link('socialic.app', 'https://www.socialic.app/')],
	}),
	'project-ai-voice-agent': () => ({ ai: true }),
	'experience-skalafy': (doc) => ({
		summary: 'Frontend lead on Socialic, an AI-powered social media platform for content creators, now live.',
		highlights: add(doc.highlights, 'Develop AI agents and MCP for Socialic, using LangChain, LangGraph and LangSmith.'),
	}),
	'skills-backend': (doc) => ({ items: add(doc.items, 'Django', 'FastAPI') }),
	'skills-ai-automation': (doc) => ({
		items: add(doc.items, 'AI agents', 'MCP', 'LangChain', 'LangGraph', 'LangSmith'),
	}),
	'skills-devops-tools': (doc) => ({ items: add(doc.items, 'Docker', 'Server management') }),
};

const ids = [...Object.keys(created), ...Object.keys(changed)];
const found = await client.fetch<Fields[]>('*[_id in $ids]', { ids: ids.flatMap((id) => [id, `drafts.${id}`]) });
const existing = new Map(found.map((doc) => [doc._id, doc]));

for (const id of ids) {
	const published = existing.get(id);
	if (existing.has(`drafts.${id}`) || (created[id] && published)) {
		console.log(`Kept     ${id}`);
		continue;
	}
	if (!created[id] && !published) {
		console.log(`Skipped  ${id} (not published)`);
		continue;
	}
	const { _rev, _createdAt, _updatedAt, ...rest } = published ?? {};
	const doc = { ...rest, ...(created[id] ?? changed[id](rest)), _id: `drafts.${id}` } as Fields & {
		_id: string;
		_type: string;
	};
	await client.createIfNotExists(doc);
	console.log(`Drafted  ${id}`);
}
console.log('\nOpen the dashboard to check each one, then press Publish.');
