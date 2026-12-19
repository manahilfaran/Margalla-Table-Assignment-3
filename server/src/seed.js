// Run with: npm run seed   (wipes users, dishes and activity, then inserts demo data)
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const config = require('./config');
const User = require('./models/User');
const Dish = require('./models/Dish');
const AuditLog = require('./models/AuditLog');

const daysAgo = (n) => new Date(Date.now() - n * 86400000);

// Demo accounts: made-up sample data only
const USERS = [
  { username: 'manager', password: 'Manager#2026', role: 'manager' },
  { username: 'chef', password: 'Chef#2026', role: 'chef' },
  { username: 'chef2', password: 'Chef2#2026', role: 'chef' },
];

// name, price, category, allergens, traces, ingredients, note, days since reviewed
const DISHES = [
  ['Chicken Karahi', 1450, 'Mains', ['dairy'], ['nuts'], ['chicken', 'tomato', 'ginger', 'yogurt'], 'Wok is shared with the almond korma.', 3],
  ['Palak Paneer', 950, 'Mains', ['dairy'], [], ['spinach', 'paneer', 'cream', 'garlic'], '', 10],
  ['Chana Masala', 700, 'Mains', [], [], ['chickpeas', 'onion', 'tomato', 'coriander'], '', 5],
  ['Prawn Biryani', 1750, 'Rice', ['shellfish'], ['fish'], ['rice', 'prawns', 'onion', 'saffron'], 'Fried onions share a fryer with fish.', 45],
  ['Almond Kheer', 550, 'Desserts', ['nuts', 'dairy'], [], ['rice', 'milk', 'almond', 'cardamom'], '', 2],
  ['Garlic Naan', 250, 'Breads', ['gluten', 'dairy', 'egg'], ['sesame'], ['flour', 'butter', 'egg', 'garlic'], 'Tandoor is also used for sesame bread.', 8],
  ['Sesame Tikka Wrap', 900, 'Wraps', ['gluten', 'sesame'], [], ['chicken', 'flatbread', 'sesame', 'mint'], '', 60],
  ['Grilled Fish & Rice', 1600, 'Rice', ['fish'], ['shellfish'], ['fish', 'lemon', 'rice', 'herbs'], 'Grill is shared with prawns.', 1],
];

async function seed() {
  if (!config.mongoUri) throw new Error('Missing MONGO_URI. Copy .env.example to .env first.');
  await mongoose.connect(config.mongoUri);
  await Promise.all([User.deleteMany({}), Dish.deleteMany({}), AuditLog.deleteMany({})]);
  await Dish.syncIndexes();

  const users = {};
  for (const u of USERS) {
    users[u.username] = await User.create({
      username: u.username,
      passwordHash: await bcrypt.hash(u.password, 10),
      role: u.role,
    });
  }

  for (const [name, price, cat, allergens, traces, ingredients, note, days] of DISHES) {
    const dish = await Dish.create({
      owner: users.manager._id, name, price, cat, allergens, traces, ingredients, note,
      lastReviewedAt: daysAgo(days),
    });
    await AuditLog.create({
      dish: dish._id, dishName: name, action: 'created',
      user: users.manager._id, username: 'manager',
      summary: `${name} (${cat}, ${price})`, at: daysAgo(days),
    });
  }

  console.log(`Seeded ${USERS.length} users and ${DISHES.length} dishes.`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
