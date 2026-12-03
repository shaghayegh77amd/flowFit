import { redirect } from "next/navigation";
import { getIdentity } from "@/lib/auth";
export default async function Home() {
  const identity = await getIdentity();
  redirect(identity?.profile.role === "coach" ? "/coach" : identity?.profile.role === "student" ? "/student" : "/login");
}
