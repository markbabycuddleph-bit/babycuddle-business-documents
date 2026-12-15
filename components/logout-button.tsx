"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function LogoutButton() {
  const router = useRouter();

  const handleLogout = async () => {
    await authClient.signOut({
      fetchOptions: {
        onSuccess: () => {
          router.replace("/login");
          router.refresh();
        },
      },
    });
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      className="rounded-full border border-[#E8E2DC] bg-white px-4 py-2 text-sm font-medium text-[#2C3E50] transition hover:bg-[#F7F4F0]"
    >
      Logout
    </button>
  );
}
