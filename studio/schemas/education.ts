import { defineField, defineType } from 'sanity';
import { monthField } from './fields';

export const education = defineType({
	name: 'education',
	title: 'Education',
	type: 'document',
	fields: [
		defineField({
			name: 'qualification',
			title: 'Qualification',
			type: 'string',
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'shortName',
			title: 'Short name',
			type: 'string',
			description: 'Shown on the timeline, for example "BSc, First Class"',
			validation: (rule) => rule.required(),
		}),
		defineField({ name: 'result', title: 'Result', type: 'string' }),
		defineField({ name: 'institution', title: 'Institution', type: 'string', validation: (rule) => rule.required() }),
		monthField('date', 'Completed', 'YYYY-MM, or YYYY', true),
	],
	preview: { select: { title: 'qualification', subtitle: 'institution' } },
});
