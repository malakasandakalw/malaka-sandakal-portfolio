import { defineField, defineType } from 'sanity';

const section = (name: string, title: string) =>
	defineField({
		name,
		title,
		type: 'object',
		options: { columns: 2 },
		validation: (rule) => rule.required(),
		fields: [
			defineField({ name: 'heading', title: 'Heading', type: 'string', validation: (rule) => rule.required() }),
			defineField({ name: 'intro', title: 'Intro (optional)', type: 'text', rows: 2 }),
		],
	});

export const sectionText = defineType({
	name: 'sectionText',
	title: 'Section text',
	type: 'document',
	fields: [
		section('timeline', 'Timeline'),
		section('projects', 'Projects'),
		section('moreProjects', 'More projects'),
		section('work', 'Work'),
		section('education', 'Education'),
		section('skills', 'Skills'),
		section('contact', 'Contact'),
	],
	preview: { prepare: () => ({ title: 'Section text' }) },
});
