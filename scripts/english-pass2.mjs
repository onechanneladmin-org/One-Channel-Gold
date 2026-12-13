// Second English pass on the temple products: removes the last non-English and
// religious/regional words (Ganesha, temple) from titles, descriptions and tags.
// The current title, description and tags of each changed product are saved to
// MainDB_english2_backup_20261212 first, so --restore puts them back.
//
//   node scripts/english-pass2.mjs            # dry run: lists the changes
//   node scripts/english-pass2.mjs --apply    # backs up, then changes
//   node scripts/english-pass2.mjs --restore  # puts the saved fields back
import dns from 'node:dns';
// This PC's default DNS refuses the SRV lookup for mongodb+srv:// addresses; use public DNS instead.
dns.setServers(['8.8.8.8', '1.1.1.1']);
import mongodb from 'mongodb';
const { MongoClient } = mongodb;

const BATCH = 'onegold-temple-2026-12-11';
const BACKUP = 'MainDB_english2_backup_20261212';

// Whole-text replacements per product: [field, old, new]
const EXACT = {
  'OG-NK-010': [
    ['title', 'Long Coin Necklace with Ganesha Pendant', 'Long Coin Necklace with Elephant Pendant'],
    ['intro', 'Ganesha coins hang from a woven rope chain, ending in a domed Ganesha pendant.', 'Coins with an elephant design hang from a woven rope chain, ending in a domed elephant pendant.'],
  ],
  'OG-PD-002': [
    ['title', 'Ganesha Pendant with Red Stone Arch', 'Elephant Pendant with Red Stone Arch'],
    ['intro', 'A Ganesha pendant set in an arch of red stones.', 'An elephant pendant set in an arch of red stones.'],
  ],
  'OG-NK-005': [
    ['title', 'Lotus Bud Temple Necklace', 'Lotus Bud Necklace'],
    ['intro', 'Closed lotus buds link into a medium-length temple necklace that sits just below the collarbone.', 'Closed lotus buds link into a medium-length necklace that sits just below the collarbone.'],
  ],
  'OG-ER-008': [
    ['intro', 'Swan drops hanging from a round temple stud.', 'Swan drops hanging from a round gold stud.'],
  ],
};
// Every product's tags: "Temple Jewellery" -> "Traditional Jewellery"
const TAG_FROM = 'Temple Jewellery';
const TAG_TO = 'Traditional Jewellery';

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
  const col = db.collection('MainDB');
  const bak = db.collection(BACKUP);

  if (mode === 'restore') {
    const saved = await bak.find({}).toArray();
    for (const s of saved) {
      await col.updateOne(
        { _id: s._id },
        { $set: { 'attributes.title': s.title, 'attributes.title_length': s.title.length, 'attributes.description': s.description, 'attributes.description_length': s.description.length, 'attributes.tags': s.tags } },
      );
    }
    console.log(`Restored ${saved.length} products from ${BACKUP}.`);
  } else {
    const docs = await col.find({ seedBatch: BATCH }).toArray();
    let changed = 0;
    for (const doc of docs) {
      const a = doc.attributes || {};
      let title = a.title || '';
      let description = a.description || '';
      let tags = a.tags || '';
      const notes = [];
      for (const [field, from, to] of EXACT[doc.sku] || []) {
        if (field === 'title' && title === from) { title = to; notes.push(`title -> "${to}"`); }
        if (field === 'intro' && description.includes(`<p>${from}</p>`)) { description = description.replace(`<p>${from}</p>`, `<p>${to}</p>`); notes.push(`intro -> "${to}"`); }
      }
      if (tags.includes(TAG_FROM)) { tags = tags.replace(TAG_FROM, TAG_TO); notes.push('tags'); }
      if (!notes.length) continue;
      console.log(` - ${doc.sku}: ${notes.join('; ')}`);
      if (mode === 'apply') {
        if (!(await bak.findOne({ _id: doc._id }))) {
          await bak.insertOne({ _id: doc._id, sku: doc.sku, title: a.title || '', description: a.description || '', tags: a.tags || '' });
        }
        await col.updateOne(
          { _id: doc._id },
          { $set: { 'attributes.title': title, 'attributes.title_length': title.length, 'attributes.description': description, 'attributes.description_length': description.length, 'attributes.tags': tags, 'attributes.updatedOn': new Date(), needsSitemapSync: true } },
        );
        changed++;
      }
    }
    console.log(mode === 'dry' ? 'Dry run only. Run again with --apply to change.' : `Updated ${changed} products (originals saved to ${BACKUP}).`);
  }
} finally {
  await client.close();
}
