export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

export default function RefundPolicyRedirect() {
  redirect("/return-policy");
}
