import { randomBytes } from "node:crypto";
export interface Queryable {
  query(sql: string, args?: unknown[]): Promise<{ rows: Record<string, unknown>[], rowCount?: number | null }>;
}
export type BookingInput = { key:string; name:string; phone:string; room:string; from:string; to:string; quantity:number };
export class BookingProblem extends Error {}
export function nightsBetween(from:string, to:string):number {
  const iso = /^\d{4}-\d{2}-\d{2}$/;
  if (!iso.test(from)||!iso.test(to)) return 0;
  const a = new Date(from), b = new Date(to);
  if (!Number.isFinite(+a)||!Number.isFinite(+b)||a.toISOString().slice(0,10)!==from||b.toISOString().slice(0,10)!==to) return 0;
  return (+b-+a)/86400000;
}
export function indiaToday():string {
  return new Date(Date.now()+19800000).toISOString().slice(0,10);
}
export function validRequestStay(from: string, to: string): boolean {
  const today = indiaToday(), nights = nightsBetween(from, to);
  return from >= today && nights >= 1 && nights <= 30 && nightsBetween(today, to) <= 365;
}
export async function lockInventory(c:Queryable) {
  await c.query("SELECT pg_advisory_xact_lock(1804210385)");
}
export async function available(c:Queryable,room:string,from:string,to:string):Promise<number> {
  const q = await c.query(`SELECT count(*)::int AS dates,
    min(i.web_capacity - coalesce((SELECT sum(b.room_count) FROM amb_web_requests b
      WHERE b.room_type=i.room_type AND b.status='confirmed' AND b.check_in<=i.stay_date AND b.check_out>i.stay_date),0))::int AS spare
    FROM amb_web_inventory i WHERE i.room_type=$1 AND i.stay_date >= $2::date AND i.stay_date < $3::date`,[room,from,to]);
  return Number(q.rows[0].dates) === nightsBetween(from,to) ? Math.max(0,Number(q.rows[0].spare)) : 0;
}
export async function createRequest(c:Queryable,b:BookingInput,rate:number) {
  await lockInventory(c);
  const old = (await c.query("SELECT reference, guest_name, phone, room_type, check_in::text, check_out::text, room_count FROM amb_web_requests WHERE request_id=$1",[b.key])).rows[0];
  if (old) {
    if (old.guest_name!==b.name||old.phone!==b.phone||old.room_type!==b.room||old.check_in!==b.from||old.check_out!==b.to||old.room_count!==b.quantity) throw new BookingProblem("This request was already used. Open the form again to request different dates.");
    return String(old.reference);
  }
  if (await available(c,b.room,b.from,b.to)<b.quantity) throw new BookingProblem("Online inventory is not available for those dates. Try different dates or call the front desk.");
  const recent=(await c.query("SELECT count(*)::int AS n FROM amb_web_requests WHERE phone=$1 AND created_at>now()-interval '1 day'",[b.phone])).rows[0];
  if (Number(recent.n)>=5) throw new BookingProblem("Too many requests for this number. Please call the front desk.");
  const ref="HAGR-W-"+randomBytes(9).toString("hex").toUpperCase();
  await c.query("INSERT INTO amb_web_requests(request_id,reference,guest_name,phone,room_type,check_in,check_out,room_count,nightly_rate) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)",[b.key,ref,b.name,b.phone,b.room,b.from,b.to,b.quantity,rate]);
  return ref;
}
export async function setStatus(c:Queryable,ref:string,next:string) {
  await lockInventory(c);
  const b=(await c.query("SELECT status,room_type,room_count,check_in::text,check_out::text FROM amb_web_requests WHERE reference=$1",[ref])).rows[0];
  if (!b) throw new BookingProblem("Request not found.");
  if (b.status===next) return;
  if (!(b.status==="pending" && ["confirmed","declined"].includes(next)) && !(b.status==="confirmed" && next==="cancelled")) throw new BookingProblem("That status change is not allowed.");
  if (next==="confirmed" && await available(c,String(b.room_type),String(b.check_in),String(b.check_out))<Number(b.room_count)) throw new BookingProblem("Not enough inventory to confirm this stay.");
  await c.query("UPDATE amb_web_requests SET status=$2, updated_at=now() WHERE reference=$1",[ref,next]);
}
export async function setCapacity(c:Queryable,room:string,day:string,n:number) {
  await lockInventory(c);
  const used=(await c.query("SELECT coalesce(sum(room_count),0)::int AS n FROM amb_web_requests WHERE room_type=$1 AND status='confirmed' AND check_in<=$2::date AND check_out>$2::date",[room,day])).rows[0];
  if (Number(used.n)>n) throw new BookingProblem("Capacity cannot be less than the rooms already confirmed.");
  await c.query("INSERT INTO amb_web_inventory(room_type,stay_date,web_capacity) VALUES($1,$2,$3) ON CONFLICT(room_type,stay_date) DO UPDATE SET web_capacity=excluded.web_capacity",[room,day,n]);
}
