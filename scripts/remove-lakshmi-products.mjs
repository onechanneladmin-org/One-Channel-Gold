// Removes the temple products that have Lakshmi in the title or in the photo.
// A full copy of each is saved to MainDB_lakshmi_backup_20261211 first.
//
//   node scripts/remove-lakshmi-products.mjs            # dry run: lists what it would remove
//   node scripts/remove-lakshmi-products.mjs --apply    # backs up, then removes
//   node scripts/remove-lakshmi-products.mjs --restore  # puts them back
import dns from 'node:dns';
// This PC's default DNS refuses the SRV lookup for mongodb+srv:// addresses; use public DNS instead.
dns.setServers(['8.8.8.8', '1.1.1.1']);
import mongodb from 'mongodb';
const { MongoClient } = mongodb;

const SKUS = [
  // Lakshmi in the title
  'OG-NK-001', 'OG-NK-004', 'OG-CK-001', 'OG-ER-001', 'OG-KD-002', 'OG-CH-003', 'OG-PD-001', 'OG-RG-002',
  // Lakshmi figure in the photo
  'OG-BS-001', 'OG-BG-001', 'OG-WB-001',
];
const BACKUP = 'MainDB_lakshmi_backup_20261211';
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
    const present = new Set((await col.find({ _id: { $in: saved.map((d) => d._id) } }, { projection: { _id: 1 } }).toArray()).map((d) => String(d._id)));
    const back = saved.filter((d) => !present.has(String(d._id)));
    if (back.length) await col.insertMany(back, { ordered: false });
    console.log(`Restored ${back.length} products from ${BACKUP}.`);
  } else {
    const docs = await col.find({ sku: { $in: SKUS } }).toArray();
    console.log(`${docs.length} of ${SKUS.length} Lakshmi products found:`);
    for (const d of docs) console.log(' -', d.sku, '|', d.attributes?.title);
    if (mode === 'dry') {
      console.log('Dry run only. Run again with --apply to back up and remove them.');
    } else if (docs.length) {
      const inBak = new Set((await bak.find({ _id: { $in: docs.map((d) => d._id) } }, { projection: { _id: 1 } }).toArray()).map((d) => String(d._id)));
      const toSave = docs.filter((d) => !inBak.has(String(d._id)));
      if (toSave.length) await bak.insertMany(toSave, { ordered: false });
      const saved = await bak.countDocuments({ _id: { $in: docs.map((d) => d._id) } });
      if (saved !== docs.length) {
        console.error(`Backup has ${saved} of ${docs.length}; nothing removed.`);
        process.exit(1);
      }
      console.log(`Backed up ${docs.length} products to ${BACKUP}.`);
      const r = await col.deleteMany({ _id: { $in: docs.map((d) => d._id) } });
      console.log(`Removed ${r.deletedCount} Lakshmi products.`);
    }
  }
} finally {
  await client.close();
}
