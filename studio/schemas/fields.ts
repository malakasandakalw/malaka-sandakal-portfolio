import { defineArrayMember, defineField } from 'sanity';

/** A month such as 2024-08, or just a year when the month isn't known. */
export const monthField = (name: string, title: string, description: string, required = false) =>
	defineField({
		name,
		title,
		type: 'string',
		description,
		validation: (rule) => {
			const format = rule.regex(/^\d{4}(-(0[1-9]|1[0-2]))?$/, {
				name: 'date, YYYY or YYYY-MM',
			});
			return required ? format.required() : format;
		},
	});

export const linksField = defineField({
	name: 'links',
	title: 'Links',
	type: 'array',
	of: [
		defineArrayMember({
			type: 'object',
			name: 'link',
			fields: [
				defineField({ name: 'label', title: 'Label', type: 'string', validation: (rule) => rule.required() }),
				defineField({ name: 'url', title: 'URL', type: 'url', validation: (rule) => rule.required() }),
			],
		}),
	],
});

export const orderField = defineField({
	name: 'order',
	title: 'Order',
	type: 'number',
	description: 'Lower numbers come first',
	initialValue: 100,
	validation: (rule) => rule.required(),
});
