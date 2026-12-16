import { defineArrayMember, defineField, defineType } from 'sanity';
import { monthField } from './fields';

export const experience = defineType({
	name: 'experience',
	title: 'Work experience',
	type: 'document',
	fields: [
		defineField({ name: 'company', title: 'Company', type: 'string', validation: (rule) => rule.required() }),
		defineField({ name: 'role', title: 'Role', type: 'string', validation: (rule) => rule.required() }),
		monthField('start', 'Start', 'YYYY-MM, or YYYY', true),
		monthField('end', 'End', 'YYYY-MM, or YYYY. Leave empty if this is current.'),
		defineField({ name: 'summary', title: 'Summary', type: 'text', rows: 3 }),
		defineField({
			name: 'highlights',
			title: 'Highlights',
			type: 'array',
			of: [defineArrayMember({ type: 'text', rows: 2 })],
		}),
	],
	orderings: [{ title: 'Newest first', name: 'start', by: [{ field: 'start', direction: 'desc' }] }],
	preview: { select: { title: 'company', subtitle: 'role' } },
});
