/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { 
  Home, User, Clock, Calendar, Wallet, Users, Check, LogOut, Bell, 
  FileText, ArrowLeft, Trash2, Camera, Phone, MapPin, Sparkles, X, 
  AlertCircle, ShieldCheck, ChevronLeft, ChevronRight, CheckCircle2,
  CalendarDays, TrendingUp, Briefcase, Award, Download, Cloud, ExternalLink
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { SystemDatabase, Employee, Role, LeaveRequest, ActivityLog } from "./types";
import { INITIAL_DATABASE, INITIAL_ACTIVITY_LOGS, getTodayDateString, offsetDateString } from "./data";
import Auth from "./components/Auth";
import Copilot from "./components/Copilot";
import GoogleDriveManager from "./components/GoogleDriveManager";

export default function App() {
  // Sync DB and Session from localstorage
  const [database, setDatabase] = useState<SystemDatabase>(() => {
    const saved = localStorage.getItem("trackit-hrms-db");
    return saved ? JSON.parse(saved) : INITIAL_DATABASE;
  });

  const [session, setSession] = useState<{ employeeId: string; role: Role } | null>(() => {
    const saved = localStorage.getItem("trackit-hrms-session");
    return saved ? JSON.parse(saved) : null;
  });

  const [view, setView] = useState<string>("dashboard");
  const [selectedEmpId, setSelectedEmpId] = useState<string | null>(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [editSalaryFor, setEditSalaryFor] = useState<string | null>(null);

  // Leave calendar range
  const [leaveRangeStart, setLeaveRangeStart] = useState<string | null>(null);
  const [leaveRangeEnd, setLeaveRangeEnd] = useState<string | null>(null);
  const [calMonthOffset, setCalMonthOffset] = useState(0);

  // Toast System
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [showSignoutModal, setShowSignoutModal] = useState(false);

  // Activity logs feed (simulates live responsive actions)
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>(INITIAL_ACTIVITY_LOGS);

  // Persist DB
  useEffect(() => {
    localStorage.setItem("trackit-hrms-db", JSON.stringify(database));
  }, [database]);

  // Persist Session
  useEffect(() => {
    if (session) {
      localStorage.setItem("trackit-hrms-session", JSON.stringify(session));
    } else {
      localStorage.removeItem("trackit-hrms-session");
    }
  }, [session]);

  // Helper for live toast
  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg(null);
    }, 3500);
  };

  // Real-time Event Simulator to show actual active response on the HR dashboard
  useEffect(() => {
    if (!session) return;

    const interval = setInterval(() => {
      // Pick a random employee who is not the currently logged in user
      const otherEmps = (Object.values(database.employees) as Employee[]).filter(
        e => e.employeeId !== session.employeeId
      );
      if (otherEmps.length === 0) return;

      const randomEmp = otherEmps[Math.floor(Math.random() * otherEmps.length)];
      const actionTypes = ["checkin", "leave_apply", "doc_upload"];
      const randomAction = actionTypes[Math.floor(Math.random() * actionTypes.length)];

      let logMessage = "";
      if (randomAction === "checkin") {
        const checkTime = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
        logMessage = `${randomEmp.name} checked in today at ${checkTime}.`;
        
        // Update database context in real-time
        const today = getTodayDateString();
        if (!database.employees[randomEmp.employeeId].attendance[today]) {
          setDatabase(prev => {
            const next = { ...prev };
            next.employees[randomEmp.employeeId].attendance[today] = "P";
            return next;
          });
        }
      } else if (randomAction === "leave_apply") {
        const types: Array<'Paid' | 'Sick' | 'Unpaid'> = ["Paid", "Sick", "Unpaid"];
        const leaveType = types[Math.floor(Math.random() * types.length)];
        logMessage = `${randomEmp.name} submitted a new ${leaveType} leave request.`;

        // Append to employee's request list dynamically
        const reqId = "L" + Date.now();
        setDatabase(prev => {
          const next = { ...prev };
          next.employees[randomEmp.employeeId].leaveRequests.push({
            id: reqId,
            type: leaveType,
            start: offsetDateString(3),
            end: offsetDateString(4),
            remarks: "Urgent family commitment",
            status: "Pending"
          });
          return next;
        });
      } else {
        logMessage = `${randomEmp.name} successfully uploaded 'ID_Verification_Document.pdf'.`;
        setDatabase(prev => {
          const next = { ...prev };
          if (!next.employees[randomEmp.employeeId].documents.includes("ID_Verification_Document.pdf")) {
            next.employees[randomEmp.employeeId].documents.push("ID_Verification_Document.pdf");
          }
          return next;
        });
      }

      // Prepend log to live activity log
      const newLog: ActivityLog = {
        id: "log-" + Date.now(),
        timestamp: "Just now",
        type: (randomAction === "leave_apply" ? "leave" : randomAction === "doc_upload" ? "onboarding" : "attendance") as any,
        message: logMessage,
        employeeId: randomEmp.employeeId,
        employeeName: randomEmp.name
      };

      setActivityLogs(prev => [newLog, ...prev.slice(0, 7)]);
      triggerToast(logMessage);
    }, 24000); // Trigger every 24 seconds for dynamic lifelike environment

    return () => clearInterval(interval);
  }, [session, database]);

  // Auth outcomes
  const handleLoginSuccess = (employeeId: string, role: Role) => {
    setSession({ employeeId, role });
    setView("dashboard");
    setSelectedEmpId(null);
    setEditingProfile(false);
    triggerToast(`Welcome back, ${database.employees[employeeId].name.split(" ")[0]}!`);
  };

  const handleRegisterSuccess = (updatedDb: SystemDatabase, employeeId: string, role: Role) => {
    setDatabase(updatedDb);
    setSession({ employeeId, role });
    setView("dashboard");
    setSelectedEmpId(null);
    setEditingProfile(false);
    triggerToast("Registration approved! Welcome to the workspace.");
  };

  const handleSignOut = () => {
    setSession(null);
    setShowSignoutModal(false);
    setSelectedEmpId(null);
    setView("dashboard");
    triggerToast("You have been securely signed out.");
  };

  // Get current active employee (handling HR view of other employees)
  const getActiveEmployee = (): Employee => {
    if (!session) throw new Error("No active session");
    const targetId = (session.role === "HR" && selectedEmpId) ? selectedEmpId : session.employeeId;
    return database.employees[targetId] || database.employees[session.employeeId];
  };

  // Check-In / Check-Out Actions
  const handleCheckIn = () => {
    const emp = getActiveEmployee();
    const today = getTodayDateString();
    const timeNow = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });

    setDatabase(prev => {
      const next = { ...prev };
      const current = next.employees[emp.employeeId];
      current.attendance[today] = "P";
      current._checkInTime = timeNow;
      current._checkOutTime = null;
      return next;
    });

    triggerToast("Checked in successfully. Welcome to work!");
  };

  const handleCheckOut = () => {
    const emp = getActiveEmployee();
    const timeNow = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });

    setDatabase(prev => {
      const next = { ...prev };
      const current = next.employees[emp.employeeId];
      current._checkOutTime = timeNow;
      return next;
    });

    triggerToast("Checked out successfully. Have a safe journey home!");
  };

  // Leave Submit
  const handleApplyLeave = (type: 'Paid' | 'Sick' | 'Unpaid', remarks: string) => {
    if (!leaveRangeStart) {
      triggerToast("Please pick at least one date on the calendar.");
      return;
    }
    const emp = getActiveEmployee();
    const newReq: LeaveRequest = {
      id: "L-" + Date.now(),
      type,
      start: leaveRangeStart,
      end: leaveRangeEnd || leaveRangeStart,
      remarks: remarks || "Personal reason",
      status: "Pending"
    };

    setDatabase(prev => {
      const next = { ...prev };
      next.employees[emp.employeeId].leaveRequests.push(newReq);
      return next;
    });

    setLeaveRangeStart(null);
    setLeaveRangeEnd(null);
    triggerToast("Leave request submitted to HR.");
  };

  // Approval action
  const handleReviewLeave = (empId: string, reqId: string, action: 'Approved' | 'Rejected', comment: string) => {
    setDatabase(prev => {
      const next = { ...prev };
      const emp = next.employees[empId];
      const req = emp.leaveRequests.find(r => r.id === reqId);
      if (req) {
        req.status = action;
        req.comment = comment;

        // Mark on attendance calendar if approved
        if (action === "Approved") {
          let current = new Date(req.start);
          const end = new Date(req.end);
          while (current <= end) {
            const formatted = current.toISOString().slice(0, 10);
            emp.attendance[formatted] = "L";
            current.setDate(current.getDate() + 1);
          }
        }
      }
      return next;
    });

    triggerToast(`Leave request ${action.toLowerCase()} successfully.`);
  };

  const handleAttachDocument = (docName: string) => {
    const emp = getActiveEmployee();
    setDatabase(prev => {
      const next = { ...prev };
      const currentEmp = next.employees[emp.employeeId];
      if (!currentEmp.documents.includes(docName)) {
        currentEmp.documents.push(docName);
      }
      return next;
    });
  };

  const handleDetachDocument = (docName: string) => {
    const emp = getActiveEmployee();
    const confirmed = window.confirm(`Are you sure you want to detach "${docName}" from your active onboarding profile?`);
    if (!confirmed) return;
    setDatabase(prev => {
      const next = { ...prev };
      const currentEmp = next.employees[emp.employeeId];
      currentEmp.documents = currentEmp.documents.filter(d => d !== docName);
      return next;
    });
    triggerToast(`Detached "${docName}" from onboarding records.`);
  };

  if (!session) {
    return (
      <>
        <Auth 
          database={database}
          onLoginSuccess={handleLoginSuccess}
          onRegisterSuccess={handleRegisterSuccess}
        />
        {/* Simple inline toaster for onboarding portal */}
        <AnimatePresence>
          {toastMsg && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="fixed bottom-6 left-6 z-50 bg-ink text-[#7EE0D3] font-sans font-medium px-4 py-3 rounded-xl border border-teal-brand shadow-lg text-xs"
            >
              {toastMsg}
            </motion.div>
          )}
        </AnimatePresence>
      </>
    );
  }

  const currentUser = database.employees[session.employeeId];
  const activeEmp = getActiveEmployee();

  return (
    <div className="min-h-screen bg-paper flex md:flex-row flex-col antialiased font-sans text-ink">
      
      {/* Toast Notification */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: -40, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: -40, x: "-50%" }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-50 bg-ink-soft text-white px-5 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 border border-border-gray max-w-sm w-full text-xs font-medium"
          >
            <span className="w-2 h-2 rounded-full bg-primary-orange animate-ping"></span>
            <p className="flex-1">{toastMsg}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sign Out Confirmation Modal */}
      <AnimatePresence>
        {showSignoutModal && (
          <div className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white max-w-sm w-full rounded-2xl p-6 border border-border-gray shadow-2xl text-center"
            >
              <div className="w-12 h-12 rounded-full bg-coral-tint text-coral-brand mx-auto flex items-center justify-center mb-3">
                <LogOut size={22} />
              </div>
              <h3 className="font-serif font-bold text-lg text-ink">Sign Out, {currentUser.name.split(" ")[0]}?</h3>
              <p className="text-xs text-slate-gray mt-1 leading-relaxed">
                You will need your security credentials to log back in to your company portal.
              </p>
              <div className="flex gap-3 mt-5">
                <button
                  onClick={() => setShowSignoutModal(false)}
                  className="flex-1 py-2 rounded-xl border border-border-gray text-xs font-semibold hover:bg-neutral-tint cursor-pointer"
                >
                  Stay
                </button>
                <button
                  onClick={handleSignOut}
                  className="flex-1 py-2 rounded-xl bg-linear-to-br from-coral-brand to-red-600 text-white text-xs font-semibold cursor-pointer shadow-md shadow-red-500/10"
                >
                  Sign Out
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Desktop & Tablet Sidebar */}
      <div className="md:w-60 w-full shrink-0 bg-white border-r border-border-gray sticky top-0 h-auto md:h-screen flex flex-col p-5 justify-between">
        <div>
          {/* Logo */}
          <div className="flex items-center gap-2 mb-8">
            <div className="w-7 h-7 rounded-lg bg-linear-to-br from-primary-orange to-primary-dark flex items-center justify-center shadow-md">
              <ShieldCheck size={16} className="text-white" />
            </div>
            <span className="font-serif font-bold text-lg tracking-wide text-ink">TrackIt</span>
          </div>

          {/* Nav Items */}
          <nav className="space-y-1.5">
            {[
              { id: "dashboard", label: "Dashboard", icon: Home },
              { id: "profile", label: "My Profile", icon: User },
              { id: "attendance", label: "Attendance", icon: Clock },
              { id: "leave", label: "Leave Requests", icon: Calendar },
              { id: "payroll", label: "Payroll", icon: Wallet },
              { id: "documents", label: "Google Drive", icon: Cloud },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setView(item.id);
                    setSelectedEmpId(null);
                    setEditingProfile(false);
                    setEditSalaryFor(null);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    view === item.id && !selectedEmpId
                      ? "bg-ink text-white shadow-md shadow-ink/10"
                      : "text-slate-gray hover:bg-neutral-tint hover:text-ink"
                  }`}
                >
                  <Icon size={16} />
                  <span>{item.label}</span>
                </button>
              );
            })}

            {/* HR specific navigation items */}
            {session.role === "HR" && (
              <div className="pt-4 border-t border-border-gray mt-4 space-y-1.5">
                <span className="block text-[10px] font-bold text-slate-light uppercase tracking-wider pl-3.5 mb-1">HR Administration</span>
                <button
                  onClick={() => {
                    setView("employees");
                    setSelectedEmpId(null);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    view === "employees"
                      ? "bg-ink text-white shadow-md shadow-ink/10"
                      : "text-slate-gray hover:bg-neutral-tint hover:text-ink"
                  }`}
                >
                  <Users size={16} />
                  <span>Team Directory</span>
                </button>

                <button
                  onClick={() => {
                    setView("approvals");
                    setSelectedEmpId(null);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    view === "approvals"
                      ? "bg-ink text-white shadow-md shadow-ink/10"
                      : "text-slate-gray hover:bg-neutral-tint hover:text-ink"
                  }`}
                >
                  <CheckCircle2 size={16} />
                  <span>Review Approvals</span>
                </button>
              </div>
            )}
          </nav>
        </div>

        {/* User Footer Account Info */}
        <div className="border-t border-border-gray pt-4 mt-6">
          <div className="flex items-center gap-3 mb-3 pl-1">
            {currentUser.profilePic ? (
              <img src={currentUser.profilePic} className="w-8 h-8 rounded-full object-cover border border-border-gray" alt="" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-primary-tint text-primary-dark font-bold text-xs flex items-center justify-center">
                {currentUser.name.split(" ").map(w => w[0]).join("")}
              </div>
            )}
            <div>
              <p className="text-xs font-bold text-ink leading-tight">{currentUser.name}</p>
              <p className="text-[10px] text-slate-light">{currentUser.role === 'HR' ? "HR Officer" : currentUser.jobTitle}</p>
            </div>
          </div>
          <button
            onClick={() => setShowSignoutModal(true)}
            className="w-full py-2 bg-paper text-slate-gray hover:text-red-600 hover:bg-coral-tint/30 transition-all rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer border border-border-gray hover:border-coral-brand/20"
          >
            <LogOut size={13} />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Main Workspace Workspace */}
      <main className="flex-1 p-6 md:p-8 overflow-y-auto animate-fade-in max-w-7xl mx-auto w-full">
        <AnimatePresence mode="wait">
          
          {/* Back button link when viewing foreign employee */}
          {session.role === "HR" && selectedEmpId && (
            <button
              onClick={() => setSelectedEmpId(null)}
              className="inline-flex items-center gap-1 text-xs text-slate-gray hover:text-ink font-bold mb-4 cursor-pointer"
            >
              <ArrowLeft size={14} /> Back to Administration Control
            </button>
          )}

          {/* Render Route view */}
          {view === "dashboard" && (
            <motion.div key="dashboard-route" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              
              {/* Dynamic Welcome Hero banner */}
              <div className="relative rounded-2xl overflow-hidden mb-6 p-6 md:p-8 text-white min-h-[180px] flex items-center justify-between shadow-lg">
                <div 
                  className="absolute inset-0 bg-cover bg-center scale-105" 
                  style={{ backgroundImage: `url('https://images.unsplash.com/photo-1497366216548-37526070297c?w=1200&auto=format&fit=crop&q=80')` }}
                ></div>
                <div className="absolute inset-0 bg-linear-to-r from-ink/95 via-[#1F3A3A]/90 to-teal-dark/70"></div>
                <div className="relative z-10 flex flex-col md:flex-row md:items-center gap-5 justify-between w-full">
                  <div className="flex items-center gap-4">
                    {activeEmp.profilePic ? (
                      <img src={activeEmp.profilePic} className="w-16 h-16 rounded-full object-cover border-2 border-white/20" alt="" />
                    ) : (
                      <div className="w-16 h-16 rounded-full bg-linear-to-br from-primary-orange to-primary-dark font-serif font-bold text-lg flex items-center justify-center">
                        {activeEmp.name.split(" ").map(w => w[0]).join("")}
                      </div>
                    )}
                    <div>
                      <h1 className="font-serif font-bold text-2xl md:text-3xl">Hello, {activeEmp.name.split(" ")[0]}!</h1>
                      <p className="text-slate-light text-xs mt-1">{activeEmp.jobTitle} · {activeEmp.department}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 self-start md:self-auto">
                    <a
                      href="/api/download-html"
                      download="trackit_hrms.html"
                      onClick={() => triggerToast("Downloading standalone HTML application...")}
                      className="inline-flex items-center gap-2 bg-linear-to-br from-primary-orange to-primary-dark text-white font-bold text-xs px-4 py-2.5 rounded-2xl shadow-md cursor-pointer hover:scale-102 transition-transform"
                    >
                      <Download size={14} />
                      <span>Download Standalone HTML</span>
                    </a>
                    
                    <div className="flex items-center gap-3 bg-white/10 border border-white/15 px-4 py-2.5 rounded-2xl backdrop-blur-md">
                      <Clock size={16} className="text-[#7EE0D3]" />
                      <span className="font-mono text-sm font-semibold tracking-wider">
                        {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* STATS SECTION */}
              {session.role === "Employee" || selectedEmpId ? (
                /* EMPLOYEE HOME STATS */
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-6">
                  <div className="bg-white border border-border-gray rounded-2xl p-5 shadow-xs">
                    <p className="text-[10px] font-bold text-slate-light tracking-wider uppercase">Attendance Rate</p>
                    <div className="flex items-baseline gap-1 mt-1.5">
                      <span className="font-serif text-3xl font-bold text-ink">
                        {Math.round((Object.values(activeEmp.attendance).filter(st => st === 'P').length / (Object.keys(activeEmp.attendance).length || 1)) * 100)}%
                      </span>
                    </div>
                    <p className="text-[10.5px] text-slate-gray mt-1 font-semibold">Based on past 20 working days</p>
                  </div>

                  <div className="bg-white border border-border-gray rounded-2xl p-5 shadow-xs">
                    <p className="text-[10px] font-bold text-slate-light tracking-wider uppercase">Pending leaves</p>
                    <div className="flex items-baseline gap-1 mt-1.5">
                      <span className="font-serif text-3xl font-bold text-ink">
                        {activeEmp.leaveRequests.filter(r => r.status === 'Pending').length}
                      </span>
                    </div>
                    <p className="text-[10.5px] text-slate-gray mt-1 font-semibold">Awaiting HR authorization</p>
                  </div>

                  <div className="bg-white border border-border-gray rounded-2xl p-5 shadow-xs">
                    <p className="text-[10px] font-bold text-slate-light tracking-wider uppercase">Estimated Net Pay</p>
                    <div className="flex items-baseline gap-1 mt-1.5">
                      <span className="font-serif text-3xl font-bold text-ink">
                        ₹{(activeEmp.salary.basic + activeEmp.salary.hra + activeEmp.salary.allowances - activeEmp.salary.deductions).toLocaleString("en-IN")}
                      </span>
                    </div>
                    <p className="text-[10.5px] text-slate-gray mt-1 font-semibold">Credited on last day of cycle</p>
                  </div>
                </div>
              ) : (
                /* HR EXECUTIVE OVERALL STATS */
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-6">
                  <div className="bg-white border border-border-gray rounded-2xl p-5 shadow-xs">
                    <p className="text-[10px] font-bold text-slate-light tracking-wider uppercase">Total Headcount</p>
                    <div className="flex items-baseline gap-1 mt-1.5">
                      <span className="font-serif text-3xl font-bold text-ink">
                        {Object.keys(database.employees).length}
                      </span>
                    </div>
                    <p className="text-[10.5px] text-slate-gray mt-1 font-semibold">Active enterprise workspace</p>
                  </div>

                  <div className="bg-white border border-border-gray rounded-2xl p-5 shadow-xs">
                    <p className="text-[10px] font-bold text-slate-light tracking-wider uppercase">Awaiting Leave Review</p>
                    <div className="flex items-baseline gap-1 mt-1.5">
                      <span className="font-serif text-3xl font-bold text-ink">
                        {(Object.values(database.employees) as Employee[]).reduce((acc, emp) => acc + emp.leaveRequests.filter(r => r.status === 'Pending').length, 0)}
                      </span>
                    </div>
                    <p className="text-[10.5px] text-slate-gray mt-1 font-semibold">Requires HR decision</p>
                  </div>

                  <div className="bg-white border border-border-gray rounded-2xl p-5 shadow-xs">
                    <p className="text-[10px] font-bold text-slate-light tracking-wider uppercase">Checked-In Today</p>
                    <div className="flex items-baseline gap-1 mt-1.5">
                      <span className="font-serif text-3xl font-bold text-ink">
                        {(Object.values(database.employees) as Employee[]).filter(e => e.attendance[getTodayDateString()] === "P").length}
                      </span>
                    </div>
                    <p className="text-[10.5px] text-slate-gray mt-1 font-semibold">Active team presence today</p>
                  </div>
                </div>
              )}

              {/* GRID SECTIONS */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* Visual Attendance Dot Strip & Ring */}
                <div className="bg-white rounded-2xl border border-border-gray p-5 shadow-xs">
                  <h3 className="font-serif font-bold text-md text-ink mb-1">Weekly Presence Strip</h3>
                  <p className="text-xs text-slate-gray mb-4">Latest 7 working days attendance tracking status.</p>
                  <div className="flex items-center gap-3 flex-wrap">
                    {/* Render strip */}
                    <div className="flex gap-2.5">
                      {Array.from({ length: 7 }).map((_, idx) => {
                        const d = new Date();
                        d.setDate(d.getDate() - (6 - idx));
                        // skip weekends for display strip
                        const dateStr = d.toISOString().slice(0, 10);
                        const dowStr = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][d.getDay()];
                        const status = activeEmp.attendance[dateStr];

                        const colors: Record<string, string> = {
                          P: "bg-teal-tint text-teal-dark border-teal-dark/20",
                          A: "bg-coral-tint text-coral-brand border-coral-brand/20",
                          H: "bg-amber-tint text-amber-brand border-amber-brand/20",
                          L: "bg-blue-tint text-blue-brand border-blue-brand/20",
                        };

                        return (
                          <div 
                            key={idx} 
                            className={`w-12 h-16 rounded-xl border flex flex-col items-center justify-center shadow-2xs ${
                              status ? colors[status] : "bg-neutral-tint text-slate-gray border-border-gray"
                            }`}
                          >
                            <span className="text-[10px] font-bold uppercase">{dowStr}</span>
                            <div className={`w-2 h-2 rounded-full mt-2 ${status ? "bg-current" : "bg-slate-light"}`}></div>
                          </div>
                        );
                      })}
                    </div>
                    
                    {/* Circular visual marker */}
                    <div className="flex items-center gap-3 mt-4 sm:mt-0 sm:ml-auto">
                      <div className="text-right">
                        <span className="text-xs font-bold text-ink block">Presence</span>
                        <span className="text-[10px] text-slate-light">Target 90%+</span>
                      </div>
                      <div className="w-12 h-12 rounded-full border-4 border-teal-brand/25 border-t-teal-brand flex items-center justify-center font-mono text-xs font-bold text-ink">
                        {Math.round((Object.values(activeEmp.attendance).filter(st => st === 'P').length / (Object.keys(activeEmp.attendance).length || 1)) * 100)}%
                      </div>
                    </div>
                  </div>
                </div>

                {/* Simulated Real-Time activity logs feed */}
                <div className="bg-white rounded-2xl border border-border-gray p-5 shadow-xs">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-serif font-bold text-md text-ink">Live Activity Logs</h3>
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-tint text-teal-dark">
                      <span className="w-1.5 h-1.5 rounded-full bg-teal-brand animate-pulse"></span> Active Feed
                    </span>
                  </div>
                  <div className="space-y-3 h-[120px] overflow-y-auto pr-1">
                    {activityLogs.map((log) => (
                      <div key={log.id} className="flex gap-2 text-xs border-b border-border-gray/50 pb-2 last:border-0 last:pb-0">
                        <span className="text-[10px] font-semibold text-slate-light pt-0.5 shrink-0 w-16">{log.timestamp}</span>
                        <p className="text-slate-gray flex-1">
                          <strong className="text-ink font-bold">{log.employeeName}</strong>: {log.message}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

              {/* TEAM DIRECTORY QUICK VIEW FOR ADMINS */}
              {session.role === "HR" && !selectedEmpId && (
                <div className="bg-white rounded-2xl border border-border-gray p-5 shadow-xs mt-6">
                  <h3 className="font-serif font-bold text-md text-ink mb-1">Company Workforce Status</h3>
                  <p className="text-xs text-slate-gray mb-4">Live snapshot of corporate workforce attendance profiles.</p>
                  
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-border-gray text-slate-gray text-[11px] uppercase tracking-wider">
                          <th className="pb-3 pl-2">Employee</th>
                          <th className="pb-3">Department</th>
                          <th className="pb-3">Today Attendance</th>
                          <th className="pb-3 text-right pr-2">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-gray/50 text-xs text-slate-gray">
                        {(Object.values(database.employees) as Employee[]).map((emp) => {
                          const status = emp.attendance[getTodayDateString()];
                          return (
                            <tr key={emp.employeeId} className="hover:bg-neutral-tint/40 transition-colors">
                              <td className="py-3.5 pl-2">
                                <div className="flex items-center gap-2.5">
                                  {emp.profilePic ? (
                                    <img src={emp.profilePic} className="w-8 h-8 rounded-full object-cover" alt="" />
                                  ) : (
                                    <div className="w-8 h-8 rounded-full bg-primary-tint text-primary-dark font-bold text-xs flex items-center justify-center">
                                      {emp.name.split(" ").map(w => w[0]).join("")}
                                    </div>
                                  )}
                                  <div>
                                    <p className="font-bold text-ink">{emp.name}</p>
                                    <p className="text-[10px] text-slate-light">{emp.jobTitle}</p>
                                  </div>
                                </div>
                              </td>
                              <td>{emp.department}</td>
                              <td>
                                {status ? (
                                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    status === "P" ? "bg-teal-tint text-teal-dark" : "bg-coral-tint text-coral-brand"
                                  }`}>
                                    {status === "P" ? "Present" : "Leave / Sick"}
                                  </span>
                                ) : (
                                  <span className="text-[11px] text-slate-light">Not Marked</span>
                                )}
                              </td>
                              <td className="text-right pr-2">
                                <button
                                  onClick={() => setSelectedEmpId(emp.employeeId)}
                                  className="px-2.5 py-1 text-[11px] font-bold border border-border-gray hover:border-ink hover:text-ink rounded-lg transition-all cursor-pointer"
                                >
                                  Manage Workspace
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

            </motion.div>
          )}

          {/* MY PROFILE ROUTE */}
          {view === "profile" && (
            <motion.div key="profile-route" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="bg-white rounded-2xl border border-border-gray p-6 shadow-xs">
                <div className="flex items-center justify-between border-b border-border-gray pb-4 mb-6">
                  <div>
                    <h2 className="font-serif text-xl font-bold text-ink">My Professional Profile</h2>
                    <p className="text-xs text-slate-gray">View and securely update your active profile coordinates.</p>
                  </div>
                  <button
                    onClick={() => {
                      if (editingProfile) {
                        // save
                        setDatabase(prev => {
                          const next = { ...prev };
                          next.employees[activeEmp.employeeId] = activeEmp;
                          return next;
                        });
                        setEditingProfile(false);
                        triggerToast("Profile changes securely updated.");
                      } else {
                        setEditingProfile(true);
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-linear-to-br from-primary-orange to-primary-dark text-white font-bold text-xs shadow-md shadow-primary-orange/10 hover:scale-102 transition-transform cursor-pointer"
                  >
                    {editingProfile ? "Save Profile Changes" : "Edit Profile Contact"}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  {/* Photo details */}
                  <div className="flex flex-col items-center border-r border-border-gray/50 pr-4">
                    <div className="relative mb-4">
                      {activeEmp.profilePic ? (
                        <img src={activeEmp.profilePic} className="w-28 h-28 rounded-full object-cover border-4 border-border-gray" alt="" />
                      ) : (
                        <div className="w-28 h-28 rounded-full bg-primary-tint text-primary-dark font-serif font-bold text-4xl flex items-center justify-center">
                          {activeEmp.name.split(" ").map(w => w[0]).join("")}
                        </div>
                      )}
                      
                      {/* Avatar photo change handler simulator */}
                      <label className="absolute bottom-1 right-1 p-2 bg-linear-to-br from-primary-orange to-primary-dark text-white rounded-full shadow-lg hover:scale-110 cursor-pointer">
                        <Camera size={16} />
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const r = new FileReader();
                              r.onload = () => {
                                setDatabase(prev => {
                                  const next = { ...prev };
                                  next.employees[activeEmp.employeeId].profilePic = r.result as string;
                                  return next;
                                });
                                triggerToast("Profile picture updated.");
                              };
                              r.readAsDataURL(file);
                            }
                          }}
                        />
                      </label>
                    </div>

                    <h3 className="font-serif font-bold text-md text-ink">{activeEmp.name}</h3>
                    <p className="text-xs text-slate-light font-medium mt-0.5">{activeEmp.jobTitle}</p>
                    <span className="inline-flex mt-3 px-3 py-0.5 rounded-full bg-teal-tint text-teal-dark text-[10px] font-bold">
                      {activeEmp.role === 'HR' ? "HR Officer (Admin)" : "Employee"}
                    </span>
                  </div>

                  {/* Profile data fields */}
                  <div className="md:col-span-2 space-y-4 text-xs text-slate-gray">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block font-bold text-slate-light mb-1">Full Name</label>
                        <input 
                          type="text" 
                          disabled 
                          value={activeEmp.name}
                          className="w-full bg-neutral-tint text-ink border border-border-gray rounded-xl px-3 py-2 outline-hidden"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-light mb-1">Work Email</label>
                        <input 
                          type="text" 
                          disabled 
                          value={activeEmp.email}
                          className="w-full bg-neutral-tint text-ink border border-border-gray rounded-xl px-3 py-2 outline-hidden"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block font-bold text-slate-light mb-1">Contact Phone</label>
                        <input 
                          type="text" 
                          disabled={!editingProfile}
                          value={activeEmp.phone}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDatabase(prev => {
                              const next = { ...prev };
                              next.employees[activeEmp.employeeId].phone = val;
                              return next;
                            });
                          }}
                          className={`w-full bg-paper text-ink border border-border-gray rounded-xl px-3 py-2 outline-hidden focus:border-primary-orange ${editingProfile ? "ring-1 ring-primary-orange/30" : "bg-neutral-tint/40"}`}
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-light mb-1">Workspace ID</label>
                        <input 
                          type="text" 
                          disabled 
                          value={activeEmp.employeeId}
                          className="w-full bg-neutral-tint text-ink border border-border-gray rounded-xl px-3 py-2 outline-hidden"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-light mb-1">Residential Address</label>
                      <input 
                        type="text" 
                        disabled={!editingProfile}
                        value={activeEmp.address}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDatabase(prev => {
                            const next = { ...prev };
                            next.employees[activeEmp.employeeId].address = val;
                            return next;
                          });
                        }}
                        className={`w-full bg-paper text-ink border border-border-gray rounded-xl px-3 py-2 outline-hidden focus:border-primary-orange ${editingProfile ? "ring-1 ring-primary-orange/30" : "bg-neutral-tint/40"}`}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-border-gray">
                      <div>
                        <span className="block font-bold text-slate-light">Active Department</span>
                        <span className="text-sm font-bold text-ink block mt-0.5">{activeEmp.department}</span>
                      </div>
                      <div>
                        <span className="block font-bold text-slate-light">Joining Date</span>
                        <span className="text-sm font-mono text-ink block mt-0.5">{activeEmp.joiningDate}</span>
                      </div>
                    </div>

                    <div className="pt-5 border-t border-border-gray mt-5">
                      <div className="flex items-center justify-between mb-3">
                        <span className="block font-bold text-slate-light text-xs uppercase tracking-wider">Onboarding Records & Files</span>
                        <button
                          onClick={() => setView("documents")}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-primary-orange hover:underline cursor-pointer"
                        >
                          <Cloud size={13} />
                          <span>Google Drive Linker</span>
                        </button>
                      </div>
                      
                      {activeEmp.documents.length === 0 ? (
                        <div className="bg-neutral-tint/40 p-4 rounded-xl border border-border-gray/30 text-center text-slate-light text-[11px]">
                          No onboarding documents attached yet. Link them from Google Drive workspace!
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {activeEmp.documents.map((doc, idx) => (
                            <div key={idx} className="flex items-center justify-between bg-neutral-tint/30 border border-border-gray/40 rounded-xl p-3 hover:bg-neutral-tint/60 transition-colors">
                              <div className="flex items-center gap-2 min-w-0">
                                <FileText size={16} className="text-primary-orange shrink-0" />
                                <span className="text-xs font-semibold text-ink truncate">{doc}</span>
                              </div>
                              <button
                                onClick={() => handleDetachDocument(doc)}
                                className="p-1 text-slate-light hover:text-red-500 rounded-lg cursor-pointer transition-colors"
                                title="Detach document"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ATTENDANCE ROUTE */}
          {view === "attendance" && (
            <motion.div key="attendance-route" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Active Check-In form */}
                <div className="lg:col-span-1 bg-white rounded-2xl border border-border-gray p-5 shadow-xs flex flex-col justify-between">
                  <div>
                    <h2 className="font-serif text-lg font-bold text-ink">Sign Attendance</h2>
                    <p className="text-xs text-slate-gray mb-4">Log in or out of your active shifts on site.</p>
                    
                    <div className="bg-neutral-tint p-4 rounded-xl border border-border-gray/50 mb-5 text-center">
                      <p className="text-[10px] font-bold text-slate-light uppercase tracking-wider">Today Presence status</p>
                      <span className={`inline-flex items-center px-3 py-0.5 rounded-full text-xs font-bold mt-1.5 ${
                        activeEmp.attendance[getTodayDateString()] ? "bg-teal-tint text-teal-dark" : "bg-coral-tint text-coral-brand animate-pulse"
                      }`}>
                        {activeEmp.attendance[getTodayDateString()] ? "MARKED PRESENT" : "PENDING MARKS"}
                      </span>
                    </div>

                    <div className="space-y-3">
                      <button
                        onClick={handleCheckIn}
                        disabled={!!activeEmp.attendance[getTodayDateString()]}
                        className="w-full py-3 bg-linear-to-br from-primary-orange to-primary-dark text-white rounded-xl text-xs font-bold shadow-md hover:scale-102 transition-transform cursor-pointer disabled:opacity-50"
                      >
                        Check-In Active Shift
                      </button>

                      <button
                        onClick={handleCheckOut}
                        disabled={!activeEmp._checkInTime || !!activeEmp._checkOutTime}
                        className="w-full py-2.5 bg-paper text-slate-gray hover:text-ink hover:bg-neutral-tint transition-all rounded-xl text-xs font-bold border border-border-gray cursor-pointer disabled:opacity-50"
                      >
                        Check-Out Active Shift
                      </button>
                    </div>
                  </div>

                  <div className="mt-6 border-t border-border-gray pt-4 text-xs text-slate-gray">
                    {activeEmp._checkInTime && (
                      <p className="flex justify-between"><span>Check-In Recorded:</span> <strong className="font-mono text-ink">{activeEmp._checkInTime}</strong></p>
                    )}
                    {activeEmp._checkOutTime && (
                      <p className="flex justify-between mt-1"><span>Check-Out Recorded:</span> <strong className="font-mono text-ink">{activeEmp._checkOutTime}</strong></p>
                    )}
                  </div>
                </div>

                {/* Calendar Grid View */}
                <div className="lg:col-span-2 bg-white rounded-2xl border border-border-gray p-5 shadow-xs">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-serif text-lg font-bold text-ink">Attendance Calendar</h2>
                    <span className="text-xs font-bold text-slate-gray">Monthly presence tracker</span>
                  </div>

                  {/* Visual grid Calendar */}
                  <div className="space-y-4">
                    <div className="grid grid-cols-7 gap-1 text-center font-bold text-xs text-slate-light">
                      {["S","M","T","W","T","F","S"].map(day => (
                        <div key={day} className="py-1 uppercase">{day}</div>
                      ))}
                    </div>

                    <div className="grid grid-cols-7 gap-1.5">
                      {/* Generating standard 31 days calendar block */}
                      {Array.from({ length: 31 }).map((_, idx) => {
                        const day = idx + 1;
                        const dateCode = `2026-07-${day < 10 ? "0" + day : day}`;
                        const status = activeEmp.attendance[dateCode];

                        const colors: Record<string, string> = {
                          P: "bg-teal-tint text-teal-dark border-teal-dark/30",
                          A: "bg-coral-tint text-coral-brand border-coral-brand/30",
                          H: "bg-amber-tint text-amber-brand border-amber-brand/30",
                          L: "bg-blue-tint text-blue-brand border-blue-brand/30",
                        };

                        return (
                          <div
                            key={day}
                            className={`aspect-square rounded-lg border text-xs font-semibold flex flex-col items-center justify-center cursor-default ${
                              status ? colors[status] : "bg-paper/50 text-slate-gray border-border-gray/40"
                            }`}
                          >
                            <span>{day}</span>
                            <span className="text-[7.5px] uppercase font-bold mt-0.5">{status || ""}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

              </div>
            </motion.div>
          )}

          {/* LEAVE ROUTE */}
          {view === "leave" && (
            <motion.div key="leave-route" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Apply Request Form */}
                <div className="lg:col-span-1 bg-white rounded-2xl border border-border-gray p-5 shadow-xs">
                  <h2 className="font-serif text-lg font-bold text-ink">Apply for Leave</h2>
                  <p className="text-xs text-slate-gray mb-4">Select leave period and record remarks for HR.</p>

                  <div className="space-y-4 text-xs text-slate-gray">
                    {/* Choose Leave Type */}
                    <div>
                      <label className="block font-bold text-slate-light mb-1">Leave Category</label>
                      <select id="leave-category" className="w-full bg-paper text-ink border border-border-gray rounded-xl px-3 py-2 outline-hidden">
                        <option value="Paid">Paid Time Off</option>
                        <option value="Sick">Sick Leave</option>
                        <option value="Unpaid">Unpaid Leave</option>
                      </select>
                    </div>

                    {/* Choose Range Picker Simulated */}
                    <div>
                      <label className="block font-bold text-slate-light mb-1">Select Dates</label>
                      <div className="grid grid-cols-2 gap-2">
                        <input 
                          type="date" 
                          value={leaveRangeStart || ""} 
                          onChange={(e) => setLeaveRangeStart(e.target.value)}
                          className="w-full bg-paper text-ink border border-border-gray rounded-xl px-3 py-2 outline-hidden"
                        />
                        <input 
                          type="date" 
                          value={leaveRangeEnd || ""} 
                          onChange={(e) => setLeaveRangeEnd(e.target.value)}
                          className="w-full bg-paper text-ink border border-border-gray rounded-xl px-3 py-2 outline-hidden"
                        />
                      </div>
                    </div>

                    {/* Remarks Area */}
                    <div>
                      <label className="block font-bold text-slate-light mb-1">Remarks</label>
                      <textarea 
                        id="leave-remarks-input"
                        rows={3}
                        placeholder="State reason for absence..."
                        className="w-full bg-paper text-ink border border-border-gray rounded-xl px-3 py-2 outline-hidden"
                      />
                    </div>

                    <button
                      onClick={() => {
                        const typeVal = (document.getElementById("leave-category") as HTMLSelectElement).value as any;
                        const remarksVal = (document.getElementById("leave-remarks-input") as HTMLTextAreaElement).value;
                        handleApplyLeave(typeVal, remarksVal);
                      }}
                      className="w-full py-2.5 bg-linear-to-br from-primary-orange to-primary-dark text-white rounded-xl font-bold shadow-md cursor-pointer hover:scale-102 transition-transform"
                    >
                      Submit Leave Request
                    </button>
                  </div>
                </div>

                {/* Requests list history */}
                <div className="lg:col-span-2 bg-white rounded-2xl border border-border-gray p-5 shadow-xs">
                  <h2 className="font-serif text-lg font-bold text-ink mb-1">My Leave History</h2>
                  <p className="text-xs text-slate-gray mb-4">View status of all submitted time-off requests.</p>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-border-gray text-slate-gray text-[10px] uppercase font-bold tracking-wider">
                          <th className="pb-2">Leave Category</th>
                          <th className="pb-2">Date Block</th>
                          <th className="pb-2">Remarks</th>
                          <th className="pb-2 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-gray/50 text-xs text-slate-gray">
                        {activeEmp.leaveRequests.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="py-6 text-center text-slate-light">
                              No leave history registered.
                            </td>
                          </tr>
                        ) : (
                          activeEmp.leaveRequests.slice().reverse().map((req) => (
                            <tr key={req.id}>
                              <td className="py-3 font-bold text-ink">{req.type}</td>
                              <td className="py-3 font-mono text-[11px]">{req.start} → {req.end}</td>
                              <td className="py-3 max-w-xs truncate">{req.remarks}</td>
                              <td className="py-3 text-right">
                                <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  req.status === "Approved" 
                                    ? "bg-teal-tint text-teal-dark" 
                                    : req.status === "Rejected"
                                    ? "bg-coral-tint text-coral-brand"
                                    : "bg-amber-tint text-amber-brand animate-pulse"
                                }`}>
                                  {req.status}
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>
            </motion.div>
          )}

          {/* PAYROLL ROUTE */}
          {view === "payroll" && (
            <motion.div key="payroll-route" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              
              {/* IF ADMIN: DIRECTORY OF PAYROLL */}
              {session.role === "HR" && !selectedEmpId ? (
                <div className="bg-white rounded-2xl border border-border-gray p-5 shadow-xs">
                  <h2 className="font-serif text-lg font-bold text-ink">Payroll Administration Control</h2>
                  <p className="text-xs text-slate-gray mb-4">Adjust corporate compensation packages and verify net disbursements.</p>
                  
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-border-gray text-[10px] uppercase font-bold text-slate-gray pl-2">
                          <th className="pb-2 pl-2">Employee</th>
                          <th className="pb-2">Basic pay</th>
                          <th className="pb-2">HRA</th>
                          <th className="pb-2">Allowances</th>
                          <th className="pb-2">Deductions</th>
                          <th className="pb-2">Net Pay</th>
                          <th className="pb-2 text-right pr-2">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="text-xs text-slate-gray divide-y divide-border-gray/50">
                        {(Object.values(database.employees) as Employee[]).map((emp) => {
                          const net = emp.salary.basic + emp.salary.hra + emp.salary.allowances - emp.salary.deductions;
                          const editing = editSalaryFor === emp.employeeId;

                          return (
                            <tr key={emp.employeeId} className="hover:bg-neutral-tint/40 transition-colors">
                              <td className="py-3 pl-2">
                                <span className="font-bold text-ink block">{emp.name}</span>
                                <span className="text-[10px] text-slate-light">{emp.jobTitle}</span>
                              </td>
                              <td>
                                {editing ? (
                                  <input 
                                    type="number" 
                                    value={emp.salary.basic} 
                                    onChange={(e) => {
                                      const val = Number(e.target.value);
                                      setDatabase(prev => {
                                        const next = { ...prev };
                                        next.employees[emp.employeeId].salary.basic = val;
                                        return next;
                                      });
                                    }}
                                    className="w-20 bg-paper border border-border-gray rounded-lg px-2 py-1 text-ink"
                                  />
                                ) : (
                                  <span>₹{emp.salary.basic.toLocaleString("en-IN")}</span>
                                )}
                              </td>
                              <td>
                                {editing ? (
                                  <input 
                                    type="number" 
                                    value={emp.salary.hra} 
                                    onChange={(e) => {
                                      const val = Number(e.target.value);
                                      setDatabase(prev => {
                                        const next = { ...prev };
                                        next.employees[emp.employeeId].salary.hra = val;
                                        return next;
                                      });
                                    }}
                                    className="w-20 bg-paper border border-border-gray rounded-lg px-2 py-1 text-ink"
                                  />
                                ) : (
                                  <span>₹{emp.salary.hra.toLocaleString("en-IN")}</span>
                                )}
                              </td>
                              <td>
                                {editing ? (
                                  <input 
                                    type="number" 
                                    value={emp.salary.allowances} 
                                    onChange={(e) => {
                                      const val = Number(e.target.value);
                                      setDatabase(prev => {
                                        const next = { ...prev };
                                        next.employees[emp.employeeId].salary.allowances = val;
                                        return next;
                                      });
                                    }}
                                    className="w-20 bg-paper border border-border-gray rounded-lg px-2 py-1 text-ink"
                                  />
                                ) : (
                                  <span>₹{emp.salary.allowances.toLocaleString("en-IN")}</span>
                                )}
                              </td>
                              <td>
                                {editing ? (
                                  <input 
                                    type="number" 
                                    value={emp.salary.deductions} 
                                    onChange={(e) => {
                                      const val = Number(e.target.value);
                                      setDatabase(prev => {
                                        const next = { ...prev };
                                        next.employees[emp.employeeId].salary.deductions = val;
                                        return next;
                                      });
                                    }}
                                    className="w-20 bg-paper border border-border-gray rounded-lg px-2 py-1 text-ink"
                                  />
                                ) : (
                                  <span className="text-coral-brand">-₹{emp.salary.deductions.toLocaleString("en-IN")}</span>
                                )}
                              </td>
                              <td className="font-bold text-ink">₹{net.toLocaleString("en-IN")}</td>
                              <td className="text-right pr-2">
                                {editing ? (
                                  <button
                                    onClick={() => { setEditSalaryFor(null); triggerToast("Salary details updated."); }}
                                    className="px-2.5 py-1 text-[11px] font-bold bg-teal-brand text-white rounded-lg transition-all cursor-pointer shadow-xs"
                                  >
                                    Save
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => setEditSalaryFor(emp.employeeId)}
                                    className="px-2.5 py-1 text-[11px] font-bold border border-border-gray hover:border-ink hover:text-ink rounded-lg transition-all cursor-pointer"
                                  >
                                    Adjust Pay
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                /* READ-ONLY STATS FOR END-EMPLOYEES */
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Detailed slip summary */}
                  <div className="bg-white rounded-2xl border border-border-gray p-5 shadow-xs lg:col-span-1">
                    <h2 className="font-serif text-lg font-bold text-ink">Salary Structure</h2>
                    <p className="text-xs text-slate-gray mb-4">Official monthly pay components breakdown.</p>
                    
                    <div className="space-y-3.5 text-xs text-slate-gray">
                      <div className="flex justify-between border-b border-border-gray/50 pb-2">
                        <span>Basic Pay</span>
                        <strong className="text-ink font-mono">₹{activeEmp.salary.basic.toLocaleString("en-IN")}</strong>
                      </div>
                      <div className="flex justify-between border-b border-border-gray/50 pb-2">
                        <span>House Rent Allowance (HRA)</span>
                        <strong className="text-ink font-mono">₹{activeEmp.salary.hra.toLocaleString("en-IN")}</strong>
                      </div>
                      <div className="flex justify-between border-b border-border-gray/50 pb-2">
                        <span>Special Allowances</span>
                        <strong className="text-ink font-mono">₹{activeEmp.salary.allowances.toLocaleString("en-IN")}</strong>
                      </div>
                      <div className="flex justify-between border-b border-border-gray/50 pb-2 text-coral-brand">
                        <span>Provident Fund & Deductions</span>
                        <strong className="font-mono">-₹{activeEmp.salary.deductions.toLocaleString("en-IN")}</strong>
                      </div>

                      <div className="flex justify-between pt-2.5 items-center">
                        <span className="font-serif text-md font-bold text-ink">Monthly Net Salary</span>
                        <strong className="text-lg font-serif font-bold text-ink">
                          ₹{(activeEmp.salary.basic + activeEmp.salary.hra + activeEmp.salary.allowances - activeEmp.salary.deductions).toLocaleString("en-IN")}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* Visual charts */}
                  <div className="bg-white rounded-2xl border border-border-gray p-5 shadow-xs lg:col-span-2">
                    <h2 className="font-serif text-lg font-bold text-ink mb-1">Visual Compensation Ratio</h2>
                    <p className="text-xs text-slate-gray mb-6">Percentage share of each compensation asset.</p>

                    <div className="space-y-4">
                      {[
                        { label: "Basic Pay", val: activeEmp.salary.basic, color: "bg-primary-orange" },
                        { label: "HRA", val: activeEmp.salary.hra, color: "bg-teal-brand" },
                        { label: "Allowances", val: activeEmp.salary.allowances, color: "bg-blue-brand" }
                      ].map((bar, idx) => {
                        const total = activeEmp.salary.basic + activeEmp.salary.hra + activeEmp.salary.allowances;
                        const pct = Math.round((bar.val / total) * 100);
                        return (
                          <div key={idx} className="space-y-1">
                            <div className="flex justify-between text-xs text-slate-gray font-medium">
                              <span>{bar.label}</span>
                              <span className="font-mono font-bold text-ink">{pct}%</span>
                            </div>
                            <div className="w-full h-2.5 bg-paper rounded-full overflow-hidden">
                              <div className={`h-full ${bar.color} rounded-full`} style={{ width: `${pct}%` }}></div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

            </motion.div>
          )}

          {/* EMPLOYEES DIRECTORY ROUTE */}
          {view === "employees" && (
            <motion.div key="employees-route" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="bg-white rounded-2xl border border-border-gray p-5 shadow-xs">
                <h2 className="font-serif text-lg font-bold text-ink">Workforce Registry</h2>
                <p className="text-xs text-slate-gray mb-4">Select an employee record below to review details, manage payroll, or modify access levels.</p>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {(Object.values(database.employees) as Employee[]).map((emp) => (
                    <div key={emp.employeeId} className="border border-border-gray rounded-2xl p-4 shadow-2xs hover:shadow-xs hover:border-slate-light transition-all flex flex-col justify-between">
                      <div className="flex items-start gap-3">
                        {emp.profilePic ? (
                          <img src={emp.profilePic} className="w-12 h-12 rounded-full object-cover" alt="" />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-primary-tint text-primary-dark font-bold flex items-center justify-center">
                            {emp.name.split(" ").map(w => w[0]).join("")}
                          </div>
                        )}
                        <div>
                          <h3 className="font-serif font-bold text-sm text-ink">{emp.name}</h3>
                          <p className="text-xs text-slate-gray">{emp.jobTitle}</p>
                          <span className="inline-block mt-1 text-[10px] text-slate-light">{emp.department}</span>
                        </div>
                      </div>

                      <div className="flex gap-2 border-t border-border-gray/40 pt-3.5 mt-4">
                        <button
                          onClick={() => { setSelectedEmpId(emp.employeeId); setView("profile"); }}
                          className="flex-1 py-1.5 border border-border-gray hover:border-ink hover:text-ink text-[10.5px] font-bold rounded-lg transition-all cursor-pointer"
                        >
                          Profile
                        </button>
                        <button
                          onClick={() => { setSelectedEmpId(emp.employeeId); setView("attendance"); }}
                          className="flex-1 py-1.5 border border-border-gray hover:border-ink hover:text-ink text-[10.5px] font-bold rounded-lg transition-all cursor-pointer"
                        >
                          Attendance
                        </button>
                        <button
                          onClick={() => { setSelectedEmpId(emp.employeeId); setView("payroll"); }}
                          className="flex-1 py-1.5 border border-border-gray hover:border-ink hover:text-ink text-[10.5px] font-bold rounded-lg transition-all cursor-pointer"
                        >
                          Payroll
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* LEAVE APPROVALS ROUTE */}
          {view === "approvals" && (
            <motion.div key="approvals-route" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="bg-white rounded-2xl border border-border-gray p-5 shadow-xs">
                <h2 className="font-serif text-lg font-bold text-ink">Awaiting leave reviews</h2>
                <p className="text-xs text-slate-gray mb-4">Review all pending employee requests. Decisions compile into calendar instantly.</p>

                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-border-gray text-[10px] uppercase font-bold text-slate-gray pl-2">
                        <th className="pb-2 pl-2">Employee</th>
                        <th className="pb-2">Type</th>
                        <th className="pb-2">Dates</th>
                        <th className="pb-2">Remarks</th>
                        <th className="pb-2">Comment</th>
                        <th className="pb-2 text-right pr-2">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-gray/50 text-xs text-slate-gray">
                      {(Object.values(database.employees) as Employee[]).flatMap(emp => 
                        emp.leaveRequests.map(req => ({ emp, req }))
                      ).filter(item => item.req.status === "Pending").length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-6 text-center text-slate-light">
                            All leave requests successfully resolved.
                          </td>
                        </tr>
                      ) : (
                        (Object.values(database.employees) as Employee[]).flatMap(emp => 
                          emp.leaveRequests.map(req => ({ emp, req }))
                        ).filter(item => item.req.status === "Pending").map(({ emp, req }) => (
                          <tr key={req.id} className="hover:bg-neutral-tint/40 transition-colors">
                            <td className="py-3 pl-2">
                              <span className="font-bold text-ink block">{emp.name}</span>
                              <span className="text-[10px] text-slate-light">{emp.jobTitle}</span>
                            </td>
                            <td>{req.type}</td>
                            <td className="font-mono text-[11px]">{req.start} → {req.end}</td>
                            <td className="max-w-xs truncate">{req.remarks}</td>
                            <td>
                              <input 
                                type="text"
                                placeholder="Add HR note..."
                                id={`comment-${emp.employeeId}-${req.id}`}
                                className="bg-paper border border-border-gray rounded-lg px-2 py-1 text-xs outline-hidden w-36"
                              />
                            </td>
                            <td className="text-right pr-2">
                              <div className="flex gap-2 justify-end">
                                <button
                                  onClick={() => {
                                    const comment = (document.getElementById(`comment-${emp.employeeId}-${req.id}`) as HTMLInputElement).value;
                                    handleReviewLeave(emp.employeeId, req.id, "Approved", comment);
                                  }}
                                  className="px-2 py-1 rounded-lg bg-teal-brand text-white text-[11px] font-bold shadow-xs hover:scale-105 cursor-pointer"
                                >
                                  Approve
                                </button>
                                <button
                                  onClick={() => {
                                    const comment = (document.getElementById(`comment-${emp.employeeId}-${req.id}`) as HTMLInputElement).value;
                                    handleReviewLeave(emp.employeeId, req.id, "Rejected", comment);
                                  }}
                                  className="px-2 py-1 rounded-lg bg-coral-brand text-white text-[11px] font-bold shadow-xs hover:scale-105 cursor-pointer"
                                >
                                  Reject
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}

          {/* GOOGLE DRIVE ROUTE */}
          {view === "documents" && (
            <motion.div key="documents-route" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="bg-white rounded-2xl border border-border-gray p-6 shadow-xs">
                <div className="border-b border-border-gray pb-4 mb-6">
                  <h2 className="font-serif text-xl font-bold text-ink">Google Drive Cloud Workspace</h2>
                  <p className="text-xs text-slate-gray">
                    Manage your personal and enterprise HR onboarding documents synced directly with your secure Google Drive.
                  </p>
                </div>
                
                <GoogleDriveManager
                  employeeDocuments={activeEmp.documents}
                  onAttachDocument={handleAttachDocument}
                  triggerToast={triggerToast}
                />
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* Embedded Sakha AI Copilot Chat panel widget */}
      <Copilot 
        database={database}
        currentUser={currentUser}
      />
    </div>
  );
}
