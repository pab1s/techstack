import type { Metadata } from "next";
import { AuthEditorial } from "@/components/auth/AuthEditorial";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = {
  title: "Sign in",
  description:
    "Sign in to TechStack to follow engineering publications, save posts, and read a feed ranked by real discussion.",
};

export default function LoginPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-16 pt-5 sm:px-6 lg:px-8 lg:pt-12">
      <div className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr] lg:items-stretch lg:gap-8">
        <div className="min-w-0">
          <AuthEditorial variant="login" />
        </div>
        <div className="flex min-w-0 flex-col justify-center">
          <AuthForm mode="login" />
        </div>
      </div>
    </div>
  );
}
