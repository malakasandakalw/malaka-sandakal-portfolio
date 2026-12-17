import { defineArrayMember, defineField, defineType } from 'sanity';
import { linksField, orderField } from './fields';

export const project = defineType({
	name: 'project',
	title: 'Project',
	type: 'document',
	fields: [
		defineField({ name: 'title', title: 'Title', type: 'string', validation: (rule) => rule.required() }),
		defineField({
			name: 'slug',
			title: 'Page address',
			type: 'slug',
			description: 'Press Generate to make this from the title',
			options: { source: 'title' },
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'summary',
			title: 'Summary',
			type: 'text',
			rows: 3,
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'featured',
			title: 'Featured',
			type: 'boolean',
			description: 'Suggested on the home page, if it has a write-up',
			initialValue: false,
		}),
		defineField({
			name: 'ai',
			title: 'AI work',
			type: 'boolean',
			description: 'The agent on the site can sort these to the top of the list',
			initialValue: false,
		}),
		defineField({
			name: 'demo',
			title: 'Home page piece',
			type: 'string',
			description: 'Names one of the three working pieces on the home page after this project, and links it here',
			options: {
				list: [
					{ title: 'The week of posts', value: 'posts' },
					{ title: 'The plot of land', value: 'plot' },
					{ title: 'The lessons', value: 'lessons' },
				],
			},
		}),
		orderField,
		defineField({ name: 'role', title: 'Your role', type: 'string' }),
		defineField({ name: 'period', title: 'Period', type: 'string', description: 'For example "2024 to now"' }),
		defineField({
			name: 'tech',
			title: 'Technologies',
			type: 'array',
			of: [defineArrayMember({ type: 'string' })],
			options: { layout: 'tags' },
		}),
		linksField,
		defineField({
			name: 'results',
			title: 'Waiting times',
			type: 'array',
			description: 'Things that got quicker, in seconds. Shown as bars the agent can replay.',
			of: [
				defineArrayMember({
					type: 'object',
					name: 'result',
					fields: [
						defineField({ name: 'label', title: 'What for', type: 'string', validation: (rule) => rule.required() }),
						defineField({
							name: 'before',
							title: 'Before (seconds)',
							type: 'number',
							validation: (rule) => rule.required().positive(),
						}),
						defineField({
							name: 'after',
							title: 'Now (seconds)',
							type: 'number',
							validation: (rule) => rule.required().positive(),
						}),
					],
				}),
			],
		}),
		defineField({
			name: 'score',
			title: 'Test score',
			type: 'object',
			description: 'A test marked twice, shown as a box for each question. Leave empty to hide it.',
			options: { collapsible: true, collapsed: true },
			fields: [
				defineField({ name: 'heading', title: 'Heading', type: 'string' }),
				defineField({ name: 'total', title: 'Questions', type: 'number' }),
				defineField({ name: 'beforeLabel', title: 'First time: label', type: 'string' }),
				defineField({ name: 'before', title: 'First time: passed', type: 'number' }),
				defineField({ name: 'afterLabel', title: 'Second time: label', type: 'string' }),
				defineField({ name: 'after', title: 'Second time: passed', type: 'number' }),
				defineField({ name: 'note', title: 'Note', type: 'text', rows: 2 }),
			],
			validation: (rule) =>
				rule.custom((score?: Record<string, unknown>) => {
					const filled = Object.entries(score ?? {}).filter(([name, value]) => name !== '_type' && value != null);
					if (!filled.length) return true;
					const needed = ['heading', 'total', 'beforeLabel', 'before', 'afterLabel', 'after'];
					return needed.every((name) => score![name] != null) || 'Fill in everything but the note, or nothing';
				}),
		}),
		defineField({
			name: 'cover',
			title: 'Cover image',
			type: 'image',
			description: 'Cropped to 16:10. Use the hotspot to choose what stays in view.',
			options: { hotspot: true },
			fields: [
				defineField({
					name: 'alt',
					title: 'Description',
					type: 'string',
					description: 'For people who cannot see the image',
				}),
			],
		}),
		defineField({
			name: 'body',
			title: 'Write-up',
			type: 'array',
			description: 'If you leave this empty, the project has no page of its own',
			of: [
				defineArrayMember({
					type: 'block',
					styles: [
						{ title: 'Normal', value: 'normal' },
						{ title: 'Heading', value: 'h2' },
						{ title: 'Subheading', value: 'h3' },
						{ title: 'Quote', value: 'blockquote' },
					],
				}),
				defineArrayMember({
					type: 'image',
					fields: [defineField({ name: 'alt', title: 'Description', type: 'string' })],
				}),
			],
		}),
	],
	orderings: [{ title: 'Order', name: 'order', by: [{ field: 'order', direction: 'asc' }] }],
	preview: { select: { title: 'title', subtitle: 'summary', media: 'cover' } },
});
