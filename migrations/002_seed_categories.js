exports.up = function (knex) {
  return knex('categories').insert([
    { name: 'Tops', name_fr: 'Hauts', icon: 'shirt', sort_order: 1 },
    { name: 'Bottoms', name_fr: 'Bas', icon: 'pants', sort_order: 2 },
    { name: 'Dresses', name_fr: 'Robes', icon: 'dress', sort_order: 3 },
    { name: 'Shoes', name_fr: 'Chaussures', icon: 'shoe', sort_order: 4 },
    { name: 'Bags', name_fr: 'Sacs', icon: 'bag', sort_order: 5 },
    { name: 'Accessories', name_fr: 'Accessoires', icon: 'accessory', sort_order: 6 },
    { name: 'Traditional', name_fr: 'Tenue traditionnelle', icon: 'traditional', sort_order: 7 },
    { name: 'Sports', name_fr: 'Sport', icon: 'sport', sort_order: 8 },
    { name: 'Other', name_fr: 'Autre', icon: 'other', sort_order: 9 },
  ]);
};

exports.down = function (knex) {
  return knex('categories').del();
};
