// What the site should say now, on top of the CV content in content.json.
// update.ts puts it in Sanity. For a new project, add an entry to `projects`.
export type Fields = { [field: string]: any };

/** One string per paragraph. "# " makes a heading. */
const text = (...parts: string[]) =>
	parts.map((part, i) => {
		const heading = part.startsWith('# ');
		return {
			_type: 'block',
			_key: `p${i}`,
			style: heading ? 'h2' : 'normal',
			markDefs: [],
			children: [{ _type: 'span', _key: 's', text: heading ? part.slice(2) : part, marks: [] }],
		};
	});
const links = (...list: [label: string, url: string][]) =>
	list.map(([label, url], i) => ({ _type: 'link', _key: `l${i}`, label, url }));
const results = (...list: [label: string, before: number, after: number][]) =>
	list.map(([label, before, after], i) => ({ _type: 'result', _key: `r${i}`, label, before, after }));
const slug = (current: string) => ({ _type: 'slug', current });
const add = (list: string[] = [], ...items: string[]) => [...list, ...items.filter((item) => !list.includes(item))];

/** Created if they aren't there yet. A cover is uploaded from seed/<page address>.png, if there is one. */
export const created: Record<string, Fields> = {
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
		body: text(
			'Most of my recent work is on AI agents, and on the MCP server that opens Socialic to other people’s.',
			'# The MCP server',
			'Connect an AI assistant to Socialic and it can draft, schedule and publish posts for you, without opening the app.',
			'# The agents',
			'I develop the agents with LangChain, LangGraph and LangSmith. We also build agents that run locally, for our own internal work.',
		),
	},
	'project-land-survey-app': {
		_type: 'project',
		title: 'VertexT',
		slug: slug('vertext'),
		summary: 'CAD and GIS in the browser for land surveyors in Sri Lanka, from field data to a print-ready survey plan.',
		featured: true,
		demo: 'plot',
		order: 14,
		role: 'Full-stack developer at GeoInfoBox',
		period: 'Dec 2025 to now',
		tech: [
			'Angular',
			'TypeScript',
			'OpenLayers',
			'Django REST Framework',
			'PostgreSQL',
			'PostGIS',
			'Docker',
			'GitHub Actions',
		],
		results: results(
			['Opening a job', 5.9, 0.9],
			['Validating a survey', 8, 0.6],
			['Selecting on a job with 5,300 features', 0.45, 0.05],
		),
		body: text(
			'Surveying firms run their whole job in VertexT: import the field data, draw the parcels, certify the records and print the plan. None of it needs desktop CAD software.',
			'# Drawing like CAD',
			'Surveyors can type coordinates and bearings, snap, offset, trim and extend, with undo and redo. Lots split and merge, and traverses are calculated with Bowditch adjustment.',
			'# From the field to paper',
			'It imports and exports DXF, Shapefile, GeoJSON, KML and CSV, also reads Excel, KMZ and GeoTIFF, and converts between Sri Lanka Grid 1999 and WGS84. Plans are laid out by drag and drop, labels place themselves, and the PDF comes out to scale, up to A0.',
			'# Records that can be trusted',
			'Parcel records go through certification and topology checks. Every feature keeps its history, so it can be restored, and a lot can be traced through its splits and merges. The annual reports are tamper-evident.',
			'# A subscription product',
			'Each firm’s data is kept apart, with its own team, roles and billing. Payments run on PayHere, live updates on Ably and email on Resend. If two people edit the same thing, the app catches the conflict.',
			'# Out to the servers',
			'I also did the CI/CD, the Docker setup and the servers. More than 400 tests run on every API pull request, and merges deploy to the development server with health checks and automatic rollback.',
		),
	},
	'project-climate-finance-lms': {
		_type: 'project',
		title: 'Climate Learning Platform',
		slug: slug('climate-learning-platform'),
		summary:
			'Courses, a climate law register and an AI legal assistant, for people working on climate action in Sri Lanka’s government bodies.',
		featured: true,
		ai: true,
		demo: 'lessons',
		order: 16,
		role: 'Full-stack developer at GeoInfoBox',
		period: 'Sep 2026 to now',
		tech: [
			'Next.js',
			'TypeScript',
			'FastAPI',
			'PostgreSQL',
			'pgvector',
			'Ollama',
			'OpenAI API',
			'Docker',
			'GitHub Actions',
		],
		body: text(
			'People in national, provincial and local government use this platform to learn about climate action, and to find out which laws apply to their projects.',
			'# Learning',
			'Modules mix video, text and documents, and lectures unlock in order. Quizzes are graded on each module’s own scale, and passing earns a certificate that can be checked on a public page.',
			'# The law register',
			'Laws, requirements, conditions and gaps can be filtered by type of project and by place, down to 341 local councils. From there, Project Design builds a checklist of the approvals a project needs, stage by stage.',
			'# An assistant that shows its sources',
			'The AI assistant answers legal questions, and every point cites its source and the exact words it rests on. It finds them by searching for the meaning and the wording together. I compared models on a set of 36 test questions before choosing one, and it can switch between a self-hosted model and OpenAI.',
			'It also drafts replies for the legal team, and suggests quiz questions to lecturers.',
			'# Behind it',
			'Staff work in seven consoles, one for each role. Separate workers handle the AI jobs and convert the videos for different connection speeds, so nobody waits on them. Live updates travel through PostgreSQL itself, with no extra message broker.',
			'# The size of it',
			'It comes to 240+ API endpoints, 140+ pages and 1,100+ backend tests. I also did the CI/CD, the Docker setup and the servers, with separate test and production environments.',
		),
	},
	'experience-geoinfobox': {
		_type: 'experience',
		company: 'GeoInfoBox',
		role: 'Full-Stack Developer',
		start: '2025-12',
		summary: 'Two products, from the code to the servers: VertexT for land surveyors, and the Climate Learning Platform.',
		highlights: [
			'Develop VertexT, a multi-tenant CAD and GIS platform where surveyors draw parcels, certify records and produce print-ready plans in the browser.',
			'Cut the time to open a job from 5.9 s to 0.9 s, and to validate a survey from 8 s to 0.6 s.',
			'Integrated PayHere subscriptions, Ably live updates and Resend email into a Django REST API.',
			'Develop the Climate Learning Platform, with video lectures, graded quizzes, verifiable certificates and a searchable register of climate law.',
			'Built its AI assistant, which answers legal questions with cited sources on self-hosted or OpenAI models.',
			'Set up Docker and GitHub Actions to test and deploy both.',
		],
	},
};

/** Changes to what is already there. Each gets the current version to start from. */
export const changed: Record<string, (doc: Fields) => Fields> = {
	siteSettings: () => ({
		headline: 'I build AI agents, and the apps they work in.',
		intro:
			'Full-stack developer with a First Class degree in software engineering, building for the web since 2021. Lately that means AI agents and MCP servers, a social media platform, CAD for land surveyors and a climate learning platform, often from the first commit to the server it runs on.',
		seoDescription:
			'Portfolio of Malaka Sandakal, a full-stack developer in Sri Lanka building AI agents, MCP servers and web applications, from the code to the servers.',
	}),
	'project-socialic': (doc) => ({
		summary: 'An AI-powered social media platform for content creators. It publishes to seven networks from one workflow.',
		period: '2024 to now, live',
		ai: true,
		demo: 'posts',
		links: doc.links?.length ? doc.links : links(['socialic.app', 'https://www.socialic.app/']),
	}),
	'project-ai-voice-agent': () => ({ ai: true }),
	'experience-skalafy': (doc) => ({
		summary: 'Frontend lead on Socialic, an AI-powered social media platform for content creators, now live.',
		highlights: add(doc.highlights, 'Develop AI agents and MCP for Socialic, using LangChain, LangGraph and LangSmith.'),
	}),
	'skills-backend': (doc) => ({
		items: add(doc.items, 'Django', 'Django REST Framework', 'FastAPI', 'WebSockets'),
	}),
	'skills-databases': (doc) => ({ items: add(doc.items, 'PostGIS', 'pgvector') }),
	'skills-gis-mapping': (doc) => ({ items: add(doc.items, 'Shapefile, KML and GeoTIFF', 'Turf.js') }),
	'skills-ai-automation': (doc) => ({
		items: add(
			doc.items,
			'AI agents',
			'MCP',
			'LangChain',
			'LangGraph',
			'LangSmith',
			'Retrieval-augmented generation (RAG)',
			'Ollama',
			'OpenAI API',
		),
	}),
	'skills-devops-tools': (doc) => ({
		items: add(doc.items, 'Docker', 'Nginx', 'Server management', 'Pytest', 'Playwright'),
	}),
};
