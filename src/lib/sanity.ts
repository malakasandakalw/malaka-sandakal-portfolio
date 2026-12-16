import { createClient } from '@sanity/client';
import { createImageUrlBuilder, type SanityImageSource } from '@sanity/image-url';
import { dataset, projectId } from '../../studio/project';

if (!projectId) {
	throw new Error('No Sanity project yet. Add its ID to studio/project.ts (see "First-time setup" in README.md).');
}

export const client = createClient({
	projectId,
	dataset,
	apiVersion: '2026-12-01',
	// Builds start moments after you publish, so skip the CDN, which can lag behind.
	useCdn: false,
	perspective: 'published',
});

const builder = createImageUrlBuilder({ projectId, dataset });

export const imageUrl = (image: SanityImageSource) => builder.image(image).auto('format');
