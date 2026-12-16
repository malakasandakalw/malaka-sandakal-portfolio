import { defineCliConfig } from 'sanity/cli';
import { dataset, projectId, studioHost } from './project';

export default defineCliConfig({
	api: { projectId, dataset },
	studioHost,
});
