// Fills a new, empty project with the content from the CV. Run: npm run seed
// Documents that already exist are left alone, so it never overwrites edits.
import { randomUUID } from 'node:crypto';
import { createReadStream, existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { getCliClient } from 'sanity/cli';

const client = getCliClient({ apiVersion: '2026-12-01' });
const local = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const key = () => randomUUID().slice(0, 12);

type Doc = { _id: string; _type: string; [field: string]: any };
const docs: Doc[] = JSON.parse(readFileSync(local('./content.json'), 'utf8'));

async function upload(kind: 'image' | 'file', path: string, filename: string) {
	const asset = await client.assets.upload(kind, createReadStream(local(path)), { filename });
	return { _type: kind, asset: { _type: 'reference', _ref: asset._id } };
}

const existing = new Set(await client.fetch<string[]>('*[_id in $ids]._id', { ids: docs.map((d) => d._id) }));

for (const { coverAlt, body, ...doc } of docs) {
	if (existing.has(doc._id)) {
		console.log(`Kept    ${doc._id}`);
		continue;
	}
	if (doc.links) doc.links = doc.links.map((link: object) => ({ _type: 'link', _key: key(), ...link }));
	if (body) {
		doc.body = body.map(({ style, text }: { style: string; text: string }) => ({
			_type: 'block',
			_key: key(),
			style,
			markDefs: [],
			children: [{ _type: 'span', _key: key(), text, marks: [] }],
		}));
	}
	const cover = `./${doc.slug?.current}.png`;
	if (doc._type === 'project' && existsSync(local(cover))) {
		doc.cover = { ...(await upload('image', cover, `${doc.slug.current}.png`)), alt: coverAlt };
	}
	// The CV is kept out of git, so it may not be here.
	if (doc._type === 'siteSettings' && existsSync(local('./MALAKA_SANDAKAL.pdf'))) {
		doc.cv = await upload('file', './MALAKA_SANDAKAL.pdf', 'MALAKA_SANDAKAL.pdf');
	}
	await client.createIfNotExists(doc);
	console.log(`Created ${doc._id}`);
}
