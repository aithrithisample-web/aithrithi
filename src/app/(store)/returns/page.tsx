export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";

export default function ReturnsRedirect() {
  redirect("/return-policy");
}
