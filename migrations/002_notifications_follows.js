exports.up = function (knex) {
  return knex.schema
    // Notifications
    .createTable('notifications', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
      table.string('type', 50).notNullable(); // new_message, new_follower_article, offer_received, price_drop, article_sold, reservation, new_follower
      table.string('title', 200);
      table.text('message');
      table.uuid('reference_id'); // article_id, conversation_id, user_id, etc.
      table.string('reference_type', 50); // article, conversation, user
      table.boolean('is_read').defaultTo(false);
      table.timestamp('created_at').defaultTo(knex.fn.now());
      table.index(['user_id', 'is_read']);
      table.index(['user_id', 'created_at']);
    })

    // Follows (follower system)
    .createTable('follows', (table) => {
      table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
      table.uuid('follower_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
      table.uuid('following_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
      table.timestamp('created_at').defaultTo(knex.fn.now());
      table.unique(['follower_id', 'following_id']);
      table.index(['follower_id']);
      table.index(['following_id']);
    });
};

exports.down = function (knex) {
  return knex.schema
    .dropTableIfExists('follows')
    .dropTableIfExists('notifications');
};
