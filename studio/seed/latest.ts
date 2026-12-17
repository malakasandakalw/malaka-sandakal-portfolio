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

/**
 * The order on the site: first what sets the work apart, then how big it was.
 * Move a line to move the project. The home page suggests the first four that
 * are featured.
 */
const order = [
	'project-socialic-mcp', // an API whose user is a model
	'project-land-survey-app', // CAD in a browser, start to finish, with measured speed-ups
	'project-climate-finance-lms', // AI that cites its sources, inside a large product
	'project-local-rag', // retrieval that was measured, not only wired up
	'project-socialic', // the longest-running one, and live
	'project-socialic-agents', // agents with a person in charge, but still new
	'project-worklenz-scheduler', // a Gantt engine with no library, 10,000+ users
	'project-municipal-gis', // in use at two councils
	'project-short-video-generator',
	'project-ai-voice-agent',
	'project-nuface-live',
	'project-strapi-backends',
	'project-custom-pos-systems',
	'project-asmr-recommendation-engine',
	'project-mushroom-edibility-classifier',
];

/** Created if they aren't there yet. A cover is uploaded from seed/<page address>.png, if there is one. */
export const created: Record<string, Fields> = {
	'project-socialic-mcp': {
		_type: 'project',
		title: 'Socialic MCP server',
		slug: slug('socialic-mcp'),
		summary: 'Lets people schedule and manage posts on seven social networks by talking to an AI assistant such as Claude.',
		featured: true,
		ai: true,
		role: 'Main author',
		period: 'Sep 2026 to now',
		tech: ['TypeScript', 'Node.js', 'MCP', 'Express', 'OAuth 2.1', 'Auth0', 'Zod', 'AWS S3', 'Docker'],
		body: text(
			'Socialic users normally plan their posts in a dashboard. With this server, they can ask an AI assistant instead. The assistant writes the post. The server tells it which channels there are and what each network needs, checks the request, and passes it on to Socialic.',
			'# The user is a model',
			'Most APIs are written for developers. This one is read by a model, so its 20-plus tools explain the right order of steps, and what to ask the person first. If a post breaks several rules, all of them come back at once, so the assistant can fix everything in one go.',
			'# Look before you send',
			'Editing, deleting and approving show a preview first, and need a clear yes. Models get times wrong, so the server does the time zones. They also get links wrong, so everything is validated before it goes further.',
			'# Signing in from a desktop app',
			'Auth0 wants an exact address to return to, and desktop AI apps pick a new port every time. I built a broker between them: one fixed address for Auth0, which passes the sign-in on to the right place after checking it.',
			'# Nothing to remember',
			'The server keeps no sessions. What it needs during sign-in travels in a signed token that expires, so more than one copy can run side by side.',
		),
	},
	'project-socialic-agents': {
		_type: 'project',
		title: 'Socialic content agents',
		slug: slug('socialic-agents'),
		summary: 'Six AI agents that research, write, illustrate and edit marketing content, and wait for a person before scheduling it.',
		featured: true,
		ai: true,
		role: 'Designed and directed it',
		period: 'Dec 2026',
		tech: ['Claude Code', 'MCP', 'Python', 'TypeScript', 'Remotion', 'FFmpeg', 'Deepgram'],
		body: text(
			'Ask for “three pieces about this for next week”, and a team of agents researches it, plans the formats and makes the articles, image carousels and voiced videos. It’s an internal system, and still new.',
			'# Who does what',
			'There is a researcher, a blog writer, a social creator, an editor, one that looks after the website, and a lead that hands out the work. I designed and directed the system, and built it with Claude Code.',
			'# Where a person decides',
			'Everything comes back as one bundle to review. After a yes, posts are scheduled through Socialic’s MCP server. Website articles are written to a new branch, and no agent can commit or push them.',
			'# Not taking its word for it',
			'One draft said FFmpeg shows a black frame when a font is missing. The AI editor passed it. Running it showed that FFmpeg quietly uses another font. So now claims need evidence, and technical ones get reproduced.',
			'A voice service once returned half a clip and no error. Now a clip that is too short stops the video.',
		),
	},
	'project-local-rag': {
		_type: 'project',
		title: 'Local RAG assistant',
		slug: slug('local-rag-assistant'),
		summary: 'Answers questions about your documents and shows its sources, without sending anything to an outside AI service.',
		featured: true,
		ai: true,
		role: 'Designed and built it',
		period: 'Jul to Dec 2026',
		tech: ['Python', 'FastAPI', 'ChromaDB', 'sentence-transformers', 'Ollama', 'JavaScript'],
		score: {
			heading: 'The same 26 questions, marked twice',
			total: 26,
			beforeLabel: 'Vector search alone',
			before: 19,
			afterLabel: 'With reranking and a cutoff',
			after: 26,
			note: 'This is a small check of my own, and I tuned the cutoff on these questions. It shows whether the right passage is found, not how good the answer is.',
		},
		body: text(
			'Answers get buried in company documents, and many companies can’t send those documents to an AI service. This app keeps everything on one machine. You upload files, ask a question, and get an answer with the document and section it came from.',
			'# Finding the right passage',
			'It searches by meaning and by keyword, merges the two, and has a second model score the results again. Weak matches are dropped. If nothing is left, it says so and never calls the model. Five of the 26 questions are off topic, and it turns all five down.',
			'# What went wrong on the way',
			'Adding text from the surrounding section to each passage sounded like an improvement. For one question it pushed the right passage from third place to seventh, so I took it out again.',
			'The second model also threw out misspelled questions as off topic. Now a question that fails is tried once more, with its spelling corrected from the words in the documents.',
			'# Handling the files',
			'It reads PDF, Word, Excel, Markdown and text. Passages are cut to what the search model can really read, because it silently ignores the rest. Uploads are checked for hidden instructions too, which catches the obvious ones.',
			'# The catch',
			'Everything runs on a laptop’s processor with a small model, so it isn’t fast. Answers appear as they are written, and closing the tab stops the work.',
		),
	},
	'project-land-survey-app': {
		_type: 'project',
		title: 'VertexT',
		slug: slug('vertext'),
		summary: 'CAD and GIS in the browser for land surveyors in Sri Lanka, from field data to a print-ready survey plan.',
		featured: true,
		demo: 'plot',
		role: 'Full-stack developer',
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
		role: 'Full-stack developer',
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
	'project-nuface-live': {
		_type: 'project',
		title: 'Nuface live sessions',
		slug: slug('nuface-live-sessions'),
		summary: 'A web app for hosting live video sessions and chatting with viewers. I was the main developer, in early 2025.',
		featured: false,
		role: 'Main developer',
		period: 'Jan to Feb 2025',
		tech: ['Next.js', 'TypeScript', 'Amazon IVS', 'WebSockets', 'Strapi'],
	},
	'project-strapi-backends': {
		_type: 'project',
		title: 'Strapi backends',
		slug: slug('strapi-backends'),
		summary:
			'Content models for a job marketplace (Anytask.lk), a skincare comparison site and a promo-code site (Dermux).',
		featured: false,
		role: 'Content models',
		period: 'Apr 2025 to Jan 2026',
		tech: ['Strapi 5', 'TypeScript', 'MySQL', 'AWS S3'],
	},
	'project-short-video-generator': {
		_type: 'project',
		title: 'AI short-video generator',
		slug: slug('ai-short-video-generator'),
		summary:
			'A prototype that screens a topic, writes the idea and generates a short vertical clip. Screening comes first because video is the expensive step.',
		featured: false,
		ai: true,
		role: 'Workflow design',
		period: 'Feb to Jun 2026',
		tech: ['n8n', 'DeepSeek', 'Google Veo', 'FFmpeg', 'Docker'],
	},
};

/** Changes to what is already there. Each gets the current version to start from. */
export const changed: Record<string, (doc: Fields) => Fields> = {
	siteSettings: () => ({
		headline: 'I build AI agents, and the apps they work in.',
		intro:
			'Full-stack developer with a First Class degree in software engineering. I’ve built an MCP server that runs social media from a chat, a legal assistant that quotes its sources, and CAD that works in a browser. I often take the whole job, from the first commit to the server it runs on.',
		seoDescription:
			'Portfolio of Malaka Sandakal, a full-stack developer in Sri Lanka building AI agents, MCP servers and web applications, from the code to the servers.',
	}),
	sectionText: (doc) => ({
		projects: {
			...doc.projects,
			intro: 'The ones I’d talk about first are at the top: tools for AI assistants, CAD in a browser, and AI that shows its sources.',
		},
	}),
	'project-socialic': (doc) => ({
		summary: 'An AI-powered social media platform for content creators. It publishes to seven networks from one workflow.',
		role: 'Software engineer at Skalafy',
		period: '2024 to now, live',
		// The home page already shows it, so the sentence there can name newer work.
		featured: false,
		tech: [
			'Next.js',
			'React',
			'TypeScript',
			'Redux Toolkit',
			'Material UI',
			'Playwright',
			'DeepSeek AI',
			'AWS Rekognition',
		],
		body: text(
			'Socialic schedules posts to Facebook, Instagram, LinkedIn, YouTube, TikTok, Threads and Pinterest. I’m the main contributor to its web dashboard, with more than half of the commits.',
			'# One post, seven sets of rules',
			'I built most of the post composer and the bulk creator. Every network has its own media limits and required fields, and all of them are checked before anything goes out. Bulk posts come from a spreadsheet, with media picked from the file library.',
			'# Around the post',
			'I also built the comments inbox, a media library with nested folders and drag and drop, and a weekly planner for posting times. Files can come from Google Drive and Dropbox too.',
			'# Writing with AI',
			'DeepSeek suggests content, improves post descriptions and recommends replies to comments. Upload an image, and a pipeline built on AWS Rekognition reads it and drafts a post to go with it.',
			'# Testing it like a user',
			'I added more than 70 end-to-end tests with Playwright. They found real problems: posts could be scheduled in the past, and bulk rows could go without a time. Both are fixed.',
			'# WordPress and Shopify',
			'I also built the two plugins that bring Socialic into other platforms: one for WordPress in React, and one for Shopify in Remix and React.',
		),
		ai: true,
		demo: 'posts',
		links: doc.links?.length ? doc.links : links(['socialic.app', 'https://www.socialic.app/']),
	}),
	'project-ai-voice-agent': () => ({ ai: true }),
	'experience-freelance': () => ({ role: 'Freelance Full-Stack Developer' }),
	'project-municipal-gis': () => ({ role: 'Freelance full-stack developer' }),
	'experience-skalafy': () => ({
		role: 'Software Engineer',
		summary: 'Socialic, an AI-powered social media platform for content creators, now live. I work on its dashboard, MCP server and AI agents.',
		highlights: [
			'Main author of Socialic’s MCP server, which lets people schedule and manage posts on 7 social networks from an AI assistant.',
			'Designed and directed a team of six AI agents that research, write and edit marketing content, with a person approving it.',
			'Develop AI agents with LangChain, LangGraph and LangSmith.',
			'Main contributor to the Socialic dashboard in Next.js and TypeScript, and built most of its post composer and bulk creator.',
			'Built the comments inbox, the media library and the weekly posting-time planner.',
			'Added more than 70 end-to-end tests with Playwright, and fixed the bugs they found.',
			'Moved secrets to the server, required sign-in for uploads and added a Content Security Policy.',
			'Integrated DeepSeek AI for content suggestions, description enhancement and comment reply recommendations.',
			'Built an image pipeline on AWS Rekognition that reads uploaded images and drafts post content from them.',
			'Independently built the Socialic WordPress plugin (React) and Shopify plugin (Remix and React).',
		],
	}),
	'skills-frontend': (doc) => ({ items: add(doc.items, 'Material UI') }),
	'skills-backend': (doc) => ({
		items: add(doc.items, 'Django', 'Django REST Framework', 'FastAPI', 'WebSockets', 'OAuth 2.1'),
	}),
	'skills-databases': (doc) => ({ items: add(doc.items, 'PostGIS', 'pgvector', 'ChromaDB', 'MySQL') }),
	'skills-cms-plugins': (doc) => ({ items: add(doc.items, 'Strapi', 'Sanity') }),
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
			'Claude Code',
			'Google Veo',
		),
	}),
	'skills-devops-tools': (doc) => ({
		items: add(doc.items, 'Docker', 'Nginx', 'Server management', 'Pytest', 'Playwright'),
	}),
};

for (const [i, id] of order.entries()) {
	const place = { order: (i + 1) * 10 };
	const change = changed[id];
	if (created[id]) Object.assign(created[id], place);
	else changed[id] = (doc) => ({ ...change?.(doc), ...place });
}
const unplaced = Object.keys(created).filter((id) => id.startsWith('project-') && !order.includes(id));
if (unplaced.length) throw new Error(`Add ${unplaced.join(', ')} to the order in latest.ts`);
