/**
 * Everything here was checked against costumeannex.com, the Facebook page and
 * awalkthrutimevintage.com. Change it here and it changes across the site.
 */
export const BUSINESS = {
  name: 'Costume Annex',
  sister: 'A Walk Thru Time Vintage Boutique',
  owner: 'Linda B.',
  phone: '805-444-1012',
  phoneHref: 'tel:+18054441012',
  email: 'lindybebe@msn.com',
  street: '1169 E. Thousand Oaks Blvd.',
  city: 'Thousand Oaks',
  region: 'CA',
  zip: '91362',
  landmark: 'Off Rancho, next to Starbucks',
  website: 'https://www.costumeannex.com/',
  vintageShop: 'https://awalkthrutimevintage.com/',
  murderMystery: 'http://www.murdermysterypartiesbycostumeannex.com',
  facebook: 'https://www.facebook.com/Costumeannexandvintage/',
  instagram: 'https://www.instagram.com/costumeannex/',
  rentalFrom: 45,
  rentalTo: 125,
} as const;

export const ADDRESS_LINE = `${BUSINESS.street}, ${BUSINESS.city}, ${BUSINESS.region} ${BUSINESS.zip}`;

export const DIRECTIONS_URL = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
  `Costume Annex, ${ADDRESS_LINE}`,
)}`;

export const MAP_EMBED_URL = `https://www.google.com/maps?q=${encodeURIComponent(
  `Costume Annex, ${ADDRESS_LINE}`,
)}&z=15&output=embed`;

export const FACEBOOK_EMBED_URL = (width: number) =>
  `https://www.facebook.com/plugins/page.php?href=${encodeURIComponent(
    BUSINESS.facebook,
  )}&tabs=timeline&width=${width}&height=720&small_header=false&adapt_container_width=true&hide_cover=false&show_facepile=false`;

/**
 * Inquiries are delivered by FormSubmit (no account needed). The first message
 * sent from a new domain triggers a one-time activation email to this inbox.
 * Set VITE_INQUIRY_ENDPOINT to use another form service.
 */
export const INQUIRY_ENDPOINT: string =
  import.meta.env.VITE_INQUIRY_ENDPOINT || `https://formsubmit.co/ajax/${BUSINESS.email}`;

/**
 * Leave empty to use the public FLUX.2 [klein] demo service. For launch, point
 * this at the store's own server: POST multipart { person, costume, prompt, seed }
 * and return an image, or JSON { image: "https://… or data:…" }.
 */
export const TRYON_ENDPOINT: string = import.meta.env.VITE_TRYON_ENDPOINT || '';
