/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Role = 'Employee' | 'HR';
export type AttendanceStatus = 'P' | 'A' | 'H' | 'L'; // Present, Absent, Half-day, Leave

export interface SalaryStructure {
  basic: number;
  hra: number;
  allowances: number;
  deductions: number;
}

export interface LeaveRequest {
  id: string;
  type: 'Paid' | 'Sick' | 'Unpaid';
  start: string;
  end: string;
  remarks: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  comment?: string;
}

export interface Employee {
  employeeId: string;
  name: string;
  email: string;
  password?: string;
  role: Role;
  phone: string;
  address: string;
  jobTitle: string;
  department: string;
  joiningDate: string;
  profilePic: string;
  salary: SalaryStructure;
  attendance: Record<string, AttendanceStatus>;
  leaveRequests: LeaveRequest[];
  documents: string[];
  _checkInTime?: string | null;
  _checkOutTime?: string | null;
}

export interface SystemDatabase {
  employees: Record<string, Employee>;
}

export interface UserSession {
  employeeId: string;
  role: Role;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  type: 'attendance' | 'leave' | 'payroll' | 'onboarding';
  message: string;
  employeeId: string;
  employeeName: string;
}
