import assert from 'node:assert/strict';
import { eq, sql } from 'drizzle-orm';
import { db, sqlClient } from '../db';
import { products } from '../db/schema';
async function main() {
 const counts = await db.execute(sql`select (select count(*) from products) products, (select count(*) from users) users, (select count(*) from posts) posts, (select count(*) from coupons) coupons`);
 console.log('PostgreSQL record counts:', counts);
 const rollback = new Error('verification rollback');
 try { await db.transaction(async tx => {
  const [created] = await tx.insert(products).values({slug:`verification-${Date.now()}`,title:'Verification product',category:'shoes',price:12.34,description:'Temporary verification',imageUrl:'/test.png'}).returning();
  assert.equal(created.price,12.34);
  const [updated] = await tx.update(products).set({title:'Updated verification product'}).where(eq(products.id,created.id)).returning();
  assert.equal(updated.title,'Updated verification product');
  const [read] = await tx.select().from(products).where(eq(products.id,created.id)); assert.equal(read.id,created.id);
  await tx.delete(products).where(eq(products.id,created.id));
  assert.equal((await tx.select().from(products).where(eq(products.id,created.id))).length,0);
  throw rollback;
 }); } catch(e){if(e!==rollback)throw e;}
 console.log('Drizzle PostgreSQL product create/read/update/delete passed; transaction rolled back.');
}
main().finally(()=>sqlClient.end());
