import type { Metadata } from "next";
import { SignIn } from "@/components/sign-in";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return <SignIn />;
}
