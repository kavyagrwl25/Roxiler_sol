import bcrypt from 'bcryptjs';

const DEMO_USERS = [
  {
    name: 'System Platform Administrator',
    email: 'admin@storeratings.com',
    password: 'Admin@1234',
    address: '100 Corporate Plaza, Suite 400, Bengaluru, Karnataka',
    role: 'admin',
  },
  {
    name: 'Aarav Sharma Coffee Roasters',
    email: 'owner.roastery@storeratings.com',
    password: 'Owner@1234',
    address: '42 Indiranagar 100 Feet Road, Bengaluru, Karnataka',
    role: 'store_owner',
  },
  {
    name: 'Meera Nair Bookshop and Cafe',
    email: 'owner.books@storeratings.com',
    password: 'Owner@1234',
    address: '18 Church Street, Shanthala Nagar, Bengaluru, Karnataka',
    role: 'store_owner',
  },
  {
    name: 'Rohan Verma Electronics Hub',
    email: 'owner.electronics@storeratings.com',
    password: 'Owner@1234',
    address: '75 MG Road Commercial Complex, Pune, Maharashtra',
    role: 'store_owner',
  },
  {
    name: 'Priya Kulkarni Regular Member',
    email: 'priya.user@storeratings.com',
    password: 'User@12345',
    address: '24 Koramangala 4th Block, Bengaluru, Karnataka',
    role: 'user',
  },
  {
    name: 'Vikram Malhotra Verified User',
    email: 'vikram.user@storeratings.com',
    password: 'User@12345',
    address: '91 Bandra West Linking Road, Mumbai, Maharashtra',
    role: 'user',
  },
  {
    name: 'Ananya Deshmukh Store Member',
    email: 'ananya.user@storeratings.com',
    password: 'User@12345',
    address: '15 Koregaon Park Lane 6, Pune, Maharashtra',
    role: 'user',
  },
];

const DEMO_STORES = [
  {
    name: 'Third Wave Artisanal Coffee Roastery',
    email: 'hello@thirdwaveroastery.com',
    address: '42 Indiranagar 100 Feet Road, Bengaluru, Karnataka',
    ownerEmail: 'owner.roastery@storeratings.com',
  },
  {
    name: 'Blossom Heritage Bookshop and Cafe',
    email: 'contact@blossombookcafe.com',
    address: '18 Church Street, Shanthala Nagar, Bengaluru, Karnataka',
    ownerEmail: 'owner.books@storeratings.com',
  },
  {
    name: 'Apex Digital Electronics & Audio Hub',
    email: 'support@apexdigitalelectronics.com',
    address: '75 MG Road Commercial Complex, Pune, Maharashtra',
    ownerEmail: 'owner.electronics@storeratings.com',
  },
  {
    name: 'Green Basket Organic Neighborhood Mart',
    email: 'care@greenbasketorganic.com',
    address: '12 Jubilee Hills Road No 36, Hyderabad, Telangana',
    ownerEmail: null,
  },
];

const DEMO_RATINGS = [
  {
    userEmail: 'priya.user@storeratings.com',
    storeEmail: 'hello@thirdwaveroastery.com',
    rating: 5,
  },
  {
    userEmail: 'vikram.user@storeratings.com',
    storeEmail: 'hello@thirdwaveroastery.com',
    rating: 4,
  },
  {
    userEmail: 'ananya.user@storeratings.com',
    storeEmail: 'hello@thirdwaveroastery.com',
    rating: 5,
  },
  {
    userEmail: 'priya.user@storeratings.com',
    storeEmail: 'contact@blossombookcafe.com',
    rating: 4,
  },
  {
    userEmail: 'ananya.user@storeratings.com',
    storeEmail: 'contact@blossombookcafe.com',
    rating: 5,
  },
  {
    userEmail: 'vikram.user@storeratings.com',
    storeEmail: 'support@apexdigitalelectronics.com',
    rating: 3,
  },
  {
    userEmail: 'priya.user@storeratings.com',
    storeEmail: 'care@greenbasketorganic.com',
    rating: 4,
  },
];

export async function seedIfEmpty(queryFn) {
  const { rows } = await queryFn('SELECT COUNT(*) AS count FROM users');
  if (Number(rows[0].count) > 0) {
    return false;
  }

  const userIdsByEmail = new Map();

  for (const user of DEMO_USERS) {
    const passwordHash = await bcrypt.hash(user.password, 10);
    const result = await queryFn(
      `INSERT INTO users (name, email, password_hash, address, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [user.name, user.email.toLowerCase(), passwordHash, user.address, user.role]
    );
    userIdsByEmail.set(user.email.toLowerCase(), result.rows[0].id);
  }

  const storeIdsByEmail = new Map();

  for (const store of DEMO_STORES) {
    const ownerId = store.ownerEmail ? userIdsByEmail.get(store.ownerEmail.toLowerCase()) : null;
    const result = await queryFn(
      `INSERT INTO stores (name, email, address, owner_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [store.name, store.email.toLowerCase(), store.address, ownerId]
    );
    storeIdsByEmail.set(store.email.toLowerCase(), result.rows[0].id);
  }

  for (const item of DEMO_RATINGS) {
    const userId = userIdsByEmail.get(item.userEmail.toLowerCase());
    const storeId = storeIdsByEmail.get(item.storeEmail.toLowerCase());
    await queryFn(
      `INSERT INTO ratings (user_id, store_id, rating)
       VALUES ($1, $2, $3)`,
      [userId, storeId, item.rating]
    );
  }

  return true;
}
