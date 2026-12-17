// Brings Sanity up to date with latest.ts, and publishes it.
//   npm run update:check   shows what would change, and changes nothing
//   npm run update         does it
// Run it as often as you like. Anything you have edited in the dashboard since
// the last run is kept; add "-- -- --force" to replace that too. Whatever it
// touches is first saved in seed/backups.
// Take an entry out of latest.ts, and the next run takes it out of Sanity, as
// long as an earlier run on this computer put it there.
import { createReadStream, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual as same } from 'node:util';
import { getCliClient } from 'sanity/cli';
import { changed, created, type Fields } from './latest';

const check = process.argv.includes('--check');
const force = process.argv.includes('--force');
const client = getCliClient({ apiVersion: '2026-12-01', perspective: 'raw', useCdn: false });
const local = (path: string) => fileURLToPath(new URL(path, import.meta.url));

// What the last run wrote, to tell your edits from ours.
const memory = local('./.last-update.json');
const last: Record<string, Fields> = existsSync(memory) ? JSON.parse(readFileSync(memory, 'utf8')) : {};

const ids = [...Object.keys(created), ...Object.keys(changed)];
// Never the entries from content.json: those weren't made here.
const original = new Set((JSON.parse(readFileSync(local('./content.json'), 'utf8')) as Fields[]).map(({ _id }) => _id));
const dropped = Object.keys(last).filter((id) => !ids.includes(id) && !original.has(id));
const found = await client.fetch<Fields[]>('*[_id in $ids]', {
	ids: [...ids, ...dropped].flatMap((id) => [id, `drafts.${id}`]),
});
const existing = new Map(found.map((doc) => [doc._id as string, doc]));

const content = ({ _id, _rev, _createdAt, _updatedAt, ...fields }: Fields): Fields => fields;
const differing = (a: Fields, b: Fields) =>
	[...new Set([...Object.keys(a), ...Object.keys(b)])].filter((field) => !same(a[field], b[field]));

const transaction = client.transaction();
let changes = 0;

for (const id of dropped) {
	delete last[id];
	const there = [id, `drafts.${id}`].filter((name) => existing.has(name));
	if (!there.length) continue;
	there.forEach((name) => transaction.delete(name));
	changes++;
	console.log(`Remove     ${id}`);
}

for (const id of ids) {
	const live = existing.get(id);
	const draft = existing.get(`drafts.${id}`);
	const start = live ?? draft;
	if (!start && !created[id]) {
		console.log(`Skipped    ${id}: it is not in Sanity`);
		continue;
	}
	const { _type, ...wanted } = created[id] ?? changed[id](content(start!));

	const cover = `./${wanted.slug?.current}.png`;
	if (wanted.slug && !start?.cover && !draft?.cover && existsSync(local(cover))) {
		if (check) console.log(`Cover      ${id}: would upload ${cover.slice(2)}`);
		else {
			const asset = await client.assets.upload('image', createReadStream(local(cover)), { filename: cover.slice(2) });
			wanted.cover = {
				_type: 'image',
				asset: { _type: 'reference', _ref: asset._id },
				alt: `Screenshot of ${wanted.title}`,
			};
		}
	}

	const set: Fields = {};
	const kept: string[] = [];
	for (const [field, value] of Object.entries(wanted)) {
		const ours = last[id]?.[field];
		if (live && same(live[field], value)) continue;
		if (live && !force && ours !== undefined && !same(live[field], ours)) kept.push(field);
		else set[field] = value;
	}
	const names = Object.keys(set);
	if (kept.length) console.log(`Kept       ${id}: your ${kept.join(', ')}`);

	if (live) {
		if (names.length) transaction.patch(id, (patch) => patch.set(set).ifRevisionId(live._rev));
	} else {
		transaction.create({ ...(draft && content(draft)), ...set, _id: id, _type: _type ?? draft!._type });
	}
	// A draft would hide the new version in the dashboard, so it goes, unless it
	// holds other changes of yours. Those stay in it.
	let cleared = false;
	if (draft && !live) cleared = true;
	else if (draft && live) {
		const next = { ...content(draft), ...set };
		const others = differing(next, { ...content(live), ...set });
		cleared = !others.length;
		if (others.length) {
			console.log(`Draft left ${id}: it has unpublished changes to ${others.join(', ')}`);
			if (names.length) transaction.patch(draft._id, (patch) => patch.set(set).ifRevisionId(draft._rev));
		}
	}
	if (cleared) transaction.delete(draft!._id);

	last[id] = { ...last[id], ...Object.fromEntries(Object.entries(wanted).filter(([field]) => !kept.includes(field))) };
	if (names.length || cleared) changes++;
	console.log(
		!live
			? `${draft ? 'Publish   ' : 'Create    '} ${id}`
			: names.length
				? `Update     ${id}: ${names.join(', ')}`
				: `Same       ${id}${cleared ? ' (its draft matches, so it is removed)' : ''}`,
	);
}

if (check) {
	console.log(`\nNothing was changed. Run "npm run update" to change these ${changes}.`);
} else if (!changes) {
	console.log('\nAlready up to date.');
} else {
	mkdirSync(local('./backups'), { recursive: true });
	const backup = `./backups/${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
	writeFileSync(local(backup), JSON.stringify(found, null, '\t'));
	// All of it, or none of it.
	await transaction.commit();
	console.log(`\n${changes} published. The versions before this are in seed/${backup.slice(2)}`);
}
if (!check) writeFileSync(memory, JSON.stringify(last, null, '\t'));
