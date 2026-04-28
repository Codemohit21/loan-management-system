'use client';

import { useState, useEffect } from 'react';
import { fetchApi } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

export default function BorrowerDashboard() {
  const [step, setStep] = useState(1);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState({ text: '', type: '' });
  const { user, logout } = useAuth();

  // Form states
  const [fullName, setFullName] = useState('');
  const [dob, setDob] = useState('');
  const [monthlySalary, setMonthlySalary] = useState('');
  const [panNumber, setPanNumber] = useState('');
  const [employmentStatus, setEmploymentStatus] = useState('EMPLOYED');
  
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [activeLoan, setActiveLoan] = useState<any>(null);

  const [loanAmount, setLoanAmount] = useState(100000);
  const [tenureDays, setTenureDays] = useState(180);
  const interestRate = 12;

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const { profile } = await fetchApi('/borrower/profile');
      if (profile) {
        setProfile(profile);
        if (profile.fullName) setFullName(profile.fullName);
        if (profile.dob) setDob(profile.dob.split('T')[0]);
        if (profile.monthlySalary) setMonthlySalary(profile.monthlySalary.toString());
        if (profile.panNumber) setPanNumber(profile.panNumber);
        if (profile.employmentStatus) setEmploymentStatus(profile.employmentStatus);

        try {
          const { loans } = await fetchApi('/borrower/loans');
          if (loans && loans.length > 0) {
             const active = loans.find((l: any) => l.status !== 'CLOSED' && l.status !== 'REJECTED') || loans[0];
             setActiveLoan(active);
             setStep(4);
             setLoading(false);
             return;
          }
        } catch(e) {
          // ignore if route doesn't exist or fails
        }

        if (!profile.fullName) setStep(1);
        else if (!profile.salarySlipUrl) setStep(2);
        else setStep(3);
      } else {
        setStep(1);
      }
    } catch (err: any) {
      if (err.message !== 'Profile not found. Complete profile first.') {
        // Ignored. Just start at step 1.
      }
    } finally {
      setLoading(false);
    }
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg({ text: '', type: '' });
    try {
      await fetchApi('/borrower/profile', {
        method: 'PUT',
        body: JSON.stringify({ fullName, dob, monthlySalary: Number(monthlySalary), panNumber: panNumber.toUpperCase(), employmentStatus }),
      });
      await loadProfile();
      setStep(2);
    } catch (err: any) {
      setMsg({ text: err.message || 'Error saving profile', type: 'error' });
    }
  };

  const uploadFile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg({ text: '', type: '' });
    if (!file) return;

    setIsUploading(true);

    const formData = new FormData();
    formData.append('salarySlip', file);

    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'}/borrower/upload-salary-slip`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Upload failed');
      
      await loadProfile();
      setStep(3);
    } catch (err: any) {
      setMsg({ text: err.message || 'Error uploading file', type: 'error' });
    } finally {
      setIsUploading(false);
    }
  };

  const applyLoan = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg({ text: '', type: '' });
    try {
      const res = await fetchApi('/borrower/loans', {
        method: 'POST',
        body: JSON.stringify({ amount: loanAmount, tenureDays })
      });
      setActiveLoan(res.loan || {
        amount: loanAmount,
        tenureDays,
        totalPayable: calcTotal(),
        status: 'APPLIED'
      });
      setMsg({ text: 'Loan applied successfully!', type: 'success' });
      setStep(4);
    } catch (err: any) {
      if (err.message && (err.message.includes('rejected') || err.message.includes('Business Rule Engine'))) {
        setActiveLoan({
          amount: loanAmount,
          tenureDays: tenureDays,
          totalPayable: calcTotal(),
          status: 'REJECTED',
          reason: err.message
        });
        setStep(4);
      } else {
        setMsg({ text: err.message || 'Application error', type: 'error' });
      }
    }
  };

  const calcSI = () => ((loanAmount * interestRate * tenureDays) / (365 * 100)).toFixed(2);
  const calcTotal = () => (loanAmount + parseFloat(calcSI())).toFixed(2);

  const calculateAge = (dobString: string): number => {
    if (!dobString) return 0;
    const dobObj = new Date(dobString);
    const today = new Date();
    let age = today.getFullYear() - dobObj.getFullYear();
    const m = today.getMonth() - dobObj.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dobObj.getDate())) {
      age--;
    }
    return age;
  };

  const isStep1Valid = () => {
    if (!fullName || !dob || !monthlySalary || !panNumber || !employmentStatus) return false;
    
    const age = calculateAge(dob);
    if (age < 23 || age > 50) return false;
    
    if (Number(monthlySalary) < 25000) return false;
    
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/i;
    if (!panRegex.test(panNumber)) return false;
    
    if (employmentStatus === 'UNEMPLOYED') return false;

    return true;
  };

  const isDobInvalid = dob !== '' && (calculateAge(dob) < 23 || calculateAge(dob) > 50);
  const isSalaryInvalid = monthlySalary !== '' && Number(monthlySalary) < 25000;
  const isPanInvalid = panNumber !== '' && !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/i.test(panNumber);
  const isEmpInvalid = employmentStatus === 'UNEMPLOYED';

  if (loading) return <div>Loading...</div>;

  const displayStatus = msg.text.includes('APPLIED') ? 'Applied' : 'Draft';

  return (
    <>
      <nav className="bg-white shadow-sm border-b relative z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            {/* Left */}
            <div className="flex items-center space-x-2 sm:space-x-4">
              <h1 className="text-sm sm:text-xl font-bold text-gray-900 tracking-tight truncate max-w-[130px] sm:max-w-none">Loan Management System</h1>
              <span className={`hidden sm:inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${displayStatus === 'Applied' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-600'}`}>
                {displayStatus}
              </span>
            </div>

            {/* Center: Stepper */}
            <div className="hidden md:flex items-center space-x-8 text-sm font-medium text-gray-400">
              <span className={step >= 1 ? 'text-blue-600' : ''}>1. Personal Details</span>
              <span className="text-gray-300">|</span>
              <span className={step >= 2 ? 'text-blue-600' : ''}>2. Upload</span>
              <span className="text-gray-300">|</span>
              <span className={step >= 3 ? 'text-blue-600' : ''}>3. Loan Terms</span>
            </div>

            {/* Right: User Section */}
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className="h-9 w-9 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm shadow-sm">
                  {user?.email?.[0].toUpperCase() || 'U'}
                </div>
                <span className="text-sm font-medium text-gray-700">{user?.email}</span>
              </div>
              <button 
                onClick={logout}
                className="px-4 py-1.5 bg-red-50 text-red-600 rounded-full transition-all duration-200 hover:bg-red-100 hover:shadow-sm hover:-translate-y-0.5 active:scale-95 text-sm font-medium"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="bg-white text-gray-900 p-6 sm:p-10 rounded-3xl shadow-2xl transition-all duration-300 hover:-translate-y-1 w-full max-w-3xl mx-auto mt-2 sm:mt-8 mb-12">
          {msg.text && (
        <div className={`p-4 mb-6 rounded ${msg.type === 'error' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
          {msg.text}
        </div>
      )}

      {step === 1 && (
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Step 1: Personal Details</h2>
          <p className="text-gray-500 text-sm mb-6">Please enter your true and accurate personal information.</p>
          
          <div className="mb-6 p-4 bg-blue-50 border border-blue-100 rounded-xl">
            <h4 className="text-sm font-bold text-blue-800 mb-2 flex items-center">
              <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" /></svg>
              Eligibility Criteria
            </h4>
            <ul className="text-sm text-blue-900 list-disc list-inside space-y-1">
              <li>Age must be between <strong>23 and 50 years</strong>.</li>
              <li>Minimum monthly salary must be <strong>₹25,000</strong>.</li>
              <li>Must provide a <strong>valid PAN number</strong>.</li>
              <li>Must be currently <strong>Employed or Self Employed</strong>.</li>
            </ul>
          </div>

          <form onSubmit={saveProfile} className="space-y-4">
            <div><label className="text-gray-800">Full Name</label><input type="text" required value={fullName} onChange={e => setFullName(e.target.value)} className="w-full border border-gray-300 p-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 mt-1"/></div>
            <div>
              <label className="text-gray-800">Date of Birth</label>
              <input type="date" required value={dob} onChange={e => setDob(e.target.value)} className={`w-full border p-2.5 rounded-xl focus:outline-none focus:ring-2 mt-1 transition-colors ${isDobInvalid ? 'border-red-500 focus:ring-red-500 bg-red-50 text-red-900' : 'border-gray-300 focus:ring-blue-500'}`}/>
              {isDobInvalid && <p className="text-red-500 text-xs mt-1">Age must be between 23 and 50.</p>}
            </div>
            <div>
              <label className="text-gray-800">Monthly Salary (INR)</label>
              <input type="number" required value={monthlySalary} onChange={e => setMonthlySalary(e.target.value)} className={`w-full border p-2.5 rounded-xl focus:outline-none focus:ring-2 mt-1 transition-colors ${isSalaryInvalid ? 'border-red-500 focus:ring-red-500 bg-red-50 text-red-900' : 'border-gray-300 focus:ring-blue-500'}`}/>
              {isSalaryInvalid && <p className="text-red-500 text-xs mt-1">Minimum salary is ₹25,000.</p>}
            </div>
            <div>
              <label className="text-gray-800">PAN Number</label>
              <input type="text" required value={panNumber} onChange={e => setPanNumber(e.target.value)} className={`w-full border p-2.5 rounded-xl focus:outline-none focus:ring-2 uppercase mt-1 transition-colors ${isPanInvalid ? 'border-red-500 focus:ring-red-500 bg-red-50 text-red-900' : 'border-gray-300 focus:ring-blue-500'}`}/>
              {isPanInvalid && <p className="text-red-500 text-xs mt-1">Invalid PAN format (e.g. ABCDE1234F).</p>}
            </div>
            <div>
              <label className="text-gray-800">Employment Status</label>
              <select value={employmentStatus} onChange={e => setEmploymentStatus(e.target.value)} className={`w-full border p-2.5 rounded-xl focus:outline-none focus:ring-2 mt-1 transition-colors ${isEmpInvalid ? 'border-red-500 focus:ring-red-500 bg-red-50 text-red-900' : 'border-gray-300 focus:ring-blue-500'}`}>
                <option value="EMPLOYED">Employed</option>
                <option value="SELF_EMPLOYED">Self Employed</option>
                <option value="UNEMPLOYED">Unemployed</option>
              </select>
              {isEmpInvalid && <p className="text-red-500 text-xs mt-1">Unemployed applicants are not eligible.</p>}
            </div>
            <button 
              type="submit"
              disabled={!isStep1Valid()}
              className={`px-6 py-2.5 rounded-full transition-all duration-200 font-semibold ${isStep1Valid() ? 'bg-blue-600 text-white hover:bg-blue-700 hover:shadow-lg hover:-translate-y-0.5 active:scale-95' : 'bg-gray-300 text-gray-500 cursor-not-allowed transform-none shadow-none'}`}
            >
              Save & Next
            </button>
          </form>
        </div>
      )}

      {step === 2 && (
        <div>
          <h2 className="text-xl font-bold mb-2">Step 2: Upload Salary Slip</h2>
          <p className="text-gray-500 text-sm mb-6">This document is used for eligibility verification.</p>
          
          <form onSubmit={uploadFile} className="space-y-6">
            <div className="relative">
              <input 
                type="file" 
                id="salary-upload"
                accept=".pdf,.png,.jpg,.jpeg" 
                onChange={e => {
                  setFile(e.target.files?.[0] || null);
                  setMsg({ text: '', type: '' }); // Clear validation errors on new selection
                }} 
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                disabled={isUploading}
              />
              <div className={`border-2 border-dashed rounded-2xl p-10 flex flex-col items-center justify-center text-center transition-colors ${file ? 'border-green-500 bg-green-50' : 'border-gray-300 bg-gray-50 hover:bg-gray-100'} ${isUploading ? 'opacity-50' : ''}`}>
                {file ? (
                  <>
                    <div className="h-12 w-12 bg-green-100 rounded-full flex items-center justify-center mb-3">
                      <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                    </div>
                    <p className="text-green-700 font-semibold text-lg">✓ Salary slip attached</p>
                    <p className="text-sm text-green-600 mt-1">{file.name}</p>
                    <p className="text-xs text-gray-500 mt-4">(Click or drag to replace)</p>
                  </>
                ) : (
                  <>
                    <div className="h-12 w-12 bg-blue-50 rounded-full flex items-center justify-center mb-3">
                      <svg className="w-6 h-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
                    </div>
                    <p className="text-gray-700 font-semibold text-lg">Drag and drop salary slip</p>
                    <p className="text-gray-500 text-sm mt-1">or click to browse</p>
                    <p className="text-xs text-gray-400 mt-4">Accepts PDF, JPG, PNG (Max 5MB)</p>
                  </>
                )}
              </div>
            </div>
            
            <div className="flex flex-col-reverse sm:flex-row gap-3 sm:gap-4 pt-2">
              <button type="button" onClick={() => setStep(1)} disabled={isUploading} className="w-full sm:w-auto bg-gray-200 text-gray-800 px-6 py-2 rounded-full transition-all duration-200 hover:bg-gray-300 hover:shadow-md hover:-translate-y-0.5 active:scale-95 disabled:opacity-50 disabled:transform-none disabled:shadow-none">Back</button>
              <button 
                type="submit" 
                disabled={!file || isUploading}
                className={`w-full sm:flex-1 px-6 py-2 rounded-full transition-all duration-200 font-semibold ${file && !isUploading ? 'bg-blue-600 text-white hover:bg-blue-700 hover:shadow-lg hover:-translate-y-0.5 active:scale-95' : 'bg-gray-300 text-gray-500 cursor-not-allowed'}`}
              >
                {isUploading ? 'Uploading...' : 'Upload & Next'}
              </button>
            </div>
          </form>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-8">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Step 3: Loan Terms</h2>
            <p className="text-gray-500 text-sm">Customize your loan amount and duration.</p>
          </div>

          {/* Enhanced Loan Summary Card */}
          <div className="p-6 bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 rounded-2xl shadow-sm">
            <h3 className="font-semibold text-blue-900 text-lg mb-5">Live Repayment Calculator</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
              <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                <p className="text-sm text-gray-500 mb-1">Principal</p>
                <p className="font-bold text-gray-900 text-lg">₹{loanAmount.toLocaleString()}</p>
              </div>
              <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                <p className="text-sm text-gray-500 mb-1">Interest ({interestRate}% pa)</p>
                <p className="font-bold text-gray-900 text-lg">₹{calcSI()}</p>
              </div>
              <div className="bg-blue-600 p-5 rounded-xl shadow-md text-white md:col-span-1 col-span-2 flex flex-col justify-center">
                <p className="text-sm text-blue-100 mb-1 font-medium">Total Payable</p>
                <p className="font-bold text-2xl tracking-tight">₹{calcTotal()}</p>
              </div>
            </div>
          </div>

          <form onSubmit={applyLoan} className="space-y-8">
            {/* Loan Amount Slider */}
            <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100">
              <div className="flex justify-between items-end mb-5">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Loan Amount</label>
                  <span className="text-3xl font-extrabold text-blue-600 tracking-tight">₹{loanAmount.toLocaleString()}</span>
                </div>
              </div>
              <input type="range" min="50000" max="500000" step="10000" value={loanAmount} onChange={e => setLoanAmount(Number(e.target.value))} className="w-full accent-blue-600 cursor-pointer"/>
              <div className="flex justify-between text-xs text-gray-400 mt-3 font-semibold tracking-wide uppercase">
                <span>₹50,000 (Min)</span>
                <span>₹5,00,000 (Max)</span>
              </div>
              
              {/* Presets */}
              <div className="flex flex-wrap gap-3 mt-6">
                {[50000, 100000, 200000, 500000].map(val => (
                  <button 
                    key={val} 
                    type="button" 
                    onClick={() => setLoanAmount(val)} 
                    className={`px-4 py-2 rounded-full text-sm font-bold transition-all ${loanAmount === val ? 'bg-blue-600 text-white shadow-md transform scale-105' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-gray-300'}`}
                  >
                    {val >= 100000 ? `${val / 100000}L` : `${val / 1000}K`}
                  </button>
                ))}
              </div>
            </div>

            {/* Tenure Slider */}
            <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100">
              <div className="flex justify-between items-end mb-5">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Repayment Tenure</label>
                  <span className="text-3xl font-extrabold text-blue-600 tracking-tight">{tenureDays} <span className="text-lg font-medium text-gray-500">days</span></span>
                </div>
              </div>
              <input type="range" min="30" max="365" step="1" value={tenureDays} onChange={e => setTenureDays(Number(e.target.value))} className="w-full accent-blue-600 cursor-pointer"/>
              <div className="flex justify-between text-xs text-gray-400 mt-3 font-semibold tracking-wide uppercase">
                <span>30 Days (Min)</span>
                <span>365 Days (Max)</span>
              </div>
            </div>

            {/* Eligibility Checklist */}
            <div className="bg-green-50/80 rounded-2xl p-6 border border-green-100">
              <h4 className="text-xs font-bold text-green-800 mb-4 uppercase tracking-wider flex items-center">
                <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                Eligibility Verification
              </h4>
              <ul className="space-y-3">
                <li className="flex items-center text-sm text-green-700 font-medium">
                  <div className="bg-green-200 rounded-full p-1 mr-3">
                    <svg className="w-3 h-3 text-green-700" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"></path></svg>
                  </div>
                  Personal details completely verified
                </li>
                <li className="flex items-center text-sm text-green-700 font-medium">
                  <div className="bg-green-200 rounded-full p-1 mr-3">
                    <svg className="w-3 h-3 text-green-700" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"></path></svg>
                  </div>
                  Salary slip successfully verified
                </li>
                <li className="flex items-center text-sm text-green-700 font-medium">
                  <div className="bg-green-200 rounded-full p-1 mr-3">
                    <svg className="w-3 h-3 text-green-700" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"></path></svg>
                  </div>
                  Initial risk assessment passed
                </li>
              </ul>
            </div>

            <div className="flex flex-col-reverse sm:flex-row gap-3 sm:gap-4 pt-2">
              <button type="button" onClick={() => setStep(2)} className="w-full sm:w-auto bg-gray-200 text-gray-800 px-8 py-3 sm:py-3.5 rounded-full transition-all duration-200 hover:bg-gray-300 hover:shadow-md hover:-translate-y-0.5 active:scale-95 font-semibold text-base sm:text-lg">Back</button>
              <button type="submit" className="w-full sm:flex-1 bg-blue-600 text-white px-8 py-3 sm:py-3.5 rounded-full transition-all duration-200 hover:bg-blue-700 hover:shadow-xl hover:-translate-y-0.5 active:scale-95 font-extrabold text-base sm:text-lg shadow-lg tracking-wide">Apply for Loan</button>
            </div>
          </form>
        </div>
      )}

      {step === 4 && activeLoan && (
        <div className="space-y-6">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Application Status</h2>
            <p className="text-gray-500 text-sm">Track your loan application progress.</p>
          </div>

          <div className="p-8 bg-white border border-gray-100 rounded-3xl shadow-sm relative overflow-hidden">
            {/* Status Badge */}
            <div className="flex justify-between items-start mb-8">
              <div>
                <p className="text-sm text-gray-500 font-medium mb-1">Current Status</p>
                <div className="inline-flex items-center">
                  <span className={`px-4 py-1.5 rounded-full text-sm font-extrabold tracking-wide uppercase ${
                    activeLoan.status === 'APPLIED' ? 'bg-blue-100 text-blue-800' :
                    activeLoan.status === 'SANCTIONED' ? 'bg-green-100 text-green-800' :
                    activeLoan.status === 'DISBURSED' ? 'bg-indigo-100 text-indigo-800' :
                    activeLoan.status === 'CLOSED' ? 'bg-gray-100 text-gray-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {activeLoan.status}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-500 font-medium mb-1">Application ID</p>
                <p className="font-mono text-gray-900 font-bold">{activeLoan._id || 'PEN-' + Math.floor(Math.random()*10000)}</p>
              </div>
            </div>

            {/* Timeline or Rejection Reason */}
            {activeLoan.status === 'REJECTED' ? (
              (() => {
                let rejectedStage = 'Initial Application';
                let rejectionReason = activeLoan.reason || 'Your application did not meet the automated business logic criteria.';

                if (activeLoan.statusHistory && activeLoan.statusHistory.length > 0) {
                  const historyStatuses = activeLoan.statusHistory.map((h: any) => h.status);
                  if (historyStatuses.includes('SANCTIONED')) {
                    rejectedStage = 'Disbursement Stage';
                  } else if (historyStatuses.includes('APPLIED')) {
                    rejectedStage = 'Sanctioning Stage';
                  }

                  const rejectedEvent = activeLoan.statusHistory.find((h: any) => h.status === 'REJECTED');
                  if (rejectedEvent && rejectedEvent.reason) {
                    rejectionReason = rejectedEvent.reason;
                  }
                }

                return (
                  <div className="mb-8 border border-red-200 bg-red-50 p-6 rounded-2xl shadow-sm">
                    <h4 className="text-red-800 font-bold flex items-center mb-4 text-lg">
                      <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                      Application Rejected
                    </h4>
                    <div className="space-y-3 bg-white/50 p-4 rounded-xl border border-red-100">
                      <div className="flex flex-col sm:flex-row sm:items-center">
                        <span className="text-xs font-bold text-red-500 uppercase tracking-wider w-32">Rejected At:</span>
                        <span className="text-red-900 font-medium">{rejectedStage}</span>
                      </div>
                      <div className="w-full h-px bg-red-100"></div>
                      <div className="flex flex-col sm:flex-row sm:items-start">
                        <span className="text-xs font-bold text-red-500 uppercase tracking-wider w-32 mt-0.5">Reason:</span>
                        <span className="text-red-900 font-medium flex-1">{rejectionReason}</span>
                      </div>
                    </div>
                  </div>
                );
              })()
            ) : (
              <div className="mb-10 px-2 mt-12">
                <div className="relative">
                  <div className="absolute left-0 top-1/2 transform -translate-y-1/2 w-full h-1.5 bg-gray-100 rounded-full"></div>
                  <div className="absolute left-0 top-1/2 transform -translate-y-1/2 h-1.5 bg-blue-500 rounded-full transition-all duration-500" style={{ width: `${(['APPLIED', 'SANCTIONED', 'DISBURSED', 'CLOSED'].indexOf(activeLoan.status) / 3) * 100}%` }}></div>
                  <div className="relative flex justify-between">
                    {['APPLIED', 'SANCTIONED', 'DISBURSED', 'CLOSED'].map((s, i) => {
                      const currentIndex = ['APPLIED', 'SANCTIONED', 'DISBURSED', 'CLOSED'].indexOf(activeLoan.status);
                      const isCompleted = i < currentIndex;
                      const isCurrent = i === currentIndex;
                      return (
                        <div key={s} className="flex flex-col items-center">
                          <div className={`w-6 h-6 sm:w-8 sm:h-8 rounded-full border-4 flex items-center justify-center z-10 transition-colors ${
                            isCompleted ? 'bg-blue-500 border-blue-100 text-white' : 
                            isCurrent ? 'bg-white border-blue-500 text-blue-500 shadow-md' : 
                            'bg-white border-gray-200'
                          }`}>
                            {isCompleted && <svg className="w-3 h-3 sm:w-4 sm:h-4 text-white" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"></path></svg>}
                            {isCurrent && <div className="w-2 h-2 sm:w-2.5 sm:h-2.5 bg-blue-500 rounded-full"></div>}
                          </div>
                          <span className={`text-[10px] sm:text-xs mt-2 sm:mt-3 font-extrabold tracking-wide ${isCompleted || isCurrent ? 'text-gray-900' : 'text-gray-400'}`}>{s}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Loan Summary */}
            <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100 mt-2">
              <h4 className="text-gray-800 font-bold mb-4 text-sm uppercase tracking-wide">Loan Summary</h4>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                <div>
                  <p className="text-xs text-gray-500 font-semibold mb-1">Principal Amount</p>
                  <p className="font-bold text-gray-900 text-lg">₹{activeLoan.amount?.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 font-semibold mb-1">Tenure</p>
                  <p className="font-bold text-gray-900 text-lg">{activeLoan.tenureDays} <span className="text-sm font-medium text-gray-500">days</span></p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 font-semibold mb-1">Total Repayment</p>
                  <p className="font-bold text-blue-700 text-lg">₹{activeLoan.totalPayable?.toLocaleString() || activeLoan.totalPayable}</p>
                </div>
              </div>
            </div>
            
            <div className="mt-8 text-center">
               <button onClick={() => window.location.reload()} className="text-sm text-gray-500 hover:text-gray-800 font-medium underline underline-offset-4">Refresh Dashboard</button>
            </div>
          </div>
        </div>
      )}
    </div>
    </main>
    </>
  );
}
