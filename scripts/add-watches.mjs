// Adds the 10 OneGold gold watches to onegoldDB.MainDB and a WATCHES row to the shop's
// category filter (onegoldDB.FinalCatalogKeywords).
// Needs a MongoDB login that can WRITE to onegoldDB, in $env:MONGO_URI.
//
//   node scripts/add-watches.mjs            # dry run: shows what it would add
//   node scripts/add-watches.mjs --apply    # adds the watches and the WATCHES category
//   node scripts/add-watches.mjs --remove   # takes the watches and the WATCHES category out again
//
// Skips any SKU that already exists, so running it twice adds nothing twice.
import { readFileSync } from 'node:fs';
import dns from 'node:dns';
// This PC's default DNS refuses the SRV lookup for mongodb+srv:// addresses; use public DNS instead.
dns.setServers(['8.8.8.8', '1.1.1.1']);
import mongodb from 'mongodb';
const { MongoClient, BSON } = mongodb;
const { EJSON } = BSON;

const BATCH = 'onegold-watches-2026-12-12';
const CATEGORY = { parent: 'CATEGORY', children: 'WATCHES' };
const uri = process.env.MONGO_URI;
if (!uri) {
  console.error('Set MONGO_URI first (a login with write access to onegoldDB).');
  process.exit(1);
}
const mode = process.argv.includes('--apply') ? 'apply' : process.argv.includes('--remove') ? 'remove' : 'dry';
const docs = EJSON.parse(readFileSync(new URL('./watch-products.json', import.meta.url), 'utf8'));

const client = new MongoClient(uri);
try {
  await client.connect();
  const db = client.db('onegoldDB');
  const col = db.collection('MainDB');
  const cats = db.collection('FinalCatalogKeywords');

  if (mode === 'remove') {
    const r = await col.deleteMany({ seedBatch: BATCH });
    const c = await cats.deleteMany(CATEGORY);
    console.log(`Removed ${r.deletedCount} watches tagged ${BATCH} and ${c.deletedCount} WATCHES category row.`);
  } else {
    const skus = docs.map((d) => d.sku);
    const existing = new Set((await col.find({ sku: { $in: skus } }, { projection: { sku: 1 } }).toArray()).map((d) => d.sku));
    const toAdd = docs.filter((d) => !existing.has(d.sku));
    const hasCat = await cats.findOne(CATEGORY);
    console.log(`${docs.length} watches in file, ${existing.size} already in onegoldDB, ${toAdd.length} to add.`);
    for (const d of toAdd) console.log(` - ${d.sku} | ${d.attributes.title} | RM ${d.price.default}`);
    console.log(hasCat ? 'WATCHES category already in the filter.' : 'WATCHES category will be added to the filter.');
    if (mode === 'apply') {
      if (toAdd.length) {
        const r = await col.insertMany(toAdd, { ordered: false });
        console.log(`Added ${r.insertedCount} watches.`);
      }
      if (!hasCat) {
        await cats.insertOne({ ...CATEGORY });
        console.log('Added WATCHES to the category filter.');
      }
    } else {
      console.log('Dry run only. Run again with --apply to add them.');
    }
  }
} finally {
  await client.close();
}
