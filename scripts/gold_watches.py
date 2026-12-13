"""Build 10 original OneGold gold watches (MainDB format), category WATCHES.

Price in RM = gold weight x karat price per gram x (1 + movement and making %).
Same spot as the jewellery: XAU-MYR 15518.59 / oz (2026-12-11).
Usage: python gold_watches.py sku_urls.json out.json
"""
import json, sys

SPOT_OZ = 15518.59
GRAM = SPOT_OZ / 31.1034768
PURITY = {'22K': 0.916, '18K': 0.750}
PURITY_TXT = {'22K': '916 (91.6%)', '18K': '750 (75%)'}

# (sku, title, karat, gold grams, movement and making %, colour, case size, movement, dial, strap, water resistance, gender, story)
W = [
 ('OG-WT-001', "Men's Classic 18K Gold Dress Watch", '18K', 38.0, 45, 'Yellow Gold', '40 mm', 'Automatic', 'Champagne sunburst with gold baton markers', 'Brown leather strap with 18K gold buckle', '30 m', 'male',
  'A slim round dress watch in solid 18K yellow gold, with a champagne sunburst dial and a brown leather strap.'),
 ('OG-WT-002', "Men's 18K Gold Bracelet Watch", '18K', 135.0, 30, 'Yellow Gold', '41 mm', 'Automatic', 'Gold dial with applied hour markers and date window', 'Solid 18K gold link bracelet with fold-over clasp', '100 m', 'male',
  'A full-gold watch: solid 18K case and a heavy three-row link bracelet, with a gold dial and date window.'),
 ('OG-WT-003', "Women's 18K Gold Petite Bracelet Watch", '18K', 62.0, 35, 'Yellow Gold', '26 mm', 'Quartz', 'Mother-of-pearl with gold dot markers', 'Solid 18K gold fine link bracelet', '30 m', 'female',
  'A small round watch with a mother-of-pearl dial on a fine 18K gold link bracelet.'),
 ('OG-WT-004', "Women's 22K Gold Bangle Watch", '22K', 48.0, 30, 'Yellow Gold', '22 mm', 'Quartz', 'White dial with gold Roman numerals', 'Hinged 22K gold bangle with push clasp', '30 m', 'female',
  'A small oval watch set into a hinged 22K gold bangle, worn like a bracelet.'),
 ('OG-WT-005', "Men's 18K Gold Chronograph Watch", '18K', 145.0, 40, 'Yellow Gold', '42 mm', 'Automatic chronograph', 'Black dial with three gold sub-dials', 'Solid 18K gold link bracelet with fold-over clasp', '100 m', 'male',
  'A sporty chronograph in solid 18K gold, with a black dial, three sub-dials and a tachymeter bezel.'),
 ('OG-WT-006', 'Rectangular 18K Gold Watch with Leather Strap', '18K', 34.0, 45, 'Yellow Gold', '27 x 35 mm', 'Quartz', 'Cream dial with black Roman numerals', 'Black leather strap with 18K gold buckle', '30 m', 'female',
  'A rectangular 18K gold case with a cream dial and Roman numerals, on a black leather strap.'),
 ('OG-WT-007', '18K Rose Gold Moon Phase Watch', '18K', 42.0, 55, 'Rose Gold', '40 mm', 'Automatic with moon phase', 'Deep blue dial with moon phase window', 'Dark brown leather strap with 18K rose gold buckle', '50 m', 'male',
  'A round 18K rose gold watch with a deep blue dial and a moon phase window at six o\'clock.'),
 ('OG-WT-008', "Women's 18K Gold Watch with Diamond Bezel", '18K', 58.0, 60, 'Yellow Gold', '30 mm', 'Quartz', 'Silver dial with diamond hour markers', 'Solid 18K gold link bracelet', '30 m', 'female',
  'A round 18K gold watch with a bezel of 0.48 ct natural diamonds and diamond hour markers.'),
 ('OG-WT-009', "Men's 18K Gold Skeleton Automatic Watch", '18K', 44.0, 60, 'Yellow Gold', '41 mm', 'Automatic, open-worked', 'Open skeleton dial showing the movement', 'Black leather strap with 18K gold buckle', '50 m', 'male',
  'An open-worked dial shows the gold-toned automatic movement inside a solid 18K gold case.'),
 ('OG-WT-010', '18K Gold Pocket Watch with Chain', '18K', 68.0, 40, 'Yellow Gold', '48 mm', 'Manual wind', 'White enamel-style dial with Roman numerals', '18K gold hunter case and 14 in gold chain', 'Not water resistant', 'male',
  'A hunter-case pocket watch in 18K gold with an engraved cover, white dial and a matching gold chain.'),
]
assert len(W) == 10 and len({w[0] for w in W}) == 10


def price(k, g, mc):
    return int(round(g * GRAM * PURITY[k] * (1 + mc / 100) / 10.0) * 10)


def build(urls):
    docs = []
    for sku, title, k, g, mc, colour, case, mvmt, dial, strap, wr, gender, story in W:
        rm = price(k, g, mc)
        url = urls.get(sku)
        files = [{'url': url, 'type': 'image', 'label': None, 'date': {'$date': '2026-12-12T00:00:00.000Z'},
                  'sequence': {'default': 0}}] if url else []
        desc = (f'<p>{story}</p><p>FEATURES<br>• Purity: {k} gold, {PURITY_TXT[k]}<br>• Approx. gold weight: {g} g'
                f'<br>• Case size: {case}<br>• Movement: {mvmt}<br>• Dial: {dial}<br>• Strap / bracelet: {strap}'
                f'<br>• Water resistance: {wr}<br>• Colour: {colour}'
                f'<br>• Hallmarked and certified by OneGold Malaysia<br>• 2-year OneGold warranty'
                f'<br>• Price includes {mc}% for movement and making</p>')
        docs.append({
            'sku': sku, 'mpn': sku, 'brand': 'ONE GOLD', 'productType': 'single',
            'attributes': {
                'title': title, 'description': desc, 'status': 'published', 'category': ['WATCHES'],
                'purity': k, 'item_condition': 'New', 'age_group': 'adults', 'target_gender': gender,
                'tags': f'{k} Gold, Gold Watches, Malaysia, Watches',
                'title_length': len(title), 'description_length': len(desc),
                'variationAttributeKeys': [], 'variationOptionValuesByKey': {}, 'variationsAttributes': {},
                'variationsCount': 0, 'variantsCount': 0, 'variationChildCount': 0,
                'warehouseAllowed': 'true', 'dropshippingAllowed': 'false', 'isAddOns': False,
                'bundleAutoDiscount': False, 'freeShipping': '', 'kitProducts': [], 'shopify_collections': [],
                'serialNumberCount': 0, 'serialNumberData': 'false', 'isBackorderAllowed': ['false'],
                'lastModifiedType': 'catalog', 'lastModifiedBy': 'onegold-demo-seed',
                'createdDate': {'$date': '2026-12-12T00:00:00.000Z'}, 'updatedOn': {'$date': '2026-12-12T00:00:00.000Z'},
            },
            'specifications': {'weight': g, 'color': colour, 'Gold Kt': k, 'Purity': PURITY_TXT[k],
                               'Case Size': case, 'Movement': mvmt, 'Dial': dial, 'Strap': strap,
                               'Water Resistance': wr, 'Making Charge': f'{mc}%'},
            'price': {'default': rm, 'wh1': rm}, 'cost': {'default': 0},
            'files': files, 'totalqty': {'wh1': 2}, 'totalqtySum': 2, 'currentStore': 'wh1',
            'locationqtys': [{'source': 'wh1', 'value': 2, 'location': 'store-default', 'supplier': 'default'}],
            'products': [], 'bundlepackages': {}, 'seo': {}, 'productspecswithoutbox': {}, 'labels': {},
            'core': {}, 'shipping': {}, 'case_qty': {}, 'partnumbers': {}, 'alternateSkus': {'wh1': ['']},
            'genericSku': {}, 'needsSitemapSync': True, 'countedDocumented': {'brandwisecount': True},
            'catalogIds': ['6a7b05472c3b9a89e57db485'], 'seedBatch': 'onegold-watches-2026-12-12',
        })
    return docs


if __name__ == '__main__':
    urls = json.load(open(sys.argv[1], encoding='utf-8')) if len(sys.argv) > 1 else {}
    docs = build(urls)
    out = sys.argv[2] if len(sys.argv) > 2 else 'gold_watches.json'
    json.dump(docs, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    for d in docs:
        print(d['sku'], d['price']['default'], d['attributes']['title'])
