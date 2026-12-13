// Adds the 50 OneGold temple / traditional gold products to onegoldDB.MainDB.
// Needs a MongoDB login that can WRITE to onegoldDB.
//
//   $env:MONGO_URI = "mongodb+srv://<user>:<password>@<cluster>/"
//   node scripts/seed-temple-products.mjs            # dry run: shows what it would add
//   node scripts/seed-temple-products.mjs --apply    # adds them
//   node scripts/seed-temple-products.mjs --remove   # takes them out again (seedBatch tag)
//
// Skips any SKU that already exists, so running it twice adds nothing twice.
import { readFileSync } from 'node:fs';
import dns from 'node:dns';
// This PC's default DNS refuses the SRV lookup for mongodb+srv:// addresses; use public DNS instead.
dns.setServers(['8.8.8.8', '1.1.1.1']);
import mongodb from 'mongodb';
const { MongoClient, BSON } = mongodb;
const { EJSON } = BSON;

const BATCH = 'onegold-temple-2026-12-11';
const uri = process.env.MONGO_URI;
if (!uri) {
  console.error('Set MONGO_URI first (a login with write access to onegoldDB).');
  process.exit(1);
}
const mode = process.argv.includes('--apply') ? 'apply' : process.argv.includes('--remove') ? 'remove' : 'dry';
const docs = EJSON.parse(readFileSync(new URL('./temple-products.json', import.meta.url), 'utf8'));

const client = new MongoClient(uri);
try {
  await client.connect();
  const col = client.db('onegoldDB').collection('MainDB');

  if (mode === 'remove') {
    const r = await col.deleteMany({ seedBatch: BATCH });
    console.log(`Removed ${r.deletedCount} products tagged ${BATCH}.`);
  } else {
    const skus = docs.map((d) => d.sku);
    const existing = new Set((await col.find({ sku: { $in: skus } }, { projection: { sku: 1 } }).toArray()).map((d) => d.sku));
    const toAdd = docs.filter((d) => !existing.has(d.sku));
    console.log(`${docs.length} products in file, ${existing.size} already in onegoldDB, ${toAdd.length} to add.`);
    if (mode === 'apply' && toAdd.length) {
      const r = await col.insertMany(toAdd, { ordered: false });
      console.log(`Added ${r.insertedCount} products.`);
    } else if (mode === 'dry') {
      console.log('Dry run only. Run again with --apply to add them.');
    }
    const brand = await col.findOne({ brand: 'ONE GOLD' }, { projection: { _id: 1 } });
    if (!brand) console.log('Note: no ONE GOLD brand row found.');
  }
} finally {
  await client.close();
}
