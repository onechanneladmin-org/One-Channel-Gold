// Replaces the shop's category list (onegoldDB.FinalCatalogKeywords) with the gold categories
// the products actually use. The old rows (APPAREL & ACCESSORIES, JEWELRY, EARRINGS, WILDLIFE)
// are saved to FinalCatalogKeywords_backup_20261211 first.
//
//   node scripts/set-gold-categories.mjs            # dry run
//   node scripts/set-gold-categories.mjs --apply    # backs up, then replaces
//   node scripts/set-gold-categories.mjs --restore  # puts the old list back
import dns from 'node:dns';
// This PC's default DNS refuses the SRV lookup for mongodb+srv:// addresses; use public DNS instead.
dns.setServers(['8.8.8.8', '1.1.1.1']);
import mongodb from 'mongodb';
const { MongoClient } = mongodb;

const CATEGORIES = ['NECKLACES', 'BRACELETS', 'EARRINGS', 'CHAINS', 'PENDANTS', 'RINGS'];
const BACKUP = 'FinalCatalogKeywords_backup_20261211';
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
  const col = db.collection('FinalCatalogKeywords');
  const bak = db.collection(BACKUP);

  if (mode === 'restore') {
    const saved = await bak.find({}).toArray();
    if (!saved.length) {
      console.error('Backup is empty; nothing restored.');
      process.exit(1);
    }
    await col.deleteMany({});
    await col.insertMany(saved);
    console.log(`Restored ${saved.length} category rows.`);
  } else {
    const current = await col.find({}).toArray();
    console.log('Now:', current.map((d) => `${d.parent} > ${d.children}`).join(' | '));
    console.log('New:', CATEGORIES.map((c) => `CATEGORY > ${c}`).join(' | '));
    if (mode === 'dry') {
      console.log('Dry run only. Run again with --apply to replace.');
    } else {
      if ((await bak.countDocuments({})) === 0) await bak.insertMany(current);
      if ((await bak.countDocuments({})) < current.length) {
        console.error('Backup incomplete; nothing changed.');
        process.exit(1);
      }
      await col.deleteMany({});
      await col.insertMany(CATEGORIES.map((c) => ({ parent: 'CATEGORY', children: c })));
      console.log(`Backed up ${current.length} rows to ${BACKUP}; category list is now ${CATEGORIES.join(', ')}.`);
    }
  }
} finally {
  await client.close();
}
