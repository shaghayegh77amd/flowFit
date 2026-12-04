import { redirect } from "next/navigation";
import { getIdentity, homeFor } from "@/lib/auth";
export default async function Home() {
  const identity = await getIdentity();
  redirect(identity ? homeFor(identity.roles) : "/login");
}
