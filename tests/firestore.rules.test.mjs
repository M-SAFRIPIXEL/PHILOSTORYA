import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rules = readFileSync(resolve(__dirname, '..', 'firestore.rules'), 'utf8');
const projectId = 'demo-philostorya';
const CREATED = '2026-12-22T10:00:00.000Z';

let testEnv;

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId,
    firestore: {
      host: '127.0.0.1',
      port: 8085,
      rules,
    },
  });
});

after(async () => {
  if (testEnv) await testEnv.cleanup();
});

beforeEach(async () => {
  await testEnv.clearFirestore();
});

const guest = () => testEnv.unauthenticatedContext().firestore();
const user = (uid = 'userA') =>
  testEnv
    .authenticatedContext(uid, { email: `${uid}@example.com`, email_verified: true })
    .firestore();
const admin = () =>
  testEnv
    .authenticatedContext('admin-uid', {
      email: 'safrim629@gmail.com',
      email_verified: true,
    })
    .firestore();
const unverifiedAdmin = () =>
  testEnv
    .authenticatedContext('bad-admin-uid', {
      email: 'safrim629@gmail.com',
      email_verified: false,
    })
    .firestore();
const secondAdmin = () =>
  testEnv
    .authenticatedContext('second-admin-uid', {
      email: 'narihassan988@gmail.com',
      email_verified: true,
    })
    .firestore();

async function seed(fn) {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await fn(context.firestore());
  });
}

function makeOrder(overrides = {}) {
  const base = {
    id: 'ord_1788302861185',
    trackingNumber: 'PHILO-CAS-ABCDEFGH',
    items: [
      {
        id: 'p1-M-Black',
        product: {
          id: 'p1',
          name: 'Test Tee 250GSM',
          arabicName: 'تيشيرت تجريبي',
          priceMAD: 350,
        },
        selectedSize: 'M',
        selectedColor: { name: 'Black', hex: '#000000', bgClass: '', imageIndex: 0 },
        quantity: 1,
      },
    ],
    shippingDetails: {
      fullName: 'Yassine Test',
      phone: '0612345678',
      city: 'Casablanca',
      address: '123 Rue Test',
    },
    paymentMethod: 'cod',
    subtotalMAD: 350,
    shippingFeeMAD: 30,
    discountMAD: 0,
    totalMAD: 380,
    status: 'confirmed',
    estimatedDelivery: '24-48 Hours',
    createdAt: CREATED,
    userId: 'guest',
  };
  return { ...base, ...overrides };
}

function makeTracking(order) {
  return {
    id: order.trackingNumber,
    orderId: order.id,
    trackingNumber: order.trackingNumber,
    status: order.status,
    estimatedDelivery: order.estimatedDelivery,
    createdAt: order.createdAt,
    totalMAD: order.totalMAD,
    paymentMethod: order.paymentMethod,
    itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
    items: order.items.map((item) => ({
      name: item.product.name,
      arabicName: item.product.arabicName,
      quantity: item.quantity,
      priceMAD: item.product.priceMAD,
    })),
  };
}

async function writeOrderAndTracking(db, order, tracking = makeTracking(order)) {
  const batch = writeBatch(db);
  batch.set(doc(db, 'orders', order.id), order);
  batch.set(doc(db, 'order_tracking', order.trackingNumber), tracking);
  await batch.commit();
}

function makeReview(overrides = {}) {
  return {
    id: 'rev_1788302861185',
    userId: 'guest',
    author: 'Guest Buyer',
    city: 'Casablanca',
    rating: 5,
    comment: 'Great heavyweight cotton tee.',
    productPurchased: 'PHILOSTORYA 250GSM Oversized Tee',
    fitFeedback: 'Perfect Boxy Fit',
    status: 'pending',
    createdAt: CREATED,
    ...overrides,
  };
}

test('Dirty Dozen #10: arbitrary unmapped collections stay deny-all', async () => {
  await assertFails(setDoc(doc(guest(), 'arbitrary_test', 'doc1'), { hacked: true }));
  await assertFails(setDoc(doc(user(), 'arbitrary_test', 'doc1'), { hacked: true }));
});

test('Dirty Dozen #1/#2/#5: carts are owner-scoped and cannot be listed by customers', async () => {
  const cart = (uid, overrides = {}) => ({
    id: uid,
    userId: uid,
    items: [],
    updatedAt: CREATED,
    ...overrides,
  });

  await assertFails(setDoc(doc(guest(), 'user_carts', 'user123'), cart('user123')));
  await assertSucceeds(setDoc(doc(user('userA'), 'user_carts', 'userA'), cart('userA')));
  await assertFails(setDoc(doc(user('userB'), 'user_carts', 'userA'), cart('userA')));
  await assertFails(getDoc(doc(user('userB'), 'user_carts', 'userA')));
  await assertSucceeds(getDoc(doc(user('userA'), 'user_carts', 'userA')));
  await assertFails(getDoc(doc(guest(), 'user_carts', 'userA')));
  await assertFails(getDocs(collection(user('userA'), 'user_carts')));
  await assertSucceeds(getDocs(collection(admin(), 'user_carts')));

  await assertFails(
    setDoc(doc(user('userA'), 'user_carts', 'userA'), cart('userA', { updatedAt: 'Dec 22, 2026' }))
  );
  await assertFails(
    setDoc(doc(user('userA'), 'user_carts', 'userA'), {
      ...cart('userA'),
      ghost: true,
    })
  );
});

test('wishlists are owner-scoped and schema-checked', async () => {
  const wishlist = (uid, overrides = {}) => ({
    id: uid,
    userId: uid,
    productIds: ['p1'],
    updatedAt: CREATED,
    ...overrides,
  });

  await assertFails(setDoc(doc(guest(), 'user_wishlists', 'userA'), wishlist('userA')));
  await assertSucceeds(setDoc(doc(user('userA'), 'user_wishlists', 'userA'), wishlist('userA')));
  await assertFails(setDoc(doc(user('userB'), 'user_wishlists', 'userA'), wishlist('userA')));
  await assertFails(getDoc(doc(user('userB'), 'user_wishlists', 'userA')));
  await assertFails(getDoc(doc(guest(), 'user_wishlists', 'userA')));
  await assertFails(
    setDoc(doc(user('userA'), 'user_wishlists', 'userA'), wishlist('userA', { productIds: 'p1' }))
  );
});

test('Dirty Dozen #3/#11: user profiles reject ghost fields and cross-user access/deletion', async () => {
  const profile = (uid, overrides = {}) => ({
    id: uid,
    email: `${uid}@example.com`,
    displayName: 'Customer',
    photoURL: '',
    createdAt: CREATED,
    ...overrides,
  });

  await assertSucceeds(setDoc(doc(user('userA'), 'users', 'userA'), profile('userA')));
  await assertFails(getDoc(doc(user('userB'), 'users', 'userA')));
  await assertFails(getDoc(doc(guest(), 'users', 'userA')));
  await assertSucceeds(getDoc(doc(user('userA'), 'users', 'userA')));
  await assertSucceeds(getDoc(doc(admin(), 'users', 'userA')));

  await assertFails(
    updateDoc(doc(user('userA'), 'users', 'userA'), { role: 'admin', isSuperuser: true })
  );
  await assertFails(updateDoc(doc(user('userB'), 'users', 'userA'), { displayName: 'Hacked' }));
  await assertFails(deleteDoc(doc(user('userB'), 'users', 'userA')));
  await assertSucceeds(updateDoc(doc(user('userA'), 'users', 'userA'), { displayName: 'New Name' }));
  await assertFails(getDocs(collection(user('userA'), 'users')));
  await assertSucceeds(getDocs(collection(admin(), 'users')));
});

test('orders are private: public get/list denied, owner/admin allowed', async () => {
  const order = makeOrder({ userId: 'userA' });
  await seed(async (db) => {
    await writeOrderAndTracking(db, order);
  });

  await assertFails(getDoc(doc(guest(), 'orders', order.id)));
  await assertFails(getDocs(collection(guest(), 'orders')));
  await assertFails(getDoc(doc(user('userB'), 'orders', order.id)));
  await assertSucceeds(getDoc(doc(user('userA'), 'orders', order.id)));
  await assertSucceeds(getDoc(doc(admin(), 'orders', order.id)));
  await assertSucceeds(getDocs(collection(admin(), 'orders')));
  await assertSucceeds(
    getDocs(query(collection(user('userA'), 'orders'), where('userId', '==', 'userA')))
  );
  await assertFails(
    getDocs(query(collection(user('userB'), 'orders'), where('userId', '==', 'userA')))
  );

  // This is the exact query used by the signed-in Orders tab.
  await assertSucceeds(
    getDocs(
      query(
        collection(user('userA'), 'orders'),
        where('userId', '==', 'userA'),
        orderBy('createdAt', 'desc')
      )
    )
  );
});

test('Dirty Dozen #4: customers cannot tamper with order status/total after placement', async () => {
  const order = makeOrder({ userId: 'userA' });
  await seed(async (db) => {
    await writeOrderAndTracking(db, order);
  });

  await assertFails(
    updateDoc(doc(user('userA'), 'orders', order.id), {
      status: 'delivered',
      updatedAt: CREATED,
    })
  );
  await assertFails(
    updateDoc(doc(guest(), 'orders', order.id), {
      totalMAD: 0,
      updatedAt: CREATED,
    })
  );
  await assertFails(deleteDoc(doc(user('userA'), 'orders', order.id)));

  await assertSucceeds(
    updateDoc(doc(admin(), 'orders', order.id), {
      status: 'shipped',
      updatedAt: CREATED,
    })
  );
  await assertSucceeds(
    setDoc(
      doc(admin(), 'order_tracking', order.trackingNumber),
      { ...makeTracking(order), status: 'shipped', updatedAt: CREATED },
      { merge: true }
    )
  );
  await assertSucceeds(deleteDoc(doc(admin(), 'orders', order.id)));
});

test('guest COD order + PII-free tracking projection is created atomically', async () => {
  const order = makeOrder();
  await assertSucceeds(writeOrderAndTracking(guest(), order));

  // Guest can read only the public tracking projection.
  await assertFails(getDoc(doc(guest(), 'orders', order.id)));
  const trackingSnap = await assertSucceeds(
    getDoc(doc(guest(), 'order_tracking', order.trackingNumber))
  );
  const tracking = trackingSnap.data();
  if (!tracking) throw new Error('Tracking projection missing');
  if ('shippingDetails' in tracking || 'userId' in tracking || 'promoCodeApplied' in tracking) {
    throw new Error('Tracking projection leaked private fields');
  }
  if (tracking.totalMAD !== 380 || tracking.paymentMethod !== 'cod') {
    throw new Error('Unexpected tracking projection');
  }
});

test('signed-in COD order binds userId to auth.uid', async () => {
  const order = makeOrder({ userId: 'userA' });
  await assertSucceeds(writeOrderAndTracking(user('userA'), order));
  await assertSucceeds(getDoc(doc(user('userA'), 'orders', order.id)));
  await assertFails(getDoc(doc(user('userB'), 'orders', order.id)));
  await assertFails(
    writeOrderAndTracking(
      user('userA'),
      makeOrder({ id: 'ord_1788302861186', trackingNumber: 'PHILO-CAS-ABCDEFGI', userId: 'userB' })
    )
  );
});

test('Dirty Dozen #7/#9: invalid order fields, card payments, junk IDs and missing tracking are denied', async () => {
  await assertFails(
    writeOrderAndTracking(
      guest(),
      makeOrder({
        shippingDetails: { fullName: 'Yassine Test', phone: '0612345678', city: 'Casablanca' },
      })
    )
  );
  await assertFails(
    writeOrderAndTracking(guest(), makeOrder({ paymentMethod: 'card' }))
  );
  await assertFails(
    writeOrderAndTracking(guest(), makeOrder({ createdAt: 'Dec 22, 2026' }))
  );
  await assertFails(
    writeOrderAndTracking(guest(), makeOrder({ totalMAD: 999 }))
  );
  await assertFails(
    writeOrderAndTracking(guest(), makeOrder({ subtotalMAD: 0, totalMAD: 30 }))
  );
  await assertFails(
    writeOrderAndTracking(guest(), makeOrder({ trackingNumber: 'bad tracking code' }))
  );
  await assertFails(
    writeOrderAndTracking(guest(), makeOrder({ id: 'ord_' + '1'.repeat(200), trackingNumber: 'PHILO-CAS-ABCDEFGJ' }))
  );
  await assertFails(
    setDoc(doc(guest(), 'orders', 'ord_1788302861187'), makeOrder({ id: 'ord_1788302861187' }))
  );

  const hugeId = 'ord_' + '1'.repeat(2048);
  // The SDK rejects >1500-byte IDs before the rules; both paths must fail.
  await assert.rejects(setDoc(doc(guest(), 'orders', hugeId), makeOrder({ id: hugeId })));
});

test('tracking projections cannot be spoofed, mismatched, listed, or include PII', async () => {
  const order = makeOrder();
  const tracking = makeTracking(order);

  // Standalone tracking doc with no matching private order.
  await assertFails(setDoc(doc(guest(), 'order_tracking', tracking.id), tracking));

  // PII field injected into tracking doc.
  await assertFails(
    writeOrderAndTracking(guest(), order, { ...tracking, shippingDetails: order.shippingDetails })
  );

  // Tracker total disagrees with private order.
  await assertFails(
    writeOrderAndTracking(guest(), order, { ...tracking, totalMAD: 999 })
  );

  // Non-COD tracking projection.
  const cardOrder = makeOrder({ paymentMethod: 'card' });
  await assertFails(writeOrderAndTracking(guest(), cardOrder));

  await seed(async (db) => {
    await writeOrderAndTracking(db, order);
  });

  await assertSucceeds(getDoc(doc(guest(), 'order_tracking', tracking.id)));
  await assertFails(getDocs(collection(guest(), 'order_tracking')));
  await assertFails(updateDoc(doc(guest(), 'order_tracking', tracking.id), { status: 'delivered' }));
  await assertFails(deleteDoc(doc(guest(), 'order_tracking', tracking.id)));
});

test('Dirty Dozen #6/#12 + moderation: reviews start pending and require valid shape', async () => {
  await assertSucceeds(setDoc(doc(guest(), 'reviews', 'rev_1788302861185'), makeReview()));

  await assertFails(
    setDoc(doc(guest(), 'reviews', 'rev_bad_rating'), makeReview({ id: 'rev_bad_rating', rating: 99 }))
  );
  await assertFails(
    setDoc(
      doc(guest(), 'reviews', 'rev_negative_rating'),
      makeReview({ id: 'rev_negative_rating', rating: -5 })
    )
  );
  await assertFails(
    setDoc(doc(guest(), 'reviews', 'rev_huge'), makeReview({ id: 'rev_huge', comment: 'x'.repeat(50000) }))
  );
  await assertFails(
    setDoc(doc(guest(), 'reviews', 'rev_approved'), makeReview({ id: 'rev_approved', status: 'approved' }))
  );
  await assertFails(
    setDoc(doc(guest(), 'reviews', 'rev_bad_date'), makeReview({ id: 'rev_bad_date', createdAt: 'Aug 25, 2026' }))
  );
  await assertFails(
    setDoc(doc(user('userA'), 'reviews', 'rev_wrong_user'), makeReview({ id: 'rev_wrong_user', userId: 'guest' }))
  );

  // Pending review is not readable publicly, nor by its guest author.
  await assertFails(getDoc(doc(guest(), 'reviews', 'rev_1788302861185')));
  await assertFails(getDoc(doc(user('userB'), 'reviews', 'rev_1788302861185')));
  await assertFails(getDocs(collection(guest(), 'reviews')));

  const publicPending = await assertSucceeds(
    getDocs(query(collection(guest(), 'reviews'), where('status', '==', 'approved')))
  );
  if (!publicPending.empty) throw new Error('Pending reviews must not appear publicly');

  // Admin moderation: pending visible, approval publishes it.
  await assertSucceeds(getDoc(doc(admin(), 'reviews', 'rev_1788302861185')));
  await assertSucceeds(
    updateDoc(doc(admin(), 'reviews', 'rev_1788302861185'), { status: 'approved' })
  );
  const publicApproved = await assertSucceeds(
    getDocs(query(collection(guest(), 'reviews'), where('status', '==', 'approved')))
  );
  if (publicApproved.size !== 1) throw new Error('Approved review should be public');
  await assertFails(
    updateDoc(doc(user('userB'), 'reviews', 'rev_1788302861185'), { status: 'rejected' })
  );
  await assertSucceeds(deleteDoc(doc(admin(), 'reviews', 'rev_1788302861185')));
});

test('Dirty Dozen #8: newsletter is write-only for visitors and validated', async () => {
  const subscriberId = 'sub_' + 'A'.repeat(43);
  const subscriber = { id: subscriberId, email: 'vip@example.com', subscribedAt: CREATED };

  await assertSucceeds(setDoc(doc(guest(), 'newsletter_subscribers', subscriberId), subscriber));
  await assertFails(getDoc(doc(guest(), 'newsletter_subscribers', subscriberId)));
  await assertFails(getDocs(collection(guest(), 'newsletter_subscribers')));
  await assertFails(getDocs(collection(user('userA'), 'newsletter_subscribers')));
  await assertSucceeds(getDocs(collection(admin(), 'newsletter_subscribers')));
  await assertFails(
    setDoc(doc(guest(), 'newsletter_subscribers', 'sub_bad_email'), {
      id: 'sub_bad_email',
      email: 'not-an-email',
      subscribedAt: CREATED,
    })
  );
  await assertFails(
    setDoc(doc(guest(), 'newsletter_subscribers', 'sub_bad_date'), {
      id: 'sub_bad_date',
      email: 'vip2@example.com',
      subscribedAt: 'Aug 25, 2026',
    })
  );
  await assertFails(
    setDoc(doc(user('userA'), 'newsletter_subscribers', subscriberId), subscriber)
  );
});

test('promo codes are publicly readable but admin-only and schema-validated on write', async () => {
  const promo = {
    id: 'drop20',
    code: 'DROP20',
    discountType: 'percentage',
    discountValue: 20,
    minOrderMAD: 0,
    description: 'Drop discount',
    isActive: true,
    createdAt: CREATED,
  };

  await assertFails(setDoc(doc(guest(), 'promo_codes', promo.id), promo));
  await assertFails(setDoc(doc(user('userA'), 'promo_codes', promo.id), promo));
  await assertFails(setDoc(doc(unverifiedAdmin(), 'promo_codes', promo.id), promo));
  await assertFails(
    setDoc(doc(admin(), 'promo_codes', promo.id), { ...promo, discountValue: 150 })
  );
  await assertSucceeds(setDoc(doc(admin(), 'promo_codes', promo.id), promo));
  await assertSucceeds(getDoc(doc(guest(), 'promo_codes', promo.id)));
  await assertSucceeds(getDocs(collection(guest(), 'promo_codes')));

  // Both verified owner accounts are admins; unverified/other accounts are not.
  await assertSucceeds(setDoc(doc(secondAdmin(), 'promo_codes', 'drop25'), { ...promo, id: 'drop25', code: 'DROP25' }));
  await assertSucceeds(getDocs(collection(secondAdmin(), 'orders')));
  await assertFails(getDocs(collection(unverifiedAdmin(), 'orders')));
  await assertFails(setDoc(doc(unverifiedAdmin(), 'promo_codes', 'drop30'), { ...promo, id: 'drop30', code: 'DROP30' }));
});

test('products and global store settings are public-read, admin-write', async () => {
  const product = { id: 'p1', name: 'Tee', priceMAD: 350, inStock: true, gsm: 250, stockCount: 10 };
  await assertFails(setDoc(doc(guest(), 'products', 'p1'), product));
  await assertSucceeds(setDoc(doc(admin(), 'products', 'p1'), product));
  await assertSucceeds(getDoc(doc(guest(), 'products', 'p1')));
  await assertSucceeds(getDocs(collection(guest(), 'products')));

  const settings = {
    id: 'global',
    announcementAr: 'إعلان',
    announcementEn: 'Announcement',
    whatsappNumber: '+212 710-960721',
    freeShippingThreshold: 500,
    isMaintenanceMode: false,
    updatedAt: CREATED,
  };
  await assertSucceeds(setDoc(doc(admin(), 'store_settings', 'global'), settings));
  await assertSucceeds(getDoc(doc(guest(), 'store_settings', 'global')));
  await assertFails(getDoc(doc(guest(), 'store_settings', 'other')));
  await assertFails(getDocs(collection(guest(), 'store_settings')));
  await assertFails(setDoc(doc(guest(), 'store_settings', 'global'), settings));
  await assertFails(setDoc(doc(admin(), 'store_settings', 'global'), { ...settings, ghost: true }));
  await assertSucceeds(
    setDoc(
      doc(admin(), 'store_settings', 'global'),
      { whatsappNumber: '+212 600-000000', updatedAt: CREATED },
      { merge: true }
    )
  );
});
