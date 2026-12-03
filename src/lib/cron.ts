import "server-only";
import { timingSafeEqual } from "node:crypto";
export function authorisedCron(request: Request): boolean {
 const secret=process.env.CRON_SECRET;if(!secret||secret.length<16)return false;
 const expected=Buffer.from(`Bearer ${secret}`),actual=Buffer.from(request.headers.get("authorization")??"");
 return actual.length===expected.length&&timingSafeEqual(actual,expected);
}
