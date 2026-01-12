
import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, Link, useNavigate, useParams } from 'react-router-dom';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import { 
  LayoutDashboard, 
  FileText, 
  PlusCircle, 
  TrendingUp, 
  AlertCircle, 
  ChevronRight, 
  Search,
  ArrowUpRight,
  ArrowDownRight,
  Filter,
  Package,
  Home,
  Briefcase
} from 'lucide-react';
import { Assignment, CostCategory, Invoice, InvoiceItem } from './types';
import { parseEstimateCSV } from './utils/csvParser';
import { matchInvoiceItemToEstimate } from './services/geminiService';

// --- MOCK DATA SEED ---
const INITIAL_ASSIGNMENTS: Assignment[] = [
  {
    id: "ASGN-2025-001",
    assigneeName: "Colt, Alex",
    homeCountry: "United States",
    hostCountry: "United Kingdom",
    currency: "USD",
    status: 'Active',
    estimates: [
      { category: CostCategory.BASE_COMPENSATION, name: "Base Salary", estimatedAmount: 120000, actualAmount: 60000 },
      { category: CostCategory.ALLOWANCES, name: "Host Country Housing Allowance", estimatedAmount: 45000, actualAmount: 48000 },
      { category: CostCategory.RELOCATION, name: "Shipment of Household Goods", estimatedAmount: 12000, actualAmount: 14500 },
      { category: CostCategory.TAX_COSTS, name: "Hypothetical Income Tax", estimatedAmount: -25000, actualAmount: -25000 }
    ],
    invoices: []
  },
  {
    id: "ASGN-2025-002",
    assigneeName: "Doe, Jane",
    homeCountry: "Germany",
    hostCountry: "Singapore",
    currency: "EUR",
    status: 'Active',
    estimates: [
      { category: CostCategory.BASE_COMPENSATION, name: "Base Salary", estimatedAmount: 95000, actualAmount: 0 },
      { category: CostCategory.ALLOWANCES, name: "G&S Differential", estimatedAmount: 15000, actualAmount: 0 },
      { category: CostCategory.RELOCATION, name: "Temporary Living", estimatedAmount: 8000, actualAmount: 0 }
    ],
    invoices: []
  }
];

// --- COMPONENTS ---

const Sidebar = () => (
  <aside className="w-64 bg-slate-900 text-white flex flex-col fixed inset-y-0 shadow-xl z-50">
    <div className="p-6 border-b border-slate-800 flex items-center gap-2">
      <div className="bg-blue-600 p-2 rounded-lg">
        <TrendingUp size={24} />
      </div>
      <span className="font-bold text-xl tracking-tight">CostTrack</span>
    </div>
    <nav className="flex-1 p-4 space-y-1">
      <Link to="/" className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-slate-800 transition-colors group">
        <LayoutDashboard size={20} className="text-slate-400 group-hover:text-white" />
        Dashboard
      </Link>
      <Link to="/assignments" className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-slate-800 transition-colors group">
        <Briefcase size={20} className="text-slate-400 group-hover:text-white" />
        Assignments
      </Link>
      <Link to="/import" className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-slate-800 transition-colors group">
        <PlusCircle size={20} className="text-slate-400 group-hover:text-white" />
        New Estimate
      </Link>
    </nav>
    <div className="p-4 border-t border-slate-800">
      <div className="flex items-center gap-3 px-4 py-2 text-sm text-slate-400">
        <Package size={16} />
        <span>v1.0.4-beta</span>
      </div>
    </div>
  </aside>
);

const Header = ({ title }: { title: string }) => (
  <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 sticky top-0 z-40 glass">
    <h1 className="text-lg font-semibold text-slate-800">{title}</h1>
    <div className="flex items-center gap-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
        <input 
          type="text" 
          placeholder="Search assignments..." 
          className="pl-10 pr-4 py-2 bg-slate-100 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-64"
        />
      </div>
      <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-xs">
        JD
      </div>
    </div>
  </header>
);

const Dashboard = ({ assignments }: { assignments: Assignment[] }) => {
  const totalEstimated = assignments.reduce((acc, a) => acc + a.estimates.reduce((sum, e) => sum + e.estimatedAmount, 0), 0);
  const totalActual = assignments.reduce((acc, a) => acc + a.estimates.reduce((sum, e) => sum + e.actualAmount, 0), 0);
  const variance = totalActual - totalEstimated;
  const variancePercent = totalEstimated ? (variance / totalEstimated) * 100 : 0;

  const chartData = [
    { name: 'Base Comp', estimated: 450000, actual: 480000 },
    { name: 'Allowances', estimated: 210000, actual: 245000 },
    { name: 'Relocation', estimated: 120000, actual: 110000 },
    { name: 'Tax Costs', estimated: 300000, actual: 320000 },
  ];

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow">
          <p className="text-sm font-medium text-slate-500 mb-1">Total Estimated Program Cost</p>
          <p className="text-3xl font-bold text-slate-900">${totalEstimated.toLocaleString()}</p>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow">
          <p className="text-sm font-medium text-slate-500 mb-1">Total Actual Program Cost</p>
          <p className="text-3xl font-bold text-slate-900">${totalActual.toLocaleString()}</p>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow">
          <p className="text-sm font-medium text-slate-500 mb-1">Variance</p>
          <div className="flex items-center gap-2">
            <p className={`text-3xl font-bold ${variance > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
              ${Math.abs(variance).toLocaleString()}
            </p>
            {variance > 0 ? <ArrowUpRight className="text-red-500" /> : <ArrowDownRight className="text-emerald-500" />}
          </div>
          <p className={`text-xs font-semibold ${variance > 0 ? 'text-red-500' : 'text-emerald-500'}`}>
            {variancePercent.toFixed(1)}% {variance > 0 ? 'over budget' : 'under budget'}
          </p>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow">
          <p className="text-sm font-medium text-slate-500 mb-1">Active Assignments</p>
          <p className="text-3xl font-bold text-slate-900">{assignments.length}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
          <h3 className="text-lg font-semibold mb-6">Program Cost Comparison (By Category)</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                <Tooltip 
                  cursor={{fill: '#f1f5f9'}}
                  contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                />
                <Legend />
                <Bar dataKey="estimated" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Estimated" />
                <Bar dataKey="actual" fill="#f43f5e" radius={[4, 4, 0, 0]} name="Actual" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
          <h3 className="text-lg font-semibold mb-6">Highest Overages</h3>
          <div className="space-y-6">
            {assignments.filter(a => a.estimates.some(e => e.actualAmount > e.estimatedAmount)).slice(0, 3).map(a => {
               const totalVar = a.estimates.reduce((sum, e) => sum + (e.actualAmount - e.estimatedAmount), 0);
               return (
                <div key={a.id} className="flex items-center justify-between group">
                  <div>
                    <p className="font-semibold text-slate-800">{a.assigneeName}</p>
                    <p className="text-xs text-slate-500">{a.id}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-red-600">+${totalVar.toLocaleString()}</p>
                    <Link to={`/assignments/${a.id}`} className="text-xs text-blue-600 hover:underline flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      Details <ChevronRight size={12} />
                    </Link>
                  </div>
                </div>
               );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

const AssignmentList = ({ assignments }: { assignments: Assignment[] }) => (
  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
    <table className="w-full text-left">
      <thead className="bg-slate-50 border-b border-slate-200">
        <tr>
          <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Identifier</th>
          <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Assignee</th>
          <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Route</th>
          <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Est. Cost</th>
          <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Actual Cost</th>
          <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Variance</th>
          <th className="px-6 py-4"></th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {assignments.map(a => {
          const totalEst = a.estimates.reduce((sum, e) => sum + e.estimatedAmount, 0);
          const totalAct = a.estimates.reduce((sum, e) => sum + e.actualAmount, 0);
          const varVal = totalAct - totalEst;
          return (
            <tr key={a.id} className="hover:bg-slate-50 transition-colors">
              <td className="px-6 py-4 font-mono text-sm text-slate-600">{a.id}</td>
              <td className="px-6 py-4 font-medium text-slate-800">{a.assigneeName}</td>
              <td className="px-6 py-4 text-sm text-slate-500">
                <span className="flex items-center gap-1">
                  {a.homeCountry} <ChevronRight size={12} /> {a.hostCountry}
                </span>
              </td>
              <td className="px-6 py-4 text-sm">${totalEst.toLocaleString()}</td>
              <td className="px-6 py-4 text-sm">${totalAct.toLocaleString()}</td>
              <td className="px-6 py-4">
                <span className={`text-xs font-bold px-2 py-1 rounded-full ${varVal > 0 ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'}`}>
                  {varVal > 0 ? '+' : ''}{varVal.toLocaleString()}
                </span>
              </td>
              <td className="px-6 py-4 text-right">
                <Link to={`/assignments/${a.id}`} className="text-blue-600 hover:text-blue-800 font-medium text-sm">Review</Link>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
);

const AssignmentDetail = ({ assignments, setAssignments }: { assignments: Assignment[], setAssignments: React.Dispatch<React.SetStateAction<Assignment[]>> }) => {
  const { id } = useParams();
  const assignment = assignments.find(a => a.id === id);
  const [isMatching, setIsMatching] = useState(false);
  const [showInvoiceForm, setShowInvoiceForm] = useState(false);
  const [newInvoice, setNewInvoice] = useState({ vendor: '', number: '', items: [{ name: '', amount: '' }] });

  if (!assignment) return <div>Assignment not found</div>;

  const handleAddInvoiceItem = () => {
    setNewInvoice({ ...newInvoice, items: [...newInvoice.items, { name: '', amount: '' }] });
  };

  const handleSaveInvoice = async () => {
    setIsMatching(true);
    
    try {
      const processedItems: InvoiceItem[] = [];
      
      for (const item of newInvoice.items) {
        if (!item.name || !item.amount) continue;
        
        // Use Gemini to match
        const match = await matchInvoiceItemToEstimate(item.name, assignment.estimates);
        
        processedItems.push({
          id: Math.random().toString(36).substr(2, 9),
          rawName: item.name,
          amount: parseFloat(item.amount),
          matchedEstimateName: match.matchedEstimateName !== "None" ? match.matchedEstimateName : null,
          matchConfidence: match.confidence
        });
      }

      const invoice: Invoice = {
        id: Math.random().toString(36).substr(2, 9),
        vendor: newInvoice.vendor,
        invoiceNumber: newInvoice.number,
        date: new Date().toISOString(),
        items: processedItems
      };

      // Update assignment
      const updatedAssignments = assignments.map(a => {
        if (a.id === id) {
          const newInvoices = [...a.invoices, invoice];
          // Update actual amounts in estimates
          const newEstimates = a.estimates.map(est => {
            const addedAmount = processedItems
              .filter(pi => pi.matchedEstimateName === est.name)
              .reduce((sum, pi) => sum + pi.amount, 0);
            return { ...est, actualAmount: est.actualAmount + addedAmount };
          });
          return { ...a, invoices: newInvoices, estimates: newEstimates };
        }
        return a;
      });

      setAssignments(updatedAssignments);
      setShowInvoiceForm(false);
      setNewInvoice({ vendor: '', number: '', items: [{ name: '', amount: '' }] });
    } finally {
      setIsMatching(false);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      <div className="flex justify-between items-center">
        <div>
          <Link to="/assignments" className="text-sm text-slate-500 hover:text-blue-600 flex items-center gap-1 mb-2">
            <Home size={14} /> Back to Assignments
          </Link>
          <h2 className="text-2xl font-bold text-slate-900">{assignment.assigneeName}</h2>
          <p className="text-slate-500">{assignment.id} • {assignment.homeCountry} to {assignment.hostCountry}</p>
        </div>
        <button 
          onClick={() => setShowInvoiceForm(true)}
          className="bg-blue-600 text-white px-6 py-2.5 rounded-xl font-semibold shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all flex items-center gap-2"
        >
          <PlusCircle size={20} /> Record Invoice
        </button>
      </div>

      {showInvoiceForm && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-200 flex justify-between items-center">
              <h3 className="text-xl font-bold">Record Actual Cost</h3>
              <button onClick={() => setShowInvoiceForm(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <div className="p-8 space-y-6 overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Vendor Name</label>
                  <input 
                    type="text" 
                    value={newInvoice.vendor}
                    onChange={e => setNewInvoice({...newInvoice, vendor: e.target.value})}
                    placeholder="e.g. SIRVA Relocation"
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Invoice #</label>
                  <input 
                    type="text" 
                    value={newInvoice.number}
                    onChange={e => setNewInvoice({...newInvoice, number: e.target.value})}
                    placeholder="INV-12345"
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>
              <div className="space-y-4">
                <p className="font-semibold text-sm uppercase tracking-wider text-slate-500">Invoice Line Items</p>
                {newInvoice.items.map((item, idx) => (
                  <div key={idx} className="flex gap-4 items-end">
                    <div className="flex-1">
                      <label className="block text-xs text-slate-500 mb-1">Item Description (from invoice)</label>
                      <input 
                        type="text" 
                        value={item.name}
                        onChange={e => {
                          const items = [...newInvoice.items];
                          items[idx].name = e.target.value;
                          setNewInvoice({...newInvoice, items});
                        }}
                        placeholder="e.g. Household Goods Shipment to London"
                        className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>
                    <div className="w-32">
                      <label className="block text-xs text-slate-500 mb-1">Amount</label>
                      <input 
                        type="number" 
                        value={item.amount}
                        onChange={e => {
                          const items = [...newInvoice.items];
                          items[idx].amount = e.target.value;
                          setNewInvoice({...newInvoice, items});
                        }}
                        placeholder="0.00"
                        className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>
                ))}
                <button 
                  onClick={handleAddInvoiceItem}
                  className="text-blue-600 hover:text-blue-800 text-sm font-semibold flex items-center gap-1"
                >
                  <PlusCircle size={14} /> Add another item
                </button>
              </div>
            </div>
            <div className="p-6 border-t border-slate-200 bg-slate-50 flex justify-end gap-3">
              <button 
                onClick={() => setShowInvoiceForm(false)}
                className="px-6 py-2 text-slate-600 font-semibold hover:bg-slate-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleSaveInvoice}
                disabled={isMatching}
                className="px-8 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {isMatching ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    AI Matching...
                  </>
                ) : 'Match & Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="lg:col-span-3 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
              <h3 className="font-bold text-slate-800">Estimate vs Actual Detail</h3>
              <div className="flex gap-4 text-sm">
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 bg-blue-500 rounded-full"></div> Estimated</div>
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 bg-red-500 rounded-full"></div> Actual</div>
              </div>
            </div>
            <div className="divide-y divide-slate-100">
              {assignment.estimates.map((est, i) => {
                const overage = est.actualAmount - est.estimatedAmount;
                const percentFilled = est.estimatedAmount ? Math.min((est.actualAmount / est.estimatedAmount) * 100, 100) : 0;
                return (
                  <div key={i} className="p-6 hover:bg-slate-50 transition-colors">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-tighter">{est.category}</p>
                        <h4 className="font-semibold text-slate-900">{est.name}</h4>
                      </div>
                      <div className="text-right">
                        <div className="flex gap-4 mb-1">
                          <div>
                            <p className="text-[10px] text-slate-400 font-bold uppercase">Estimated</p>
                            <p className="text-sm font-medium text-slate-600">${est.estimatedAmount.toLocaleString()}</p>
                          </div>
                          <div>
                            <p className="text-[10px] text-slate-400 font-bold uppercase">Actual</p>
                            <p className="text-sm font-bold text-slate-900">${est.actualAmount.toLocaleString()}</p>
                          </div>
                        </div>
                        {overage > 0 && (
                          <span className="text-xs font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded flex items-center gap-1">
                            <AlertCircle size={10} /> +${overage.toLocaleString()} overage
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div 
                        className={`h-full transition-all duration-1000 ${overage > 0 ? 'bg-red-500' : 'bg-blue-500'}`}
                        style={{ width: `${percentFilled}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-800 mb-4">Invoices Received</h3>
            <div className="space-y-4">
              {assignment.invoices.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="mx-auto text-slate-300 mb-2" size={32} />
                  <p className="text-sm text-slate-500">No invoices recorded yet.</p>
                </div>
              ) : (
                assignment.invoices.map(inv => (
                  <div key={inv.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{inv.vendor}</p>
                        <p className="text-xs text-slate-500">{inv.invoiceNumber}</p>
                      </div>
                      <p className="text-sm font-bold text-slate-900">
                        ${inv.items.reduce((sum, item) => sum + item.amount, 0).toLocaleString()}
                      </p>
                    </div>
                    <div className="space-y-1">
                      {inv.items.map(item => (
                        <div key={item.id} className="text-[10px] flex justify-between">
                          <span className="text-slate-500 truncate mr-2" title={item.rawName}>{item.rawName}</span>
                          <span className="font-medium text-slate-700 whitespace-nowrap">Mapped to: {item.matchedEstimateName || 'Unmapped'}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-gradient-to-br from-blue-600 to-blue-800 p-6 rounded-2xl text-white shadow-lg">
            <h3 className="font-bold mb-2 flex items-center gap-2">
              <TrendingUp size={18} /> Budget Outlook
            </h3>
            <p className="text-xs text-blue-100 mb-4">Based on historical actuals for this route, we project a 5% increase in Housing costs next quarter.</p>
            <button className="w-full py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm font-semibold transition-colors border border-white/20">
              View Insights
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const ImportTool = ({ assignments, setAssignments }: { assignments: Assignment[], setAssignments: React.Dispatch<React.SetStateAction<Assignment[]>> }) => {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<'idle' | 'parsing' | 'done'>('idle');
  const navigate = useNavigate();

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setStatus('parsing');
      
      const reader = new FileReader();
      reader.onload = async (event) => {
        const text = event.target?.result as string;
        const parsed = parseEstimateCSV(text);
        
        const newAssignment: Assignment = {
          id: `ASGN-${new Date().getFullYear()}-${Math.floor(Math.random() * 900) + 100}`,
          assigneeName: parsed.assigneeName || "Imported Assignee",
          homeCountry: parsed.homeCountry || "Unknown",
          hostCountry: parsed.hostCountry || "Unknown",
          currency: parsed.currency || "USD",
          status: 'Active',
          estimates: parsed.estimates || [],
          invoices: []
        };

        setAssignments(prev => [...prev, newAssignment]);
        setStatus('done');
        setTimeout(() => navigate(`/assignments/${newAssignment.id}`), 1000);
      };
      reader.readAsText(selectedFile);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-12 space-y-8 animate-fadeIn">
      <div className="text-center space-y-4">
        <div className="bg-blue-100 w-20 h-20 rounded-3xl flex items-center justify-center mx-auto text-blue-600 mb-6">
          <FileText size={40} />
        </div>
        <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">Import Cost Estimate</h2>
        <p className="text-slate-500 text-lg">Upload the CSV report generated by your mobility management platform to begin tracking costs.</p>
      </div>

      <div className="bg-white p-10 rounded-3xl border-2 border-dashed border-slate-200 hover:border-blue-400 transition-all group flex flex-col items-center justify-center space-y-6">
        <input 
          type="file" 
          id="csv-upload" 
          className="hidden" 
          accept=".csv"
          onChange={handleFileUpload}
        />
        <label htmlFor="csv-upload" className="cursor-pointer flex flex-col items-center">
          <div className="bg-slate-50 p-4 rounded-full group-hover:bg-blue-50 transition-colors mb-4">
            <PlusCircle size={32} className="text-slate-400 group-hover:text-blue-500" />
          </div>
          <span className="text-slate-600 font-semibold group-hover:text-blue-600">
            {status === 'parsing' ? 'Parsing Report...' : status === 'done' ? 'Successfully Imported!' : 'Choose CSV File'}
          </span>
          <span className="text-xs text-slate-400 mt-1">Supported: Equus, Topia, internal CSV exports</span>
        </label>
      </div>

      <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200">
        <h4 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
          <AlertCircle size={16} className="text-blue-500" /> Tips for Import
        </h4>
        <ul className="text-sm text-slate-500 space-y-2 list-disc list-inside">
          <li>Ensure the report includes the assignment identifier.</li>
          <li>The AI will automatically categorize line items into Base, Allowances, Relocation, and Tax.</li>
          <li>Imported estimates will default to active status.</li>
        </ul>
      </div>
    </div>
  );
};

// --- APP WRAPPER ---

export default function App() {
  const [assignments, setAssignments] = useState<Assignment[]>(INITIAL_ASSIGNMENTS);

  return (
    <HashRouter>
      <div className="flex bg-slate-50 min-h-screen">
        <Sidebar />
        <main className="flex-1 ml-64 min-h-screen flex flex-col">
          <Routes>
            <Route path="/" element={
              <>
                <Header title="Program Overview" />
                <div className="p-8"><Dashboard assignments={assignments} /></div>
              </>
            } />
            <Route path="/assignments" element={
              <>
                <Header title="Global Assignments" />
                <div className="p-8"><AssignmentList assignments={assignments} /></div>
              </>
            } />
            <Route path="/assignments/:id" element={
              <>
                <Header title="Assignment Review" />
                <div className="p-8"><AssignmentDetail assignments={assignments} setAssignments={setAssignments} /></div>
              </>
            } />
            <Route path="/import" element={
              <>
                <Header title="Data Intake" />
                <div className="p-8"><ImportTool assignments={assignments} setAssignments={setAssignments} /></div>
              </>
            } />
          </Routes>
        </main>
      </div>
    </HashRouter>
  );
}
