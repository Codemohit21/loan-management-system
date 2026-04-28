'use client';

import { useState, useEffect } from 'react';
import { fetchApi } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

export default function StaffDashboard() {
  const { user } = useAuth();
  const [loans, setLoans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionReason, setActionReason] = useState('');
  
  // Repayment Modal States
  const [selectedLoanId, setSelectedLoanId] = useState('');
  const [repaymentDetails, setRepaymentDetails] = useState<any>(null);
  const [repaymentAmount, setRepaymentAmount] = useState('');
  const [utrNumber, setUtrNumber] = useState('');
  const [repaymentMsg, setRepaymentMsg] = useState({ text: '', type: '' });

  useEffect(() => {
    loadLoans();
  }, []);

  const loadLoans = async () => {
    try {
      const data = await fetchApi('/staff/loans');
      setLoans(data.loans);
    } catch (err: any) {
      setError(err.message || 'Error loading loans');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (loanId: string, status: string) => {
    if ((status === 'REJECTED' || status === 'SANCTIONED') && !actionReason) {
      const reason = prompt(`Please provide a reason to ${status} the loan:`);
      if (!reason) return; // cancelled
      setActionReason(reason);
    }

    try {
      await fetchApi(`/staff/loans/${loanId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, reason: actionReason || 'Status changed via portal' }),
      });
      setActionReason(''); // clear
      await loadLoans(); // reload
    } catch (err: any) {
      alert(err.message || 'Error updating status');
    }
  };

  const handleVerify = async (loanId: string) => {
    try {
      await fetchApi(`/staff/loans/${loanId}/verify`, { method: 'PATCH' });
      await loadLoans();
      alert('Loan verified successfully!');
    } catch (err: any) {
      alert(err.message || 'Error verifying loan');
    }
  };

  const openRepaymentModal = async (loanId: string) => {
    setSelectedLoanId(loanId);
    setRepaymentMsg({ text: '', type: '' });
    setRepaymentAmount('');
    setUtrNumber('');
    try {
      const data = await fetchApi(`/staff/loans/${loanId}/repayments`);
      setRepaymentDetails(data);
    } catch (err: any) {
      setRepaymentMsg({ text: err.message || 'Error loading repayment details', type: 'error' });
    }
  };

  const submitRepayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setRepaymentMsg({ text: '', type: '' });
    try {
      const data = await fetchApi(`/staff/loans/${selectedLoanId}/repayments`, {
        method: 'POST',
        body: JSON.stringify({ amount: Number(repaymentAmount), utrNumber })
      });
      setRepaymentMsg({ text: data.message, type: 'success' });
      // Refresh details
      const freshData = await fetchApi(`/staff/loans/${selectedLoanId}/repayments`);
      setRepaymentDetails(freshData);
      loadLoans(); // Refresh main table to show CLOSED if happened
      setRepaymentAmount('');
      setUtrNumber('');
    } catch (err: any) {
      setRepaymentMsg({ text: err.message || 'Error posting repayment', type: 'error' });
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Applications Queue</h2>
      
      {error && <div className="bg-red-100 text-red-700 p-4 rounded mb-6">{error}</div>}

      <div className="bg-white rounded shadow overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 whitespace-nowrap">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Borrower</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Loan Target</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loans.length === 0 ? (
              <tr><td colSpan={4} className="px-6 py-4 text-center text-gray-500">No applications found in your queue.</td></tr>
            ) : loans.map(loan => (
              <tr key={loan._id}>
                <td className="px-6 py-4">
                  <div className="text-sm font-medium text-gray-900 flex items-center">
                    {loan.borrowerId?.fullName || "Missing profile"}
                    {loan.salesVerified && (
                      <span className="ml-2 inline-flex items-center text-xs text-green-600 bg-green-50 px-1.5 py-0.5 rounded-full border border-green-200">
                        <svg className="w-3 h-3 mr-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                        Verified
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-gray-500">Salary: ₹{loan.borrowerId?.monthlySalary} | PAN: {loan.borrowerId?.panNumber}</div>
                  <div className="mt-1">
                    <a href={process.env.NEXT_PUBLIC_API_URL ? process.env.NEXT_PUBLIC_API_URL.replace('/api', '') + loan.borrowerId?.salarySlipUrl : `http://localhost:5000${loan.borrowerId?.salarySlipUrl}`} target="_blank" rel="noreferrer" className="text-blue-600 text-xs hover:underline">View Salary Slip</a>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm text-gray-900">₹{loan.amount.toLocaleString()}</div>
                  <div className="text-sm text-gray-500">{loan.tenureDays} days</div>
                </td>
                <td className="px-6 py-4">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                    ${loan.status === 'APPLIED' ? 'bg-yellow-100 text-yellow-800' : ''}
                    ${loan.status === 'SANCTIONED' ? 'bg-blue-100 text-blue-800' : ''}
                    ${loan.status === 'DISBURSED' ? 'bg-indigo-100 text-indigo-800' : ''}
                    ${loan.status === 'CLOSED' ? 'bg-green-100 text-green-800' : ''}
                    ${loan.status === 'REJECTED' ? 'bg-red-100 text-red-800' : ''}
                  `}>
                    {loan.status}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex flex-col sm:flex-row gap-2">
                  {loan.status === 'APPLIED' && (
                    <>
                      {(user?.role === 'ADMIN' || user?.role === 'SALES') && !loan.salesVerified && (
                        <button onClick={() => handleVerify(loan._id)} className="text-sm bg-blue-50 text-blue-700 border border-blue-200 px-4 py-1.5 rounded-full transition-all duration-200 hover:bg-blue-100 hover:shadow-md hover:-translate-y-0.5 active:scale-95 font-medium">Verify</button>
                      )}
                      {(user?.role === 'ADMIN' || user?.role === 'SANCTION') && loan.salesVerified && (
                        <button onClick={() => handleStatusChange(loan._id, 'SANCTIONED')} className="text-sm bg-green-50 text-green-700 border border-green-200 px-4 py-1.5 rounded-full transition-all duration-200 hover:bg-green-100 hover:shadow-md hover:-translate-y-0.5 active:scale-95 font-medium">Sanction</button>
                      )}
                      <button onClick={() => handleStatusChange(loan._id, 'REJECTED')} className="text-sm bg-red-50 text-red-600 border border-red-200 px-4 py-1.5 rounded-full transition-all duration-200 hover:bg-red-100 hover:shadow-md hover:-translate-y-0.5 active:scale-95 font-medium">Reject</button>
                    </>
                  )}
                  {loan.status === 'SANCTIONED' && (user?.role === 'ADMIN' || user?.role === 'DISBURSEMENT') && (
                    <>
                      <button onClick={() => handleStatusChange(loan._id, 'DISBURSED')} className="text-sm bg-indigo-50 text-indigo-700 border border-indigo-200 px-4 py-1.5 rounded-full transition-all duration-200 hover:bg-indigo-100 hover:shadow-md hover:-translate-y-0.5 active:scale-95 font-medium">Disburse</button>
                      <button onClick={() => handleStatusChange(loan._id, 'REJECTED')} className="text-sm bg-red-50 text-red-600 border border-red-200 px-4 py-1.5 rounded-full transition-all duration-200 hover:bg-red-100 hover:shadow-md hover:-translate-y-0.5 active:scale-95 font-medium">Reject</button>
                    </>
                  )}
                  {loan.status === 'DISBURSED' && (user?.role === 'ADMIN' || user?.role === 'COLLECTION') && (
                    <button onClick={() => openRepaymentModal(loan._id)} className="text-sm bg-yellow-50 text-yellow-700 border border-yellow-200 px-4 py-1.5 rounded-full transition-all duration-200 hover:bg-yellow-100 hover:shadow-md hover:-translate-y-0.5 active:scale-95 font-medium">Collect Repayment</button>
                  )}
                  {loan.status === 'DISBURSED' && user?.role !== 'ADMIN' && user?.role !== 'COLLECTION' && (
                    <span className="text-xs text-gray-400">Repayment Pending</span>
                  )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Repayment Modal */}
      {selectedLoanId && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50 transition-all">
          <div className="bg-white/95 backdrop-blur-md rounded-2xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-white/20 relative">
            <button onClick={() => setSelectedLoanId('')} className="absolute top-4 right-4 text-gray-500 hover:text-gray-800 text-xl font-bold">&times;</button>
            <h3 className="text-xl font-bold mb-4">Collection Management</h3>
            
            {repaymentMsg.text && (
              <div className={`p-3 mb-4 rounded text-sm ${repaymentMsg.type === 'error' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                {repaymentMsg.text}
              </div>
            )}

            {repaymentDetails ? (
              <>
                <div className="grid grid-cols-2 gap-4 mb-6 bg-gray-50 p-4 rounded">
                  <div>
                    <div className="text-xs text-gray-500 uppercase">Total Payable</div>
                    <div className="font-semibold text-lg">₹{repaymentDetails.totalPayable}</div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 uppercase">Total Paid</div>
                    <div className="font-semibold text-lg text-green-600">₹{repaymentDetails.totalPaid}</div>
                  </div>
                  <div className="col-span-2 border-t pt-2 mt-1">
                    <div className="text-xs text-gray-500 uppercase">Outstanding Balance</div>
                    <div className="font-bold text-xl text-red-600">₹{repaymentDetails.outstanding}</div>
                  </div>
                </div>

                {repaymentDetails.outstanding > 0 && (
                  <form onSubmit={submitRepayment} className="bg-white border rounded p-4 mb-6">
                    <h4 className="font-medium mb-3 border-b pb-2">Record New Payment</h4>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-sm text-gray-600">Amount (₹)</label>
                        <input type="number" required max={repaymentDetails.outstanding} value={repaymentAmount} onChange={e => setRepaymentAmount(e.target.value)} className="w-full border border-gray-300 p-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm mt-1"/>
                      </div>
                      <div>
                        <label className="block text-sm text-gray-600">UTR Reference Number</label>
                        <input type="text" required value={utrNumber} onChange={e => setUtrNumber(e.target.value)} className="w-full border border-gray-300 p-2.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm mt-1"/>
                      </div>
                      <button type="submit" className="w-full bg-yellow-600 hover:bg-yellow-700 text-white py-2 rounded-full transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 active:scale-95 text-sm font-semibold">Post Repayment</button>
                    </div>
                  </form>
                )}

                <div>
                  <h4 className="font-medium text-sm text-gray-700 mb-2">Payment History</h4>
                  {repaymentDetails.repayments.length === 0 ? (
                    <p className="text-sm text-gray-500">No payments recorded yet.</p>
                  ) : (
                    <ul className="space-y-2 max-h-48 overflow-y-auto border rounded p-2">
                      {repaymentDetails.repayments.map((r: any) => (
                        <li key={r._id} className="flex justify-between items-center bg-gray-50 p-2 rounded text-sm border-b last:border-0 border-gray-200">
                          <div>
                            <span className="block font-semibold text-gray-800">₹{r.amountPaid}</span>
                            <span className="block text-xs text-gray-500">UTR: {r.utrNumber}</span>
                          </div>
                          <div className="text-xs text-gray-500">{new Date(r.paymentDate).toLocaleDateString()}</div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            ) : (
              <p>Loading details...</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
