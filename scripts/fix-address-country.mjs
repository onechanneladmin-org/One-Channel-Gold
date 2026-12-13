// Saved customer addresses in onegoldDB that have a Malaysian state but country "USA"
// (saved by the old checkout "Add Address" form, which always sent USA) get country "Malaysia".
//
//   node scripts/fix-address-country.mjs            # dry run: lists them
//   node scripts/fix-address-country.mjs --apply    # sets country Malaysia
//   node scripts/fix-address-country.mjs --restore  # puts USA back on the ones this script changed
import dns from 'node:dns';
// This PC's default DNS refuses the SRV lookup for mongodb+srv:// addresses; use public DNS instead.
dns.setServers(['8.8.8.8', '1.1.1.1']);
import mongodb from 'mongodb';
const { MongoClient } = mongodb;

const STATES = [
  'Johor', 'Kedah', 'Kelantan', 'Melaka', 'Negeri Sembilan', 'Pahang', 'Perak', 'Perlis',
  'Pulau Pinang', 'Sabah', 'Sarawak', 'Selangor', 'Terengganu',
  'W.P. Kuala Lumpur', 'W.P. Labuan', 'W.P. Putrajaya',
];
const US = ['USA', 'US', 'United States', 'United States of America'];
const MARK = 'fix-address-country-2026-12-12';

const uri = process.env.MONGO_URI;
if (!uri) {
  console.error('Set MONGO_URI first (a login with write access to onegoldDB).');
  process.exit(1);
}
const mode = process.argv.includes('--apply') ? 'apply' : process.argv.includes('--restore') ? 'restore' : 'dry';

const client = new MongoClient(uri);
try {
  await client.connect();
  const customers = client.db('onegoldDB').collection('Customers');

  if (mode === 'restore') {
    const r = await customers.updateMany(
      { 'addresses.countryFixedBy': MARK },
      { $set: { 'addresses.$[a].country': 'USA' }, $unset: { 'addresses.$[a].countryFixedBy': '' } },
      { arrayFilters: [{ 'a.countryFixedBy': MARK }] },
    );
    console.log(`Customers set back: ${r.modifiedCount}.`);
  } else {
    const match = { region: { $in: STATES }, country: { $in: US } };
    const docs = await customers.find({ addresses: { $elemMatch: match } }, { projection: { emailId: 1, addresses: 1 } }).toArray();
    let n = 0;
    for (const d of docs) {
      for (const a of d.addresses) {
        if (STATES.includes(a.region) && US.includes(a.country)) {
          n++;
          console.log(`- ${a.fullname || ''}: ${a.city || ''}, ${a.region}, ${a.postalCode || ''} (country ${a.country})`);
        }
      }
    }
    console.log(`Saved addresses to fix: ${n}`);
    if (mode === 'dry') {
      console.log('Dry run only. Run again with --apply to set their country to Malaysia.');
    } else if (n) {
      const r = await customers.updateMany(
        { addresses: { $elemMatch: match } },
        { $set: { 'addresses.$[a].country': 'Malaysia', 'addresses.$[a].countryFixedBy': MARK } },
        { arrayFilters: [{ 'a.region': { $in: STATES }, 'a.country': { $in: US } }] },
      );
      console.log(`Country set to Malaysia on ${n} address(es) in ${r.modifiedCount} customer(s).`);
    }
  }
} finally {
  await client.close();
}
