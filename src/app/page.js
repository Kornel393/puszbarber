"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";

export default function Home() {
  const { user, ready } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace("/logowanie");
    else if (user.role === "technik") router.replace("/technik");
    else router.replace("/zgloszenia");
  }, [ready, user, router]);

  return <p className="p-8 text-gray-400">Ładowanie...</p>;
}