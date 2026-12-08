// Admin Domain Models matching .NET 10 Web API contracts

export interface AdminUser {
  id: number;
  email: string;
  fullName: string;
  role: "Trainee" | "Coach" | "Admin";
}

export interface PromoteUserResponse {
  id: number;
  email: string;
  fullName: string;
  role: string;
}

export interface AdminStats {
  totalUsers: number;
  totalTrainees: number;
  totalCoaches: number;
}
