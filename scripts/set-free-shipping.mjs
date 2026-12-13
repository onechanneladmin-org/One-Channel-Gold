// Turns on free insured shipping for the OneGold website so checkout shows a shipping option.
//
// Why: OneGold has no EasyPost account, so the storefront backend answered every Malaysian
// address with "EasyPost credentials missing" (checkout: "No shipping options available").
// This sets OneGold's own shipping mode to "rules" (onegoldDB.ChannelAdminSettings,
// apiName "shippingSettings"; no EasyPost needed) and marks every product freeShipping: true,
// which the rules mode prices as "Free". Only onegoldDB changes; other stores and Nexus are not touched.
//
//   node scripts/set-free-shipping.mjs            # dry run
//   node scripts/set-free-shipping.mjs --apply    # sets it
//   node scripts/set-free-shipping.mjs --restore  # back to before (EasyPost default, freeShipping "")
import dns from 'node:dns';
// This PC's default DNS refuses the SRV lookup for mongodb+srv:// addresses; use public DNS instead.
dns.setServers(['8.8.8.8', '1.1.1.1']);
import mongodb from 'mongodb';
const { MongoClient } = mongodb;

const BATCHES = ['onegold-temple-2026-12-11', 'onegold-watches-2026-12-12'];
const SETTING = { id: 'adminsettings', apiName: 'shippingSettings' };
const MARK = 'set-free-shipping-2026-12-12';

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
  const settings = db.collection('ChannelAdminSettings');
  const products = db.collection('MainDB');

  if (mode === 'restore') {
    const s = await settings.deleteOne({ ...SETTING, createdBy: MARK });
    const p = await products.updateMany(
      { seedBatch: { $in: BATCHES }, freeShippingSetBy: MARK },
      { $set: { 'attributes.freeShipping': '' }, $unset: { freeShippingSetBy: '' } },
    );
    console.log(`Removed shipping setting: ${s.deletedCount}. Products set back: ${p.modifiedCount}.`);
  } else {
    const existing = await settings.findOne(SETTING);
    const total = await products.countDocuments({ seedBatch: { $in: BATCHES } });
    const notFree = await products.countDocuments({ seedBatch: { $in: BATCHES }, 'attributes.freeShipping': { $ne: true } });
    console.log(`Shipping setting now: ${existing ? JSON.stringify(existing.value) : 'none (EasyPost default)'}`);
    console.log(`Products: ${total}, not yet free shipping: ${notFree}`);
    if (existing && existing.createdBy !== MARK) {
      console.error('A shippingSettings row already exists that this script did not create; stopping so it is not overwritten.');
      process.exit(1);
    }
    if (mode === 'dry') {
      console.log('Dry run only. Run again with --apply to set shipping mode "rules" and free shipping on these products.');
    } else {
      await settings.updateOne(
        SETTING,
        { $set: { value: { shippingMode: 'rules', rules: { serviceLabel: 'Free Insured Shipping' } }, updatedOn: new Date(), createdBy: MARK } },
        { upsert: true },
      );
      const p = await products.updateMany(
        { seedBatch: { $in: BATCHES }, 'attributes.freeShipping': { $ne: true } },
        { $set: { 'attributes.freeShipping': true, freeShippingSetBy: MARK } },
      );
      console.log(`Shipping mode set to "rules". Free shipping turned on for ${p.modifiedCount} products.`);
      console.log('The backend re-reads the setting within about a minute.');
    }
  }
} finally {
  await client.close();
}
