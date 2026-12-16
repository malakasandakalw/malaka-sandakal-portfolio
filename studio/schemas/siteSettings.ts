import { defineField, defineType } from 'sanity';
import { linksField } from './fields';

export const siteSettings = defineType({
	name: 'siteSettings',
	title: 'Profile & contact',
	type: 'document',
	fields: [
		defineField({ name: 'name', title: 'Name', type: 'string', validation: (rule) => rule.required() }),
		defineField({ name: 'role', title: 'Job title', type: 'string', validation: (rule) => rule.required() }),
		defineField({
			name: 'headline',
			title: 'Headline',
			type: 'string',
			description: 'The large sentence below your name on the home page',
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'intro',
			title: 'Introduction',
			type: 'text',
			rows: 4,
			validation: (rule) => rule.required(),
		}),
		defineField({ name: 'location', title: 'Location', type: 'string' }),
		defineField({
			name: 'timezone',
			title: 'Time zone',
			type: 'string',
			description: 'For the clock in the header, for example Asia/Colombo',
			initialValue: 'Asia/Colombo',
			validation: (rule) =>
				rule.custom((zone) => {
					if (!zone) return true;
					try {
						new Intl.DateTimeFormat('en', { timeZone: zone });
						return true;
					} catch {
						return 'Not a time zone name. Try something like Asia/Colombo.';
					}
				}),
		}),
		defineField({
			name: 'availability',
			title: 'Availability',
			type: 'string',
			description: 'Shown in the header, for example "Open to new roles". Leave empty to hide it.',
		}),
		defineField({ name: 'email', title: 'Email', type: 'email', validation: (rule) => rule.required() }),
		defineField({
			name: 'phone',
			title: 'Phone',
			type: 'string',
			description: 'Public on the site if filled in. Leave empty to hide it.',
		}),
		linksField,
		// The site no longer links to the CV. Hidden, so the uploaded file is kept.
		defineField({
			name: 'cv',
			title: 'CV (PDF)',
			type: 'file',
			hidden: true,
			options: { accept: 'application/pdf' },
		}),
		defineField({
			name: 'seoTitle',
			title: 'Browser and search title',
			type: 'string',
			validation: (rule) => rule.required(),
		}),
		defineField({
			name: 'seoDescription',
			title: 'Search description',
			type: 'text',
			rows: 3,
			validation: (rule) => rule.required(),
		}),
	],
	preview: { prepare: () => ({ title: 'Profile & contact' }) },
});
