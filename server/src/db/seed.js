import bcrypt from 'bcryptjs';

const DEMO_USERS = [
  {
    name: 'System Administrator',
    email: 'admin@storeratings.com',
    password: 'Admin@1234',
    address: '100 Corporate Plaza, Bengaluru, Karnataka',
    role: 'admin',
  },
  {
    name: 'Aarav Sharma',
    email: 'owner.roastery@storeratings.com',
    password: 'Owner@1234',
    address: '42 Indiranagar 100 Feet Road, Bengaluru, Karnataka',
    role: 'store_owner',
  },
  {
    name: 'Meera Nair',
    email: 'owner.books@storeratings.com',
    password: 'Owner@1234',
    address: '18 Church Street, Bengaluru, Karnataka',
    role: 'store_owner',
  },
  {
    name: 'Rohan Verma',
    email: 'owner.electronics@storeratings.com',
    password: 'Owner@1234',
    address: '75 MG Road Complex, Pune, Maharashtra',
    role: 'store_owner',
  },
  {
    name: 'Priya Kulkarni',
    email: 'priya.user@storeratings.com',
    password: 'User@12345',
    address: '24 Koramangala 4th Block, Bengaluru, Karnataka',
    role: 'user',
  },
  {
    name: 'Vikram Malhotra',
    email: 'vikram.user@storeratings.com',
    password: 'User@12345',
    address: '91 Bandra West, Mumbai, Maharashtra',
    role: 'user',
  },
  {
    name: 'Ananya Deshmukh',
    email: 'ananya.user@storeratings.com',
    password: 'User@12345',
    address: '15 Koregaon Park, Pune, Maharashtra',
    role: 'user',
  },
];

const DEMO_STORES = [
  {
    name: 'Third Wave Coffee Roastery',
    email: 'hello@thirdwaveroastery.com',
    address: '42 Indiranagar 100 Feet Road, Bengaluru, Karnataka',
    ownerEmail: 'owner.roastery@storeratings.com',
  },
  {
    name: 'Blossom Bookshop and Cafe',
    email: 'contact@blossombookcafe.com',
    address: '18 Church Street, Bengaluru, Karnataka',
    ownerEmail: 'owner.books@storeratings.com',
  },
  {
    name: 'Apex Electronics Hub',
    email: 'support@apexdigitalelectronics.com',
    address: '75 MG Road Complex, Pune, Maharashtra',
    ownerEmail: 'owner.electronics@storeratings.com',
  },
  {
    name: 'Green Basket Organic Mart',
    email: 'care@greenbasketorganic.com',
    address: '12 Jubilee Hills, Hyderabad, Telangana',
    ownerEmail: null,
  },
];

const DEMO_RATINGS = [
  { userEmail: 'priya.user@storeratings.com', storeEmail: 'hello@thirdwaveroastery.com', rating: 5 },
  { userEmail: 'vikram.user@storeratings.com', storeEmail: 'hello@thirdwaveroastery.com', rating: 4 },
  { userEmail: 'ananya.user@storeratings.com', storeEmail: 'hello@thirdwaveroastery.com', rating: 5 },
  { userEmail: 'priya.user@storeratings.com', storeEmail: 'contact@blossombookcafe.com', rating: 4 },
  { userEmail: 'ananya.user@storeratings.com', storeEmail: 'contact@blossombookcafe.com', rating: 5 },
  { userEmail: 'vikram.user@storeratings.com', storeEmail: 'support@apexdigitalelectronics.com', rating: 3 },
  { userEmail: 'priya.user@storeratings.com', storeEmail: 'care@greenbasketorganic.com', rating: 4 },
];

export async function seedIfEmpty(queryFn) {
  const { rows } = await queryFn('SELECT COUNT(*) AS count FROM users');
  if (Number(rows[0].count) > 0) return false;

  const userIds = new Map();
  for (const user of DEMO_USERS) {
    const hash = await bcrypt.hash(user.password, 10);
    const res = await queryFn(
      `INSERT INTO users (name, email, password_hash, address, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [user.name, user.email.toLowerCase(), hash, user.address, user.role]
    );
    userIds.set(user.email.toLowerCase(), res.rows[0].id);
  }

  const storeIds = new Map();
  for (const store of DEMO_STORES) {
    const ownerId = store.ownerEmail ? userIds.get(store.ownerEmail.toLowerCase()) : null;
    const res = await queryFn(
      `INSERT INTO stores (name, email, address, owner_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [store.name, store.email.toLowerCase(), store.address, ownerId]
    );
    storeIds.set(store.email.toLowerCase(), res.rows[0].id);
  }

  for (const item of DEMO_RATINGS) {
    await queryFn(
      `INSERT INTO ratings (user_id, store_id, rating) VALUES ($1, $2, $3)`,
      [userIds.get(item.userEmail), storeIds.get(item.storeEmail), item.rating]
    );
  }

  return true;
}
