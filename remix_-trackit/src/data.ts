/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SystemDatabase } from "./types";

// Helper to format Date objects as 'YYYY-MM-DD'
export function formatDateString(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function getTodayDateString(): string {
  return formatDateString(new Date());
}

export function offsetDateString(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return formatDateString(d);
}

// Generate a mock history of attendance
function generateMockAttendance(shiftSeed: number): Record<string, 'P' | 'A' | 'H' | 'L'> {
  const attendance: Record<string, 'P' | 'A' | 'H' | 'L'> = {};
  
  // Create history for past 20 days
  for (let i = 20; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dayOfWeek = d.getDay();
    
    if (dayOfWeek === 0 || dayOfWeek === 6) continue; // skip weekends
    
    const dateStr = formatDateString(d);
    const mod = (i + shiftSeed) % 9;
    
    if (mod === 0) {
      attendance[dateStr] = 'H'; // Half-day
    } else if (mod === 4) {
      attendance[dateStr] = 'A'; // Absent
    } else if (mod === 7) {
      attendance[dateStr] = 'L'; // Leave
    } else {
      attendance[dateStr] = 'P'; // Present
    }
  }
  return attendance;
}

export const INITIAL_DATABASE: SystemDatabase = {
  employees: {
    E100: {
      employeeId: "E100",
      name: "Priya Sharma",
      email: "admin@trackit.hr",
      password: "admin123",
      role: "HR",
      phone: "+91 90000 11111",
      address: "204, Lake View Apartments, Kolkata",
      jobTitle: "HR Manager",
      department: "Human Resources",
      joiningDate: "2019-03-11",
      profilePic: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
      salary: {
        basic: 68000,
        hra: 27200,
        allowances: 10000,
        deductions: 5500,
      },
      attendance: generateMockAttendance(0),
      leaveRequests: [],
      documents: ["Offer Letter.pdf", "PAN Card.pdf", "Adamas University Certificate.pdf"],
    },
    E101: {
      employeeId: "E101",
      name: "Sayan Kundu",
      email: "sayan@trackit.hr",
      password: "pass123",
      role: "Employee",
      phone: "+91 90000 22222",
      address: "12 Salt Lake Sector V, Kolkata",
      jobTitle: "Software Engineer",
      department: "Engineering",
      joiningDate: "2022-07-01",
      profilePic: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80",
      salary: {
        basic: 52000,
        hra: 20800,
        allowances: 7500,
        deductions: 4200,
      },
      attendance: generateMockAttendance(1),
      leaveRequests: [
        {
          id: "L1",
          type: "Sick",
          start: offsetDateString(-5),
          end: offsetDateString(-4),
          remarks: "Suffering from seasonal fever",
          status: "Approved",
          comment: "Approved. Take rest and stay hydrated.",
        },
        {
          id: "L2",
          type: "Paid",
          start: offsetDateString(4),
          end: offsetDateString(6),
          remarks: "Family trip and personal commitments",
          status: "Pending",
          comment: "",
        }
      ],
      documents: ["Offer Letter.pdf", "Aadhaar Card.pdf"],
    },
    E102: {
      employeeId: "E102",
      name: "Soham Bera",
      email: "soham@trackit.hr",
      password: "pass123",
      role: "Employee",
      phone: "+91 90000 33333",
      address: "88 Park Street, Kolkata",
      jobTitle: "Product Designer",
      department: "Design",
      joiningDate: "2021-01-18",
      profilePic: "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80",
      salary: {
        basic: 48000,
        hra: 19200,
        allowances: 6000,
        deductions: 3800,
      },
      attendance: generateMockAttendance(3),
      leaveRequests: [
        {
          id: "L3",
          type: "Unpaid",
          start: offsetDateString(2),
          end: offsetDateString(2),
          remarks: "Urgent personal bank work",
          status: "Pending",
          comment: "",
        }
      ],
      documents: ["Offer Letter.pdf", "Degree.pdf"],
    },
    E103: {
      employeeId: "E103",
      name: "Rahit Das",
      email: "rahit@trackit.hr",
      password: "pass123",
      role: "Employee",
      phone: "+91 90000 44444",
      address: "5 Ballygunge Place, Kolkata",
      jobTitle: "Sales Executive",
      department: "Sales",
      joiningDate: "2023-05-22",
      profilePic: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
      salary: {
        basic: 39000,
        hra: 15600,
        allowances: 5000,
        deductions: 3100,
      },
      attendance: generateMockAttendance(5),
      leaveRequests: [],
      documents: ["Offer Letter.pdf", "ID Card.pdf"],
    }
  }
};

export const INITIAL_ACTIVITY_LOGS = [
  {
    id: "act-1",
    timestamp: "10 mins ago",
    type: "attendance",
    message: "Sayan Kundu checked in today at 09:14 AM.",
    employeeId: "E101",
    employeeName: "Sayan Kundu"
  },
  {
    id: "act-2",
    timestamp: "1 hour ago",
    type: "leave",
    message: "Soham Bera submitted a Paid leave request for next week.",
    employeeId: "E102",
    employeeName: "Soham Bera"
  },
  {
    id: "act-3",
    timestamp: "1 day ago",
    type: "onboarding",
    message: "New credentials created for Rahit Das.",
    employeeId: "E103",
    employeeName: "Rahit Das"
  },
  {
    id: "act-4",
    timestamp: "2 days ago",
    type: "leave",
    message: "Priya Sharma approved Sayan Kundu's Sick leave request.",
    employeeId: "E100",
    employeeName: "Priya Sharma"
  }
];
