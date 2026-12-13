// Removes the OLD products from onegoldDB.MainDB: every product that is not one of the
// 50 new temple products (seedBatch 'onegold-temple-2026-12-11').
// A full copy of each old product is saved to MainDB_old_backup_20261211 first.
//
//   $env:MONGO_URI = "mongodb+srv://<user>:<password>@<cluster>/"
//   node scripts/remove-old-products.mjs            # dry run: lists what it would remove
//   node scripts/remove-old-products.mjs --apply    # backs up, then removes
//   node scripts/remove-old-products.mjs --restore  # puts the backed-up products back
//
// Orders keep their own copy of title, price and images, so past orders stay readable.
import dns from 'node:dns';
// This PC's default DNS refuses the SRV lookup for mongodb+srv:// addresses; use public DNS instead.
dns.setServers(['8.8.8.8', '1.1.1.1']);
import mongodb from 'mongodb';
const { MongoClient } = mongodb;

const KEEP_BATCH = 'onegold-temple-2026-12-11';
const BACKUP = 'MainDB_old_backup_20261211';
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
    const kept = await col.countDocuments({ seedBatch: KEEP_BATCH });
    if (kept === 0) {
      console.error(`Only ${kept} new products found; stopping so the store is not left empty.`);
      process.exit(1);
    }
    const old = await col.find({ seedBatch: { $ne: KEEP_BATCH } }).toArray();
    const byBrand = {};
    for (const d of old) byBrand[d.brand || '(none)'] = (byBrand[d.brand || '(none)'] || 0) + 1;
    console.log(`${kept} new products stay. ${old.length} old products to remove:`, byBrand);

    if (mode === 'dry') {
      for (const d of old) console.log(' -', d.sku, '|', d.attributes?.title);
      console.log('Dry run only. Run again with --apply to back up and remove them.');
    } else if (old.length) {
      const inBak = new Set((await bak.find({ _id: { $in: old.map((d) => d._id) } }, { projection: { _id: 1 } }).toArray()).map((d) => String(d._id)));
      const toSave = old.filter((d) => !inBak.has(String(d._id)));
      if (toSave.length) await bak.insertMany(toSave, { ordered: false });
      const saved = await bak.countDocuments({ _id: { $in: old.map((d) => d._id) } });
      if (saved !== old.length) {
        console.error(`Backup has ${saved} of ${old.length}; nothing removed.`);
        process.exit(1);
      }
      console.log(`Backed up ${old.length} products to ${BACKUP}.`);
      const r = await col.deleteMany({ _id: { $in: old.map((d) => d._id) } });
      console.log(`Removed ${r.deletedCount} old products.`);
    }
  }
} finally {
  await client.close();
}
