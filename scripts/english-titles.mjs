// Renames the temple products to plain English titles and descriptions (no South Indian terms such as
// haaram, kasu mala, jhumka, kada, nakshi, kemp, attigai, chandbali, annapakshi).
// Each entry keeps the old title, so --restore puts it back.
//
//   node scripts/english-titles.mjs            # dry run: lists old -> new
//   node scripts/english-titles.mjs --apply    # renames
//   node scripts/english-titles.mjs --restore  # puts the old titles back
import dns from 'node:dns';
// This PC's default DNS refuses the SRV lookup for mongodb+srv:// addresses; use public DNS instead.
dns.setServers(['8.8.8.8', '1.1.1.1']);
import mongodb from 'mongodb';
const { MongoClient } = mongodb;

// sku: [old title, new title]
const TITLES = {
  'OG-BG-002': ['Nakshi Work Bangles (Pair)', 'Hand-Engraved Gold Bangles (Pair)'],
  'OG-BG-003': ['Peacock Broad Bangles (Pair)', 'Wide Peacock Bangles (Pair)'],
  'OG-BG-004': ['Kemp Stone Bridal Bangles (Pair)', 'Red Stone Bridal Bangles (Pair)'],
  'OG-BG-005': ['Daily Wear Machine-Cut Bangles (Set of 4)', 'Diamond-Cut Everyday Bangles (Set of 4)'],
  'OG-BS-003': ['Kasu Mala Bridal Set with Jhumkas', 'Gold Coin Bridal Necklace and Earring Set'],
  'OG-CH-002': ['Rope Chain', 'Gold Rope Chain'],
  'OG-CK-002': ['Kemp Floral Attigai Choker', 'Red Stone Floral Choker'],
  'OG-CK-003': ['Bridal Polki-Style Gold Choker', 'Bridal Uncut-Stone Gold Choker'],
  'OG-CK-004': ['Mango Motif Gold Choker', 'Paisley Motif Gold Choker'],
  'OG-ER-002': ['Peacock Chandbali Earrings', 'Peacock Crescent Earrings'],
  'OG-ER-003': ['Grand Bridal Jhumkas with Ear Chain', 'Grand Bridal Bell Earrings with Ear Chain'],
  'OG-ER-004': ['Coin Drop Jhumkas', 'Coin Drop Bell Earrings'],
  'OG-ER-005': ['Lotus Stud and Jhumka Earrings', 'Lotus Stud and Bell Drop Earrings'],
  'OG-ER-006': ['Kemp Stone Chandbalis', 'Red and Green Stone Crescent Earrings'],
  'OG-ER-007': ['Filigree Dome Jhumkas', 'Filigree Dome Earrings'],
  'OG-ER-008': ['Annapakshi Drop Earrings', 'Swan Drop Earrings'],
  'OG-KD-001': ['Lion Head Gold Kada', 'Lion Head Gold Cuff Bracelet'],
  'OG-KD-003': ["Men's Hammered Gold Kada", "Men's Hammered Gold Cuff Bracelet"],
  'OG-KD-004': ['Twisted Rope Kada', 'Twisted Rope Cuff Bracelet'],
  'OG-NK-002': ['Peacock Mango Mala Long Necklace', 'Peacock and Paisley Long Necklace'],
  'OG-NK-003': ['Kasu Mala Coin Necklace', 'Gold Coin Necklace'],
  'OG-NK-006': ['Nakshi Ball Bead Mala', 'Hand-Engraved Gold Bead Necklace'],
  'OG-NK-007': ['Kemp Stone Guttapusalu Necklace', 'Red and Green Stone Pearl Cluster Necklace'],
  'OG-NK-009': ['Rudraksha Gold Bead Mala', 'Gold-Capped Bead Necklace'],
  'OG-NK-010': ['Ganesha Coin Long Haaram', 'Long Coin Necklace with Ganesha Pendant'],
  'OG-NK-011': ['Floral Jaali Collar Necklace', 'Floral Lattice Collar Necklace'],
  'OG-NK-012': ['Annapakshi Temple Haaram', 'Swan Link Long Necklace'],
  'OG-PD-002': ['Ganesha Temple Pendant', 'Ganesha Pendant with Red Stone Arch'],
  'OG-PD-003': ['Mango Pendant with Pearl Drops', 'Paisley Pendant with Pearl Drops'],
};

// sku: [old first paragraph, new first paragraph] of the description
const INTROS = {
  'OG-BG-002': ['Hand-chased nakshi bangles with a beaded rim.', 'Hand-engraved gold bangles with a beaded rim.'],
  'OG-BG-004': ['Bridal bangles set with red kemp stones between gold flowers.', 'Bridal bangles set with red stones between gold flowers.'],
  'OG-BS-002': ['A peacock long necklace with matching peacock chandbali earrings.', 'A long peacock necklace with matching peacock crescent earrings.'],
  'OG-BS-003': ['A kasu mala coin necklace paired with coin-drop jhumkas.', 'A gold coin necklace paired with coin-drop bell earrings.'],
  'OG-CK-002': ['An attigai choker of linked kemp flowers with a gold bead fringe.', 'A choker of linked red-stone flowers with a gold bead fringe.'],
  'OG-CK-004': ['Small mango motifs set side by side into a flexible, close-fitting choker.', 'Small paisley motifs set side by side into a flexible, close-fitting choker.'],
  'OG-ER-002': ['Crescent chandbalis with a peacock at the centre and seed-pearl drops.', 'Crescent earrings with a peacock at the centre and seed-pearl drops.'],
  'OG-ER-003': ['Large three-tier jhumkas with a detachable maatal (ear chain).', 'Large three-tier bell earrings with a detachable ear chain.'],
  'OG-ER-004': ['Jhumkas edged with tiny gold coins that move as you walk.', 'Bell earrings edged with tiny gold coins that move as you walk.'],
  'OG-ER-005': ['A lotus stud above a dome jhumka, light enough for daily wear.', 'A lotus stud above a dome-shaped bell drop, light enough for daily wear.'],
  'OG-ER-006': ['Red and green kemp chandbalis with a bead border.', 'Crescent earrings set with red and green stones, with a bead border.'],
  'OG-ER-008': ['Annapakshi drops hanging from a round temple stud.', 'Swan drops hanging from a round temple stud.'],
  'OG-KD-001': ['A heavy open kada with twin lion heads at the ends.', 'A heavy open cuff bracelet with twin lion heads at the ends.'],
  'OG-KD-003': ['A solid hammered kada with a comfortable rounded inner edge.', 'A solid hammered cuff bracelet with a comfortable rounded inner edge.'],
  'OG-KD-004': ['A rope-twist kada with flat polished ends.', 'A rope-twist cuff bracelet with flat polished ends.'],
  'OG-NK-002': ['Mango (kairi) motifs alternate with paired peacocks, with a centre pendant of a peacock in full display.', 'Paisley motifs alternate with paired peacocks, with a centre pendant of a peacock in full display.'],
  'OG-NK-003': ['A classic kasu mala: rows of embossed coins overlapping on a soft, flexible base.', 'A classic coin necklace: rows of embossed coins overlapping on a soft, flexible base.'],
  'OG-NK-006': ['Hand-chased nakshi gold beads graduate from small at the clasp to large at the centre.', 'Hand-engraved gold beads graduate from small at the clasp to large at the centre.'],
  'OG-NK-007': ['A guttapusalu necklace with clusters of seed-pearl drops under red and green kemp settings.', 'Clusters of seed-pearl drops hang under red and green stone settings.'],
  'OG-NK-008': ['Facing swans frame a central medallion, finished with a row of tiny gold ghungroo.', 'Facing swans frame a central medallion, finished with a row of tiny gold bells.'],
  'OG-NK-009': ['Gold-capped rudraksha-style beads alternate with plain gold spacers on a sturdy chain.', 'Gold-capped textured beads alternate with plain gold spacers on a sturdy chain.'],
  'OG-NK-011': ['A light, open jaali (lattice) collar with repeating six-petal flowers.', 'A light, open lattice collar with repeating six-petal flowers.'],
  'OG-NK-012': ['Annapakshi (mythical swan) links joined by gold balls, with a matching annapakshi pendant.', 'Swan links joined by gold balls, with a matching swan pendant.'],
  'OG-PD-002': ['A Ganesha pendant set in a kemp-stone arch.', 'A Ganesha pendant set in an arch of red stones.'],
  'OG-PD-003': ['A large mango pendant edged with seed pearls.', 'A large paisley pendant edged with seed pearls.'],
};

// Finish wording, in the description's FEATURES list and in specifications.Finish
const FINISHES = {
  'Nakshi hand-chased': 'Hand-engraved',
  'Antique with kemp stones': 'Antique with red stones',
  'Antique with kemp and pearl drops': 'Antique with coloured stones and pearl drops',
};

const uri = process.env.MONGO_URI;
if (!uri) {
  console.error('Set MONGO_URI first (a login with write access to onegoldDB).');
  process.exit(1);
}
const mode = process.argv.includes('--apply') ? 'apply' : process.argv.includes('--restore') ? 'restore' : 'dry';

const client = new MongoClient(uri);
try {
  await client.connect();
  const col = client.db('onegoldDB').collection('MainDB');
  const back = mode === 'restore';
  const swap = (pair) => (back ? [pair[1], pair[0]] : pair);
  const finishPairs = Object.entries(FINISHES).map(swap);
  const docs = await col.find({ seedBatch: 'onegold-temple-2026-12-11' }).toArray();
  let changed = 0;
  for (const doc of docs) {
    const set = {};
    const notes = [];
    const t = TITLES[doc.sku] && swap(TITLES[doc.sku]);
    if (t && doc.attributes?.title === t[0]) {
      set['attributes.title'] = t[1];
      set['attributes.title_length'] = t[1].length;
      notes.push(`title "${t[0]}" -> "${t[1]}"`);
    }
    let desc = doc.attributes?.description || '';
    const i = INTROS[doc.sku] && swap(INTROS[doc.sku]);
    if (i && desc.includes(`<p>${i[0]}</p>`)) {
      desc = desc.replace(`<p>${i[0]}</p>`, `<p>${i[1]}</p>`);
      notes.push(`intro -> "${i[1]}"`);
    }
    for (const [from, to] of finishPairs) {
      if (desc.includes(`• Finish: ${from}<br>`)) desc = desc.replace(`• Finish: ${from}<br>`, `• Finish: ${to}<br>`);
      if (doc.specifications?.Finish === from) {
        set['specifications.Finish'] = to;
        notes.push(`finish "${from}" -> "${to}"`);
      }
    }
    if (desc !== (doc.attributes?.description || '')) {
      set['attributes.description'] = desc;
      set['attributes.description_length'] = desc.length;
    }
    if (!notes.length && !set['attributes.description']) continue;
    console.log(` - ${doc.sku}: ${notes.join('; ')}`);
    if (mode !== 'dry') {
      set['attributes.updatedOn'] = new Date();
      set.needsSitemapSync = true;
      await col.updateOne({ _id: doc._id }, { $set: set });
      changed++;
    }
  }
  console.log(mode === 'dry' ? 'Dry run only. Run again with --apply to rename.' : `Updated ${changed} products.`);
} finally {
  await client.close();
}
