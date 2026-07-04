/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { User, Lock, Mail, Shield, Eye, EyeOff, Check, AlertCircle, Sparkles, ShieldCheck, KeyRound, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { SystemDatabase, Role } from "../types";

interface AuthProps {
  database: SystemDatabase;
  onLoginSuccess: (employeeId: string, role: Role) => void;
  onRegisterSuccess: (updatedDb: SystemDatabase, employeeId: string, role: Role) => void;
}

export default function Auth({ database, onLoginSuccess, onRegisterSuccess }: AuthProps) {
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [authRole, setAuthRole] = useState<Role>('Employee');
  
  // Fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [empId, setEmpId] = useState("");
  const [suRole, setSuRole] = useState<Role>('Employee');
  
  // States
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  // MFA (Multi-Factor Security Step Simulator)
  const [showMfa, setShowMfa] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [mfaError, setMfaError] = useState<string | null>(null);

  // Live Password Checklist
  const [pwdMetrics, setPwdMetrics] = useState({
    length: false,
    number: false,
    uppercase: false,
  });

  useEffect(() => {
    if (authMode === 'signup') {
      setPwdMetrics({
        length: password.length >= 6,
        number: /\d/.test(password),
        uppercase: /[A-Z]/.test(password),
      });
    }
  }, [password, authMode]);

  // Live count counters animation in brand side
  const [onboardedCount, setOnboardedCount] = useState(0);
  const [payrollRate, setPayrollRate] = useState(0);

  useEffect(() => {
    const i1 = setInterval(() => {
      setOnboardedCount(prev => (prev >= 500 ? 500 : prev + 17));
    }, 30);
    const i2 = setInterval(() => {
      setPayrollRate(prev => (prev >= 98 ? 98 : prev + 3));
    }, 40);
    return () => {
      clearInterval(i1);
      clearInterval(i2);
    };
  }, []);

  const handleSignIn = () => {
    if (!email.trim() || !password) {
      setError("Please fill in both email and password.");
      return;
    }

    setIsLoading(true);
    setError(null);

    // Simulated short delay for realistic network responsiveness
    setTimeout(() => {
      const formattedEmail = email.trim().toLowerCase();
      const match = Object.values(database.employees).find(
        e => e.email.toLowerCase() === formattedEmail
      );

      if (!match || match.password !== password) {
        setError("Invalid email or password credentials. Please verify your details.");
        setIsLoading(false);
        return;
      }

      if (match.role !== authRole) {
        setError(`This account is registered as ${match.role}. Switch the portal above to continue.`);
        setIsLoading(false);
        return;
      }

      setIsLoading(false);
      onLoginSuccess(match.employeeId, match.role);
    }, 700);
  };

  const startSignUpFlow = () => {
    if (!name.trim() || !email.trim() || !password) {
      setError("Please fill out all mandatory registration fields.");
      return;
    }

    // Check strength
    if (!pwdMetrics.length || !pwdMetrics.number || !pwdMetrics.uppercase) {
      setError("Please satisfy all password safety constraints before registering.");
      return;
    }

    // Check duplicate
    const formattedEmail = email.trim().toLowerCase();
    const emailExists = Object.values(database.employees).some(
      e => e.email.toLowerCase() === formattedEmail
    );
    if (emailExists) {
      setError("An account with this email already exists.");
      return;
    }

    const proposedId = empId.trim().toUpperCase() || "E" + (100 + Object.keys(database.employees).length);
    if (database.employees[proposedId]) {
      setError("That Employee ID is already in use. Please generate another or leave blank.");
      return;
    }

    // Generate simulated MFA OTP code
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedOtp(otp);
    setShowMfa(true);
    setError(null);
  };

  const handleVerifyOtpAndRegister = () => {
    if (otpCode !== generatedOtp) {
      setMfaError("Incorrect verification code. Please check the simulated OTP and try again.");
      return;
    }

    setIsLoading(true);
    setMfaError(null);

    setTimeout(() => {
      const proposedId = empId.trim().toUpperCase() || "E" + (100 + Object.keys(database.employees).length);
      
      const newEmployee = {
        employeeId: proposedId,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password: password,
        role: suRole,
        phone: "",
        address: "",
        jobTitle: suRole === "HR" ? "HR Officer" : "Associate Engineer",
        department: suRole === "HR" ? "Human Resources" : "Engineering",
        joiningDate: new Date().toISOString().slice(0, 10),
        profilePic: "",
        salary: {
          basic: suRole === "HR" ? 45000 : 35000,
          hra: suRole === "HR" ? 18000 : 14000,
          allowances: 4000,
          deductions: 2500,
        },
        attendance: {},
        leaveRequests: [],
        documents: ["Offer Letter.pdf"],
      };

      const updatedDb: SystemDatabase = {
        employees: {
          ...database.employees,
          [proposedId]: newEmployee
        }
      };

      setIsLoading(false);
      setShowMfa(false);
      onRegisterSuccess(updatedDb, proposedId, suRole);
    }, 600);
  };

  return (
    <div className="min-h-screen bg-paper flex md:flex-row flex-col select-none animate-fade-in">
      {/* Brand & Landing Panel */}
      <div className="flex-1 bg-linear-to-br from-[#1B2A2E] via-[#1F3A3A] to-teal-dark p-8 md:p-16 flex flex-col justify-between relative overflow-hidden text-white min-h-[380px] md:min-h-screen">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(242,146,74,0.15),transparent_40%)]"></div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_80%,rgba(42,167,156,0.1),transparent_40%)]"></div>
        
        {/* Animated Orbs */}
        <div className="absolute w-44 h-44 bg-primary-orange/20 rounded-full blur-3xl top-1/4 right-1/4 animate-float"></div>
        <div className="absolute w-36 h-36 bg-teal-brand/10 rounded-full blur-2xl bottom-1/3 left-1/4 animate-float [animation-delay:2s]"></div>

        <div className="relative z-10 flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-linear-to-br from-primary-orange to-primary-dark flex items-center justify-center shadow-md shadow-primary-orange/20">
            <ShieldCheck size={18} className="text-white" />
          </div>
          <span className="font-serif font-bold text-xl tracking-wide">TrackIt</span>
        </div>

        <div className="relative z-10 my-auto py-8 max-w-lg">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs text-[#FCC48C] font-semibold mb-6 shadow-xs backdrop-blur-md">
            <Sparkles size={12} /> Live Enterprise HR Engine
          </div>
          <h1 className="font-serif font-semibold text-3xl md:text-5xl leading-tight text-white">
            Every workday, <br />
            perfectly <span className="text-transparent bg-clip-text bg-linear-to-r from-primary-orange via-[#FCC48C] to-[#7EE0D3]">aligned.</span>
          </h1>
          <p className="text-slate-light text-sm md:text-base leading-relaxed mt-4 max-w-md">
            Onboarding, attendance streaks, leaves, and payroll structured seamlessly. Guided by integrated intelligence in one secure workspace.
          </p>

          {/* Staggered Quick Stats */}
          <div className="flex gap-12 mt-10 border-t border-white/10 pt-8 flex-wrap">
            <div>
              <div className="font-serif text-3xl font-bold text-white flex items-baseline">
                {onboardedCount}
                <span className="text-teal-brand text-lg ml-0.5">+</span>
              </div>
              <div className="text-xs text-slate-light tracking-wide uppercase font-semibold mt-1">Teams Onboarded</div>
            </div>
            <div>
              <div className="font-serif text-3xl font-bold text-white flex items-baseline">
                {payrollRate}
                <span className="text-[#FCC48C] text-lg ml-0.5">%</span>
              </div>
              <div className="text-xs text-slate-light tracking-wide uppercase font-semibold mt-1">On-Time Payroll</div>
            </div>
            <div>
              <div className="font-serif text-3xl font-bold text-white flex items-baseline">
                2<span className="text-teal-brand text-sm ml-0.5">min</span>
              </div>
              <div className="text-xs text-slate-light tracking-wide uppercase font-semibold mt-1">Approval Time</div>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-slate-light border-t border-white/10 pt-4 flex justify-between items-center gap-4 flex-wrap">
          <p>Adamas University · Team VisionCraft Project</p>
          <p className="font-mono text-[10px]">VER_3.2_STABLE</p>
        </div>
      </div>

      {/* Forms Sidebar */}
      <div className="w-full md:w-[480px] bg-white px-8 py-10 flex flex-col justify-center relative border-l border-border-gray shadow-xl">
        <div className="max-w-md w-full mx-auto">
          
          <AnimatePresence mode="wait">
            {!showMfa ? (
              <motion.div
                key="form-entry"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <div className="text-center md:text-left mb-6">
                  <span className="text-xs font-bold uppercase tracking-wider text-primary-orange">
                    {authMode === 'signin' ? "Welcome Back" : "Join Your Team"}
                  </span>
                  <h2 className="font-serif text-2xl font-bold text-ink mt-1">
                    {authMode === 'signin' ? "Sign In to TrackIt" : "Create Account"}
                  </h2>
                </div>

                {/* Authentication Toggle */}
                <div className="flex bg-neutral-tint p-1 rounded-xl mb-6 relative">
                  <button
                    onClick={() => { setAuthMode('signin'); setError(null); }}
                    className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                      authMode === 'signin'
                        ? 'bg-linear-to-br from-primary-orange to-primary-dark text-white shadow-md'
                        : 'text-slate-gray hover:text-ink'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    onClick={() => { setAuthMode('signup'); setError(null); }}
                    className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                      authMode === 'signup'
                        ? 'bg-linear-to-br from-primary-orange to-primary-dark text-white shadow-md'
                        : 'text-slate-gray hover:text-ink'
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                {error && (
                  <div className="bg-coral-tint border border-coral-brand/20 p-3.5 rounded-xl flex gap-2 items-start text-xs text-red-700 mb-5 animate-fade-in">
                    <AlertCircle size={16} className="text-coral-brand shrink-0 mt-0.5" />
                    <p>{error}</p>
                  </div>
                )}

                {/* Sign In Mode fields */}
                {authMode === 'signin' && (
                  <div className="space-y-4">
                    {/* Role Picker */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-gray uppercase tracking-wider mb-2">Continue as</label>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          onClick={() => setAuthRole('Employee')}
                          className={`flex items-center gap-2 p-3 rounded-xl border-2 transition-all cursor-pointer text-left ${
                            authRole === 'Employee'
                              ? 'border-primary-orange bg-primary-tint/30 text-ink'
                              : 'border-border-gray hover:border-slate-light text-slate-gray'
                          }`}
                        >
                          <div className={`w-6 h-6 rounded-md flex items-center justify-center ${authRole === 'Employee' ? 'bg-primary-orange text-white' : 'bg-neutral-tint text-slate-gray'}`}>
                            <User size={13} />
                          </div>
                          <div>
                            <p className="text-xs font-bold leading-tight">Employee</p>
                            <p className="text-[10px] text-slate-light leading-none mt-0.5">My Profile & Leaves</p>
                          </div>
                        </button>

                        <button
                          onClick={() => setAuthRole('HR')}
                          className={`flex items-center gap-2 p-3 rounded-xl border-2 transition-all cursor-pointer text-left ${
                            authRole === 'HR'
                              ? 'border-primary-orange bg-primary-tint/30 text-ink'
                              : 'border-border-gray hover:border-slate-light text-slate-gray'
                          }`}
                        >
                          <div className={`w-6 h-6 rounded-md flex items-center justify-center ${authRole === 'HR' ? 'bg-primary-orange text-white' : 'bg-neutral-tint text-slate-gray'}`}>
                            <Shield size={13} />
                          </div>
                          <div>
                            <p className="text-xs font-bold leading-tight">HR Officer</p>
                            <p className="text-[10px] text-slate-light leading-none mt-0.5">Admin Control</p>
                          </div>
                        </button>
                      </div>
                    </div>

                    {/* Email */}
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-gray">Work Email</label>
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-light" size={16} />
                        <input
                          type="email"
                          placeholder={authRole === 'HR' ? "admin@trackit.hr" : "sayan@trackit.hr"}
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 bg-paper/50 border border-border-gray focus:border-primary-orange focus:ring-1 focus:ring-primary-orange/35 rounded-xl text-sm outline-hidden transition-all"
                        />
                      </div>
                    </div>

                    {/* Password */}
                    <div className="space-y-1">
                      <div className="flex justify-between items-center">
                        <label className="block text-xs font-bold text-slate-gray">Password</label>
                      </div>
                      <div className="relative">
                        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-light" size={16} />
                        <input
                          type={showPassword ? "text" : "password"}
                          placeholder="••••••••"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full pl-10 pr-10 py-2.5 bg-paper/50 border border-border-gray focus:border-primary-orange focus:ring-1 focus:ring-primary-orange/35 rounded-xl text-sm outline-hidden transition-all"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-light hover:text-slate-gray cursor-pointer"
                        >
                          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>

                    <button
                      onClick={handleSignIn}
                      disabled={isLoading}
                      className="w-full py-3 rounded-xl bg-linear-to-br from-primary-orange to-primary-dark text-white font-semibold text-sm shadow-md hover:scale-[1.01] active:scale-99 transition-all focus:outline-hidden disabled:opacity-50 cursor-pointer flex justify-center items-center gap-1.5"
                    >
                      {isLoading ? "Validating Account..." : `Sign In to ${authRole === 'HR' ? "HR Portal" : "Employee Portal"}`}
                    </button>
                  </div>
                )}

                {/* Sign Up Mode fields */}
                {authMode === 'signup' && (
                  <div className="space-y-4">
                    {/* Name */}
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-gray">Full Name</label>
                      <input
                        type="text"
                        placeholder="Jane Doe"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full px-4 py-2.5 bg-paper/50 border border-border-gray focus:border-primary-orange focus:ring-1 focus:ring-primary-orange/35 rounded-xl text-sm outline-hidden transition-all"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {/* Proposed ID */}
                      <div className="space-y-1">
                        <label className="block text-xs font-bold text-slate-gray">Employee ID (Optional)</label>
                        <input
                          type="text"
                          placeholder="E104"
                          value={empId}
                          onChange={(e) => setEmpId(e.target.value)}
                          className="w-full px-4 py-2.5 bg-paper/50 border border-border-gray focus:border-primary-orange focus:ring-1 focus:ring-primary-orange/35 rounded-xl text-xs uppercase outline-hidden transition-all"
                        />
                      </div>

                      {/* Select Role */}
                      <div className="space-y-1">
                        <label className="block text-xs font-bold text-slate-gray">Join Workspace As</label>
                        <select
                          value={suRole}
                          onChange={(e) => setSuRole(e.target.value as Role)}
                          className="w-full px-3 py-2.5 bg-paper/50 border border-border-gray focus:border-primary-orange focus:ring-1 focus:ring-primary-orange/35 rounded-xl text-xs outline-hidden transition-all cursor-pointer font-semibold"
                        >
                          <option value="Employee">Employee</option>
                          <option value="HR">HR Officer (Admin)</option>
                        </select>
                      </div>
                    </div>

                    {/* Email */}
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-gray">Work Email</label>
                      <input
                        type="email"
                        placeholder="you@trackit.hr"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full px-4 py-2.5 bg-paper/50 border border-border-gray focus:border-primary-orange focus:ring-1 focus:ring-primary-orange/35 rounded-xl text-sm outline-hidden transition-all"
                      />
                    </div>

                    {/* Password */}
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-gray">Security Password</label>
                      <div className="relative">
                        <input
                          type={showPassword ? "text" : "password"}
                          placeholder="Create strong password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full px-4 pr-10 py-2.5 bg-paper/50 border border-border-gray focus:border-primary-orange focus:ring-1 focus:ring-primary-orange/35 rounded-xl text-sm outline-hidden transition-all"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-light hover:text-slate-gray cursor-pointer"
                        >
                          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>

                      {/* Interactive Safety Checklist */}
                      <div className="pt-2 pb-1 space-y-1.5 text-[11px] font-semibold">
                        <p className="text-slate-light text-[10px] uppercase tracking-wider mb-1">Authenticity & Safety Rules</p>
                        <div className="flex items-center gap-1.5">
                          {pwdMetrics.length ? <Check size={12} className="text-teal-brand" /> : <div className="w-1.5 h-1.5 rounded-full bg-slate-light"></div>}
                          <span className={pwdMetrics.length ? "text-teal-dark" : "text-slate-gray"}>At least 6 characters</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {pwdMetrics.uppercase ? <Check size={12} className="text-teal-brand" /> : <div className="w-1.5 h-1.5 rounded-full bg-slate-light"></div>}
                          <span className={pwdMetrics.uppercase ? "text-teal-dark" : "text-slate-gray"}>Includes 1 uppercase letter (A-Z)</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {pwdMetrics.number ? <Check size={12} className="text-teal-brand" /> : <div className="w-1.5 h-1.5 rounded-full bg-slate-light"></div>}
                          <span className={pwdMetrics.number ? "text-teal-dark" : "text-slate-gray"}>Includes 1 number or special character</span>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={startSignUpFlow}
                      className="w-full py-3 rounded-xl bg-linear-to-br from-primary-orange to-primary-dark text-white font-semibold text-sm shadow-md hover:scale-[1.01] active:scale-99 transition-all focus:outline-hidden cursor-pointer"
                    >
                      Initialize Security Registration
                    </button>
                  </div>
                )}

                {/* Secure Demo Accounts Guide */}
                <div className="mt-6 p-4 border border-dashed border-border-gray rounded-xl bg-paper/50 text-[11.5px] text-slate-gray leading-relaxed">
                  <span className="font-bold text-primary-orange flex items-center gap-1">
                    <KeyRound size={13} /> Active Sandbox Credentials
                  </span>
                  <div className="space-y-1 mt-1.5">
                    <p><strong>HR Manager:</strong> admin@trackit.hr <span className="text-slate-light font-mono">(admin123)</span></p>
                    <p><strong>Employees:</strong> sayan@trackit.hr, rahit@trackit.hr, soham@trackit.hr <span className="text-slate-light font-mono">(pass123)</span></p>
                  </div>
                </div>
              </motion.div>
            ) : (
              /* Simulated Multi-Factor Authenticity Verification Flow */
              <motion.div
                key="mfa-step"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-5"
              >
                <div className="text-center">
                  <div className="w-14 h-14 rounded-full bg-primary-tint/60 text-primary-dark mx-auto flex items-center justify-center mb-3.5 shadow-xs">
                    <ShieldCheck size={28} />
                  </div>
                  <h3 className="font-serif text-xl font-bold text-ink">Enterprise Verification</h3>
                  <p className="text-xs text-slate-gray mt-1 max-w-[280px] mx-auto leading-relaxed">
                    We've generated a secure One-Time Password (OTP) code to verify the authenticity of your registration.
                  </p>
                </div>

                {mfaError && (
                  <div className="bg-coral-tint border border-coral-brand/20 p-3 rounded-xl flex gap-2 items-start text-xs text-red-700 animate-fade-in">
                    <AlertCircle size={15} className="text-coral-brand shrink-0 mt-0.5" />
                    <p>{mfaError}</p>
                  </div>
                )}

                {/* Simulated Device Code Display Box */}
                <div className="bg-ink text-[#7EE0D3] p-4 rounded-xl text-center border border-slate-700 shadow-inner">
                  <span className="text-[10px] text-slate-light tracking-widest uppercase block mb-1">Simulated Email Inbox Code</span>
                  <span className="font-mono text-2xl font-bold tracking-widest">{generatedOtp}</span>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-gray">Enter 6-Digit Verification OTP</label>
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="0 0 0 0 0 0"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                    className="w-full text-center tracking-widest font-mono text-xl py-2.5 bg-paper/50 border border-border-gray focus:border-primary-orange focus:ring-1 focus:ring-primary-orange/35 rounded-xl outline-hidden"
                  />
                </div>

                <div className="space-y-2">
                  <button
                    onClick={handleVerifyOtpAndRegister}
                    disabled={otpCode.length < 6 || isLoading}
                    className="w-full py-3 rounded-xl bg-linear-to-br from-primary-orange to-primary-dark text-white font-semibold text-sm shadow-md transition-all focus:outline-hidden cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                  >
                    {isLoading ? "Provisioning Sandbox..." : "Confirm & Create Workspace"}
                  </button>
                  <button
                    onClick={() => { setShowMfa(false); setOtpCode(""); }}
                    className="w-full py-2.5 text-xs font-bold text-slate-gray hover:text-ink cursor-pointer bg-transparent border-0"
                  >
                    Go Back
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

        </div>
      </div>
    </div>
  );
}
