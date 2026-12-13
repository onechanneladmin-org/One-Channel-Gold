// The home page hero text is saved in the 1CA Website Builder (onegoldDB.WebsitePageRevision),
// and that saved text overrides the code. The page published on 10 Dec still says
// "Trade physical gold ..."; this sets the hero to "Trade physical and paper gold ..."
// in the home page's published and draft revisions (nothing else in the page changes).
//
//   node scripts/set-hero-text.mjs            # dry run
//   node scripts/set-hero-text.mjs --apply    # sets the new text
//   node scripts/set-hero-text.mjs --restore  # puts the previous text back
import dns from 'node:dns';
// This PC's default DNS refuses the SRV lookup for mongodb+srv:// addresses; use public DNS instead.
dns.setServers(['8.8.8.8', '1.1.1.1']);
import mongodb from 'mongodb';
const { MongoClient } = mongodb;

const NEW_TEXT =
  'Trade physical and paper gold with live market pricing, certified assaying, insured custody, and gold-backed loans — all orchestrated through OneChannelAdmin.';
const SECTION_ID = 'default-gold-hero';
const MARK = 'set-hero-text-2026-12-13';

const uri = process.env.MONGO_URI;
if (!uri) {
  console.error('Set MONGO_URI first (a login with write access to onegoldDB).');
  process.exit(1);
}
const mode = process.argv.includes('--apply') ? 'apply' : process.argv.includes('--restore') ? 'restore' : 'dry';

const client = new MongoClient(uri);
try {
  await client.connect();
  const db = client.db('onegoldDB');
  const home = await db.collection('WebsitePage').findOne({ slug: '/' });
  if (!home) throw new Error('No home page (slug "/") in WebsitePage.');
  const ids = [...new Set([home.publishedRevisionId, home.draftRevisionId].filter(Boolean))];
  const revs = db.collection('WebsitePageRevision');

  for (const id of ids) {
    const rev = await revs.findOne({ _id: new mongodb.ObjectId(String(id)) });
    if (!rev) { console.log(`Revision ${id}: not found, skipped`); continue; }
    const i = (rev.document?.sections || []).findIndex((s) => s.id === SECTION_ID);
    if (i < 0) { console.log(`Revision ${id}: no hero section, skipped`); continue; }
    const path = `document.sections.${i}.content.text`;
    const current = rev.document.sections[i].content?.text;
    const label = id === String(home.publishedRevisionId) ? 'published' : 'draft';

    if (mode === 'restore') {
      if (!rev.heroTextBackup || rev.heroTextBackup.by !== MARK) { console.log(`${label}: nothing to restore`); continue; }
      await revs.updateOne({ _id: rev._id }, { $set: { [path]: rev.heroTextBackup.text }, $unset: { heroTextBackup: '' } });
      console.log(`${label}: hero text put back`);
    } else {
      console.log(`${label}: now "${current}"`);
      if (current === NEW_TEXT) { console.log(`${label}: already the new text`); continue; }
      if (mode === 'apply') {
        await revs.updateOne(
          { _id: rev._id },
          { $set: { [path]: NEW_TEXT, heroTextBackup: { by: MARK, text: current } } },
        );
        console.log(`${label}: hero text set to "physical and paper gold"`);
      }
    }
  }
  if (mode === 'dry') console.log('Dry run only. Run again with --apply to change the hero text.');
} finally {
  await client.close();
}
