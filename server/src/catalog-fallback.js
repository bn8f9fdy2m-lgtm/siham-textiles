// Read-only catalogue used when the deployment has no database attached yet.
//
// The live shop normally reads products from Supabase. On a fresh Vercel
// deployment without SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY, serving this
// small seed catalogue keeps the storefront complete instead of showing an
// error. Admin writes and new orders stay disabled until Supabase is connected.
//
// Replace these rows by connecting Supabase and running:
//   npm run migrate-supabase

export const fallbackProducts = [
  {
    id: 1,
    name: 'Piece 01',
    description:
      'A new dirac from the house, photographed and named soon. Hand finished fabric, a soft drape and considered detailing: message us on WhatsApp for early sizing and colour notes.',
    price_cents: 1200000,
    compare_at_cents: null,
    image_url: null,
    category: 'New Arrival',
    stock: 0,
    sold_out: 1,
    active: 1,
    sort_order: 1,
    created_at: '2026-12-05 12:25:55',
    updated_at: '2026-12-08 07:17:01',
  },
  {
    id: 2,
    name: 'Piece 02',
    description:
      'Part of the signature edit. Full fabric notes, measurements and photography are on their way. Contact the house to be notified when this piece returns.',
    price_cents: 1200000,
    compare_at_cents: 1500000,
    image_url: null,
    category: 'New Arrival',
    stock: 0,
    sold_out: 1,
    active: 1,
    sort_order: 1,
    created_at: '2026-12-05 12:25:55',
    updated_at: '2026-12-08 07:17:01',
  },
  {
    id: 3,
    name: 'Piece 03',
    description:
      'An embroidered dirac in the making. Detailed photography and the final name will be added shortly. Hand finished in Addis Ababa and delivered across Ethiopia.',
    price_cents: 850000,
    compare_at_cents: null,
    image_url: null,
    category: 'New Arrival',
    stock: 6,
    sold_out: 0,
    active: 1,
    sort_order: 3,
    created_at: '2026-12-05 12:25:55',
    updated_at: '2026-12-06 20:41:54',
  },
  {
    id: 4,
    name: 'Piece 04',
    description:
      'A celebration piece, soon to be revealed. Rich fabric, a graceful fall and subtle shine. Reserve early through WhatsApp: sizes are limited.',
    price_cents: 1200000,
    compare_at_cents: null,
    image_url: null,
    category: 'New Arrival',
    stock: 2,
    sold_out: 0,
    active: 1,
    sort_order: 4,
    created_at: '2026-12-05 12:25:55',
    updated_at: '2026-12-08 07:17:01',
  },
  {
    id: 5,
    name: 'Piece 05',
    description:
      'A limited house piece. Photography and full details are coming soon. Join the waitlist on WhatsApp and we will let you know when it is available again.',
    price_cents: 1450000,
    compare_at_cents: null,
    image_url: null,
    category: 'Limited',
    stock: 0,
    sold_out: 1,
    active: 1,
    sort_order: 5,
    created_at: '2026-12-05 12:25:55',
    updated_at: '2026-12-05 12:25:55',
  },
  {
    id: 6,
    name: 'Piece 06',
    description:
      'A lighter dirac for everyday elegance. The final name and imagery are being prepared. Cash on delivery available.',
    price_cents: 780000,
    compare_at_cents: null,
    image_url: null,
    category: 'New Arrival',
    stock: 8,
    sold_out: 0,
    active: 1,
    sort_order: 6,
    created_at: '2026-12-05 12:25:55',
    updated_at: '2026-12-05 12:25:55',
  },
]
