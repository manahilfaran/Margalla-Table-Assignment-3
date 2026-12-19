process.env.JWT_SECRET = 'test-secret-not-for-production';

const request = require('supertest');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../src/app');
const User = require('../src/models/User');
const Dish = require('../src/models/Dish');
const AuditLog = require('../src/models/AuditLog');

let mongod;

const validDish = (overrides = {}) => ({
  name: 'Test Curry',
  price: 800,
  cat: 'Mains',
  allergens: ['dairy'],
  traces: [],
  ingredients: ['onion', 'cream'],
  note: '',
  ...overrides,
});

async function login(username, password) {
  const res = await request(app).post('/api/auth/login').send({ username, password });
  return res.body.token;
}
const auth = (token) => ({ Authorization: `Bearer ${token}` });

let managerToken;
let chefToken;
let chef2Token;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await Dish.init(); // make sure the unique index exists before tests run
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Dish.deleteMany({}), AuditLog.deleteMany({})]);
  const hash = await bcrypt.hash('Password#1', 4);
  await User.create([
    { username: 'manager', passwordHash: hash, role: 'manager' },
    { username: 'chef', passwordHash: hash, role: 'chef' },
    { username: 'chef2', passwordHash: hash, role: 'chef' },
  ]);
  managerToken = await login('manager', 'Password#1');
  chefToken = await login('chef', 'Password#1');
  chef2Token = await login('chef2', 'Password#1');
});

describe('authentication', () => {
  test('wrong password returns 401', async () => {
    const res = await request(app).post('/api/auth/login').send({ username: 'chef', password: 'nope' });
    expect(res.status).toBe(401);
  });

  test('correct login returns a token and never the password hash', async () => {
    const res = await request(app).post('/api/auth/login').send({ username: 'chef', password: 'Password#1' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  test('passwords are stored hashed, not as plain text', async () => {
    await request(app).post('/api/auth/register').send({ username: 'newchef', password: 'Secret#1234' });
    const saved = await User.findOne({ username: 'newchef' });
    expect(saved.passwordHash).not.toBe('Secret#1234');
    expect(saved.passwordHash.startsWith('$2')).toBe(true);
  });

  test('register always creates a chef, even if the body asks for manager', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'sneaky', password: 'Secret#1234', role: 'manager' });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('chef');
  });

  test('short password is rejected with 422', async () => {
    const res = await request(app).post('/api/auth/register').send({ username: 'abc', password: 'short' });
    expect(res.status).toBe(422);
  });

  test('duplicate username returns 409', async () => {
    const res = await request(app).post('/api/auth/register').send({ username: 'chef', password: 'Secret#1234' });
    expect(res.status).toBe(409);
  });
});

describe('unauthorized access', () => {
  test('no token returns 401', async () => {
    const res = await request(app).get('/api/dishes');
    expect(res.status).toBe(401);
  });

  test('invalid token returns 401', async () => {
    const res = await request(app).get('/api/dishes').set(auth('not-a-real-token'));
    expect(res.status).toBe(401);
  });

  test('creating a dish without a token returns 401', async () => {
    const res = await request(app).post('/api/dishes').send(validDish());
    expect(res.status).toBe(401);
  });

  test('a chef cannot read the activity log (403)', async () => {
    const res = await request(app).get('/api/activity').set(auth(chefToken));
    expect(res.status).toBe(403);
  });

  test('a chef cannot delete a dish created by someone else (403) and the dish is kept', async () => {
    const created = await request(app).post('/api/dishes').set(auth(chef2Token)).send(validDish());
    const res = await request(app).delete(`/api/dishes/${created.body.dish.id}`).set(auth(chefToken));
    expect(res.status).toBe(403);
    expect(await Dish.countDocuments()).toBe(1);
  });
});

describe('dishes: normal operations', () => {
  test('create returns 201 and writes an activity entry', async () => {
    const res = await request(app).post('/api/dishes').set(auth(chefToken)).send(validDish());
    expect(res.status).toBe(201);
    expect(res.body.dish.name).toBe('Test Curry');
    expect(res.body.dish.canDelete).toBe(true);
    const log = await AuditLog.findOne({ action: 'created' });
    expect(log.username).toBe('chef');
  });

  test('missing ingredients returns 422 and saves nothing', async () => {
    const res = await request(app).post('/api/dishes').set(auth(chefToken)).send(validDish({ ingredients: [] }));
    expect(res.status).toBe(422);
    expect(res.body.error).toMatch(/ingredient/i);
    expect(await Dish.countDocuments()).toBe(0);
  });

  test('bad price returns 422', async () => {
    const res = await request(app).post('/api/dishes').set(auth(chefToken)).send(validDish({ price: 12.5 }));
    expect(res.status).toBe(422);
  });

  test('unknown allergen returns 422', async () => {
    const res = await request(app).post('/api/dishes').set(auth(chefToken)).send(validDish({ allergens: ['pollen'] }));
    expect(res.status).toBe(422);
  });

  test('duplicate dish name (any letter case) returns 409', async () => {
    await request(app).post('/api/dishes').set(auth(chefToken)).send(validDish());
    const res = await request(app).post('/api/dishes').set(auth(chef2Token)).send(validDish({ name: 'test CURRY' }));
    expect(res.status).toBe(409);
  });

  test('update changes the dish and records what changed', async () => {
    const created = await request(app).post('/api/dishes').set(auth(chefToken)).send(validDish());
    const id = created.body.dish.id;
    const res = await request(app).put(`/api/dishes/${id}`).set(auth(chef2Token)).send(validDish({ price: 900 }));
    expect(res.status).toBe(200);
    expect(res.body.dish.price).toBe(900);
    const log = await AuditLog.findOne({ action: 'updated' });
    expect(log.summary).toContain('price 800 -> 900');
  });

  test('mark reviewed refreshes the review date', async () => {
    const created = await request(app).post('/api/dishes').set(auth(chefToken)).send(validDish());
    const id = created.body.dish.id;
    await Dish.findByIdAndUpdate(id, { lastReviewedAt: new Date(Date.now() - 60 * 86400000) });
    const res = await request(app).patch(`/api/dishes/${id}/review`).set(auth(chefToken));
    expect(res.status).toBe(200);
    expect(res.body.dish.needsReview).toBe(false);
  });

  test('a chef can delete their own dish', async () => {
    const created = await request(app).post('/api/dishes').set(auth(chefToken)).send(validDish());
    const res = await request(app).delete(`/api/dishes/${created.body.dish.id}`).set(auth(chefToken));
    expect(res.status).toBe(200);
    expect(await Dish.countDocuments()).toBe(0);
  });

  test('a manager can delete any dish', async () => {
    const created = await request(app).post('/api/dishes').set(auth(chefToken)).send(validDish());
    const res = await request(app).delete(`/api/dishes/${created.body.dish.id}`).set(auth(managerToken));
    expect(res.status).toBe(200);
  });

  test('invalid id returns 400, unknown id returns 404', async () => {
    const bad = await request(app).get('/api/dishes/not-an-id').set(auth(chefToken));
    expect(bad.status).toBe(400);
    const missing = await request(app).get(`/api/dishes/${new mongoose.Types.ObjectId()}`).set(auth(chefToken));
    expect(missing.status).toBe(404);
  });
});

describe('search, filters, summary and activity', () => {
  beforeEach(async () => {
    const chef = await User.findOne({ username: 'chef' });
    await Dish.create([
      { owner: chef._id, name: 'Almond Kheer', price: 550, cat: 'Desserts', allergens: ['nuts', 'dairy'], ingredients: ['rice', 'almond'], note: 'x' },
      { owner: chef._id, name: 'Chana Masala', price: 700, cat: 'Mains', allergens: [], ingredients: ['chickpeas', 'tomato'] },
      { owner: chef._id, name: 'Old Dish', price: 300, cat: 'Mains', allergens: ['fish'], ingredients: ['fish'], lastReviewedAt: new Date(Date.now() - 60 * 86400000) },
    ]);
  });

  test('search finds dishes by name or ingredient', async () => {
    const res = await request(app).get('/api/dishes?q=chickpea').set(auth(chefToken));
    expect(res.body.dishes.map((d) => d.name)).toEqual(['Chana Masala']);
  });

  test('avoid filter hides dishes that contain the allergen', async () => {
    const res = await request(app).get('/api/dishes?avoid=nuts,fish').set(auth(chefToken));
    expect(res.body.dishes.map((d) => d.name)).toEqual(['Chana Masala']);
  });

  test('needsReview filter returns only stale dishes', async () => {
    const res = await request(app).get('/api/dishes?needsReview=true').set(auth(chefToken));
    expect(res.body.dishes.map((d) => d.name)).toEqual(['Old Dish']);
  });

  test('unknown allergen in a filter returns 400', async () => {
    const res = await request(app).get('/api/dishes?allergen=pollen').set(auth(chefToken));
    expect(res.status).toBe(400);
  });

  test('summary returns counts', async () => {
    const res = await request(app).get('/api/dishes/summary').set(auth(chefToken));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ total: 3, needsReview: 1, allergenFree: 1, withNotes: 1 });
  });

  test('a manager can read the activity log', async () => {
    await request(app).post('/api/dishes').set(auth(chefToken)).send(validDish());
    const res = await request(app).get('/api/activity').set(auth(managerToken));
    expect(res.status).toBe(200);
    expect(res.body.activity.length).toBeGreaterThan(0);
  });
});
