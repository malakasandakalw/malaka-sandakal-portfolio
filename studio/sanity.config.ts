import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { dataset, projectId } from './project';
import { schemaTypes, singletons } from './schemas';

const singletonTypes = new Set<string>(singletons.map(({ name }) => name));

export default defineConfig({
	title: 'Portfolio',
	projectId,
	dataset,
	plugins: [
		structureTool({
			structure: (S) =>
				S.list()
					.title('Content')
					.items([
						S.documentTypeListItem('project')
							.title('Projects')
							.child(
								S.documentTypeList('project')
									.title('Projects')
									.defaultOrdering([{ field: 'order', direction: 'asc' }]),
							),
						S.documentTypeListItem('experience')
							.title('Work experience')
							.child(
								S.documentTypeList('experience')
									.title('Work experience')
									.defaultOrdering([{ field: 'start', direction: 'desc' }]),
							),
						S.documentTypeListItem('education').title('Education'),
						S.documentTypeListItem('skillGroup')
							.title('Skills')
							.child(
								S.documentTypeList('skillGroup')
									.title('Skills')
									.defaultOrdering([{ field: 'order', direction: 'asc' }]),
							),
						S.divider(),
						// One document each, so these open straight into the form.
						...singletons.map(({ name, title }) =>
							S.listItem()
								.id(name)
								.title(title)
								.child(S.document().schemaType(name).documentId(name).title(title)),
						),
					]),
		}),
	],
	schema: {
		types: schemaTypes,
		templates: (templates) => templates.filter(({ schemaType }) => !singletonTypes.has(schemaType)),
	},
	document: {
		actions: (actions, { schemaType }) =>
			singletonTypes.has(schemaType)
				? actions.filter(({ action }) => action !== 'duplicate' && action !== 'delete' && action !== 'unpublish')
				: actions,
	},
});
