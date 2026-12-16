import { defineArrayMember, defineField, defineType } from 'sanity';
import { orderField } from './fields';

export const skillGroup = defineType({
	name: 'skillGroup',
	title: 'Skill group',
	type: 'document',
	fields: [
		defineField({
			name: 'name',
			title: 'Name',
			type: 'string',
			description: 'For example "Frontend"',
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'items',
			title: 'Skills',
			type: 'array',
			of: [defineArrayMember({ type: 'string' })],
			options: { layout: 'tags' },
			validation: (rule) => rule.required().min(1),
		}),
		orderField,
	],
	orderings: [{ title: 'Order', name: 'order', by: [{ field: 'order', direction: 'asc' }] }],
	preview: {
		select: { title: 'name', items: 'items' },
		prepare: ({ title, items }) => ({ title, subtitle: items?.join(', ') }),
	},
});
