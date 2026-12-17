import type { SanityImageObject } from '@sanity/image-url';
import type { TypedObject } from 'astro-portabletext/types';
import { client } from './sanity';

interface Link {
	label: string;
	url: string;
}

interface Section {
	heading: string;
	intro?: string;
}

export interface Site {
	name: string;
	role: string;
	headline: string;
	intro: string;
	location?: string;
	timezone: string;
	availability?: string;
	email: string;
	phone?: string;
	links: Link[];
	seoTitle: string;
	seoDescription: string;
}

export type Sections = Record<
	'timeline' | 'projects' | 'moreProjects' | 'work' | 'education' | 'skills' | 'contact',
	Section
>;

export interface Project {
	slug: string;
	title: string;
	summary: string;
	featured: boolean;
	/** AI work: the agent can sort these to the top. */
	ai: boolean;
	/** Which working piece on the home page belongs to this project. */
	demo?: 'posts' | 'plot' | 'lessons';
	role?: string;
	period?: string;
	tech: string[];
	links: Link[];
	/** Waiting times, in seconds. */
	results: { label: string; before: number; after: number }[];
	/** A test marked twice, out of `total`. */
	score?: {
		heading: string;
		total: number;
		beforeLabel: string;
		before: number;
		afterLabel: string;
		after: number;
		note?: string;
	};
	cover?: SanityImageObject & { alt?: string };
	body: TypedObject[];
}

export interface Role {
	id: string;
	company: string;
	role: string;
	start: string;
	end?: string;
	summary?: string;
	highlights: string[];
}

export interface Education {
	qualification: string;
	shortName: string;
	result?: string;
	institution: string;
	date: string;
}

export interface SkillGroup {
	name: string;
	items: string[];
}

// Every page needs some of this, so each query is only asked once per build.
// The dev server answers from the last copy and fetches a new one behind it, so
// pages stay quick. After publishing, refresh twice to see the change.
const cache = new Map<string, Promise<unknown>>();
const refreshing = new Set<string>();

function query<T>(groq: string): Promise<T> {
	const known = cache.get(groq) as Promise<T> | undefined;
	if (!known) {
		const first = client.fetch<T>(groq);
		cache.set(groq, first);
		// Don't hold on to a failure.
		first.catch(() => cache.delete(groq));
		return first;
	}
	if (import.meta.env.DEV && !refreshing.has(groq)) {
		refreshing.add(groq);
		client
			.fetch<T>(groq)
			.then((result) => cache.set(groq, Promise.resolve(result)))
			.catch(() => {}) // offline: keep the last copy
			.finally(() => refreshing.delete(groq));
	}
	return known;
}

async function single<T>(groq: string, title: string) {
	const doc = await query<T | null>(groq);
	if (!doc) throw new Error(`"${title}" has not been published in Sanity yet.`);
	return doc;
}

export const getSite = () =>
	single<Site>(
		`*[_id == "siteSettings"][0]{
			...,
			"links": coalesce(links, []),
			"timezone": coalesce(timezone, "Asia/Colombo")
		}`,
		'Profile & contact',
	);

export const getSections = () => single<Sections>(`*[_id == "sectionText"][0]`, 'Section text');

export const getSkills = () => query<SkillGroup[]>(`*[_type == "skillGroup"] | order(order asc, name asc){ name, items }`);

export const getEducation = () => query<Education[]>(`*[_type == "education"] | order(date desc)`);

export const getProjects = () =>
	query<Project[]>(`*[_type == "project" && defined(slug.current)] | order(order asc, title asc){
		title, summary, role, period, demo,
		"slug": slug.current,
		"featured": coalesce(featured, false),
		"ai": coalesce(ai, false),
		"tech": coalesce(tech, []),
		"links": coalesce(links, []),
		"results": coalesce(results, []),
		score,
		"cover": select(defined(cover.asset) => cover),
		"body": coalesce(body, [])
	}`);

/** A project gets its own page once it has a write-up. */
export const hasPage = (project: Project) => project.body.length > 0;

const BAR_COLORS = ['var(--accent)', 'var(--detail)', 'var(--home)'];

/** Roles, newest first. Each keeps one colour across the timeline and the work list. */
export async function getExperience() {
	const roles = await query<Role[]>(
		`*[_type == "experience"]{ ..., "id": _id, "highlights": coalesce(highlights, []) }`,
	);
	return [...roles]
		.sort((a, b) => toYears(a.start) - toYears(b.start))
		.map((role, i) => ({ ...role, color: BAR_COLORS[i % BAR_COLORS.length] }))
		.reverse();
}

/** "2024-08" as a decimal year. A bare year counts as its midpoint. */
export function toYears(date: string) {
	const [year, month] = date.split('-').map(Number);
	return year + (month ? (month - 1) / 12 : 0.5);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDate(date: string) {
	const [year, month] = date.split('-');
	return month ? `${MONTHS[Number(month) - 1]} ${year}` : year;
}

export const formatPeriod = (start: string, end?: string | null) =>
	`${formatDate(start)} – ${end ? formatDate(end) : 'now'}`;

// Ask for everything at once, rather than one thing after another as pages need it.
for (const get of [getSite, getSections, getProjects, getExperience, getEducation, getSkills]) {
	get().catch(() => {}); // the page that needs it will report the error
}
