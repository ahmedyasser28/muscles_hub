// Admin API Client integrated with Muscles Hub .NET 10 Web API

import { apiFetch } from "./client";
import { AdminUser, PromoteUserResponse } from "@/types/admin";

export async function getAdminTrainees(): Promise<AdminUser[]> {
  const users = await apiFetch<Omit<AdminUser, "role">[]>("/admin/users");
  return users.map((u) => ({ ...u, role: "Trainee" as const }));
}

export async function getAdminCoaches(): Promise<AdminUser[]> {
  const users = await apiFetch<Omit<AdminUser, "role">[]>("/admin/users/coaches");
  return users.map((u) => ({ ...u, role: "Coach" as const }));
}

export async function getAllAdminUsers(): Promise<AdminUser[]> {
  const [trainees, coaches] = await Promise.all([
    getAdminTrainees(),
    getAdminCoaches(),
  ]);
  return [...trainees, ...coaches];
}

export async function promoteTraineeToCoach(
  userId: number
): Promise<PromoteUserResponse> {
  return apiFetch<PromoteUserResponse>(`/admin/users/${userId}/make-coach`, {
    method: "POST",
  });
}

export async function deleteAdminUser(userId: number): Promise<void> {
  return apiFetch<void>(`/admin/users/${userId}`, {
    method: "DELETE",
  });
}
