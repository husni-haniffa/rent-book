"use client";

import { useAuth } from "@clerk/nextjs";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

async function syncProfile() {
  const response = await fetch("/api/profiles/sync", { method: "POST" });

  if (!response.ok) {
    throw new Error(`Profile sync failed with status ${response.status}`);
  }
}

export function ProfileSync() {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const attemptedUserId = useRef<string | null>(null);
  const { mutate } = useMutation({
    mutationKey: ["profiles", "sync", userId],
    mutationFn: syncProfile,
    retry: 2,
    onError(error) {
      console.error("Unable to sync the signed-in user's profile", error);
    },
  });

  useEffect(() => {
    if (!isLoaded) {
      return;
    }

    if (!isSignedIn || !userId) {
      attemptedUserId.current = null;
      return;
    }

    if (attemptedUserId.current === userId) {
      return;
    }

    attemptedUserId.current = userId;
    mutate();
  }, [isLoaded, isSignedIn, userId, mutate]);

  return null;
}
