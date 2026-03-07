exports.up = function (knex) {
  return knex.schema
    // Users
    .createTable('users', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.string('phone', 20).notNullable().unique();
      table.string('name', 100);
      table.string('photo_url');
      table.string('city', 100);
      table.string('quartier', 100);
      table.float('latitude');
      table.float('longitude');
      table.text('bio');
      table.integer('points').defaultTo(0);
      table.float('rating').defaultTo(0);
      table.integer('rating_count').defaultTo(0);
      table.integer('sales_count').defaultTo(0);
      table.boolean('is_verified').defaultTo(false);
      table.boolean('is_admin').defaultTo(false);
      table.boolean('is_banned').defaultTo(false);
      table.timestamp('created_at').defaultTo(knex.fn.now());
      table.timestamp('updated_at').defaultTo(knex.fn.now());
    })

    // OTP codes
    .createTable('otp_codes', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.string('phone', 20).notNullable();
      table.string('code', 6).notNullable();
      table.timestamp('expires_at').notNullable();
      table.boolean('used').defaultTo(false);
      table.timestamp('created_at').defaultTo(knex.fn.now());
      table.index('phone');
    })

    // Categories
    .createTable('categories', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.string('name', 100).notNullable();
      table.string('name_fr', 100).notNullable();
      table.string('icon');
      table.integer('sort_order').defaultTo(0);
      table.boolean('is_active').defaultTo(true);
    })

    // Articles
    .createTable('articles', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('seller_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
      table.uuid('category_id').references('id').inTable('categories');
      table.string('title', 200).notNullable();
      table.text('description');
      table.integer('price').notNullable(); // Price in FCFA
      table.string('size', 20);
      table.string('condition', 20); // new, like_new, good, fair
      table.string('city', 100);
      table.string('quartier', 100);
      table.float('latitude');
      table.float('longitude');
      table.enum('status', ['active', 'reserved', 'sold', 'deleted']).defaultTo('active');
      table.boolean('is_boosted').defaultTo(false);
      table.timestamp('boosted_until');
      table.integer('views_count').defaultTo(0);
      table.integer('favorites_count').defaultTo(0);
      table.timestamp('created_at').defaultTo(knex.fn.now());
      table.timestamp('updated_at').defaultTo(knex.fn.now());
      table.index(['status', 'created_at']);
      table.index(['seller_id']);
      table.index(['category_id']);
    })

    // Article photos
    .createTable('article_photos', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('article_id').notNullable().references('id').inTable('articles').onDelete('CASCADE');
      table.string('url').notNullable();
      table.integer('sort_order').defaultTo(0);
      table.index('article_id');
    })

    // Favorites
    .createTable('favorites', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
      table.uuid('article_id').notNullable().references('id').inTable('articles').onDelete('CASCADE');
      table.timestamp('created_at').defaultTo(knex.fn.now());
      table.unique(['user_id', 'article_id']);
    })

    // Reservations
    .createTable('reservations', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('article_id').notNullable().references('id').inTable('articles').onDelete('CASCADE');
      table.uuid('buyer_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
      table.enum('status', ['pending', 'confirmed', 'cancelled', 'completed']).defaultTo('pending');
      table.timestamp('created_at').defaultTo(knex.fn.now());
      table.timestamp('updated_at').defaultTo(knex.fn.now());
      table.index(['article_id']);
      table.index(['buyer_id']);
    })

    // Conversations
    .createTable('conversations', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('article_id').references('id').inTable('articles').onDelete('SET NULL');
      table.uuid('buyer_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
      table.uuid('seller_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
      table.timestamp('last_message_at').defaultTo(knex.fn.now());
      table.timestamp('created_at').defaultTo(knex.fn.now());
      table.unique(['article_id', 'buyer_id', 'seller_id']);
      table.index(['buyer_id']);
      table.index(['seller_id']);
    })

    // Messages
    .createTable('messages', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('conversation_id').notNullable().references('id').inTable('conversations').onDelete('CASCADE');
      table.uuid('sender_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
      table.text('content').notNullable();
      table.boolean('is_read').defaultTo(false);
      table.timestamp('created_at').defaultTo(knex.fn.now());
      table.index(['conversation_id', 'created_at']);
    })

    // Reports
    .createTable('reports', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('reporter_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
      table.uuid('reported_user_id').references('id').inTable('users').onDelete('CASCADE');
      table.uuid('reported_article_id').references('id').inTable('articles').onDelete('CASCADE');
      table.string('reason', 50).notNullable();
      table.text('description');
      table.enum('status', ['pending', 'reviewed', 'resolved', 'dismissed']).defaultTo('pending');
      table.timestamp('created_at').defaultTo(knex.fn.now());
      table.timestamp('resolved_at');
      table.index(['status']);
    })

    // Ratings
    .createTable('ratings', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('rater_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
      table.uuid('rated_user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
      table.uuid('reservation_id').references('id').inTable('reservations').onDelete('SET NULL');
      table.integer('score').notNullable(); // 1-5
      table.text('comment');
      table.timestamp('created_at').defaultTo(knex.fn.now());
      table.unique(['rater_id', 'reservation_id']);
    })

    // Points history
    .createTable('points_history', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
      table.integer('points').notNullable();
      table.string('action', 50).notNullable(); // publish, sell, invite, boost_spend
      table.uuid('reference_id'); // article_id or invitation_id
      table.timestamp('created_at').defaultTo(knex.fn.now());
      table.index(['user_id']);
    });
};

exports.down = function (knex) {
  return knex.schema
    .dropTableIfExists('points_history')
    .dropTableIfExists('ratings')
    .dropTableIfExists('reports')
    .dropTableIfExists('messages')
    .dropTableIfExists('conversations')
    .dropTableIfExists('reservations')
    .dropTableIfExists('favorites')
    .dropTableIfExists('article_photos')
    .dropTableIfExists('articles')
    .dropTableIfExists('categories')
    .dropTableIfExists('otp_codes')
    .dropTableIfExists('users');
};
