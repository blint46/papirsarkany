import { defineQuery } from "groq";

export const getAllKitesQuery = defineQuery(
  `*[_type == 'kite'] { ..., image { ..., asset -> { url, metadata } } } | order(price asc)`,
);

export const getKiteBySlugQuery = defineQuery(
  `*[_type == 'kite' && slug.current == $slug] { ..., image { ..., asset-> { url, metadata } } }[0]`,
);

export const getAllRodsQuery = defineQuery(
  `*[_type == 'rod'] { ..., image { ..., asset-> { url, metadata } } } | order(name asc)`,
);

export const getAllReelsQuery = defineQuery(
  `*[_type == 'reel'] { ..., image { ..., asset-> { url, metadata } } } | order(name asc)`,
);

export const getAllTwinesQuery = defineQuery(
  `*[_type == 'twine'] { ..., image { ..., asset-> { url, metadata } } } | order(name asc)`,
);

export const getAllNewsQuery = defineQuery(
  `*[_type == 'news'] | order(_createdAt desc)`,
);

export const getProductByIdQuery = defineQuery(
  `*[_type in ['kite','rod', 'reel', 'twine' ] && _id == $id] { _id, _type, slug}[0]`,
);

export const getProductsByIdsQuery = defineQuery(
  `*[_type in ['kite', 'rod', 'reel', 'twine'] && _id in $ids] {
    _id,
    _type,
    name,
    price,
    pricePerMeter,
    diameters,
    packageInfo,
    slug
  }`,
);

export const getContactQuery = defineQuery(
  `*[_type == 'contact']{..., "fullAddress": address.postCode + " " + address.city + " " + address.street + " " + address.streetNo }[0]`,
);
