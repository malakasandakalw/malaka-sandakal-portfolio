import { education } from './education';
import { experience } from './experience';
import { project } from './project';
import { sectionText } from './sectionText';
import { siteSettings } from './siteSettings';
import { skillGroup } from './skillGroup';

/** Types that only ever have one document, whose ID is the type name. */
export const singletons = [
	{ name: 'siteSettings', title: 'Profile & contact' },
	{ name: 'sectionText', title: 'Section text' },
] as const;

export const schemaTypes = [project, experience, education, skillGroup, siteSettings, sectionText];
