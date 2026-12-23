/* The admin API surface. Both the HTTP client and the mock implement it,
   so screens depend on this interface and never on a concrete transport. */
import type {
  CreateLicenseRequest, Device, License, ListResult, LoginRequest,
  LoginResponse, Plan, Stats, UpsertPlanRequest, User,
} from './types';

export interface AdminApi {
  login(body: LoginRequest): Promise<LoginResponse>;

  getStats(): Promise<Stats>;

  getUsers(): Promise<ListResult<User>>;
  activateUser(id: string): Promise<User>;
  suspendUser(id: string): Promise<User>;
  assignPlan(id: string, planId: string): Promise<User>;

  getLicenses(): Promise<ListResult<License>>;
  createLicenses(body: CreateLicenseRequest): Promise<License[]>;

  getDevices(): Promise<ListResult<Device>>;
  blockDevice(id: string, reason: string): Promise<Device>;
  unblockDevice(id: string): Promise<Device>;

  getPlans(): Promise<ListResult<Plan>>;
  upsertPlan(body: UpsertPlanRequest): Promise<Plan>;
}
