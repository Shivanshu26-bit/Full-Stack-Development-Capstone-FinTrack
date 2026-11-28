import React, { useEffect, useState } from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { api } from './api';
import { money, today, sum, categories, downloadReport } from './utils';

const TOKEN_KEY = 'fintrack_token';
const blankTransaction = () => ({type:'expense',amount:'',category:'Food',description:'',date:today()});
const blankGoal = () => ({name:'',target:'',saved:'0'});
const COLORS = ['#60a5fa','#34d399','#fbbf24','#a78bfa','#fb7185','#22d3ee','#f97316','#94a3b8'];

function Auth({ onLogin }) {
  const [signup,setSignup] = useState(false);
  const [form,setForm] = useState({name:'',email:'',password:''});
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const update = e => setForm({...form,[e.target.name]:e.target.value});
  async function submit(e) {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      if (new TextEncoder().encode(form.password).length > 72) throw new Error('Password is too long (maximum 72 UTF-8 bytes).');
      const data = await api(signup?'/auth/signup':'/auth/login',{method:'POST',body:form});
      onLogin(data.token,data.user);
    } catch(e) {setError(e.message);} finally {setBusy(false);}
  }
  return <main className="auth-layout"><section className="auth-intro"><div className="brand"><span className="logo">F</span> FinTrack</div><div className="eyebrow">PERSONAL FINANCE / MADE SIMPLE</div><h1>Know where your money goes.</h1><p>Track spending, plan monthly budgets and make progress toward your savings goals, all in one place.</p><div className="intro-note">INCOME · EXPENSES · BUDGETS · GOALS</div></section><section className="auth-card panel"><div className="eyebrow">YOUR FINANCIAL WORKSPACE</div><h2>{signup?'Create your account':'Welcome back'}</h2><p className="muted">{signup?'Start managing your money today.':'Sign in to your personal dashboard.'}</p><form onSubmit={submit} className="stack">
    {signup&&<label>Full name<input name="name" value={form.name} onChange={update} required maxLength={100} placeholder="Your name"/></label>}
    <label>Email address<input name="email" type="email" value={form.email} onChange={update} required maxLength={254} placeholder="you@example.com" autoComplete="email"/></label>
    <label>Password<input name="password" type="password" value={form.password} onChange={update} required minLength={signup?8:undefined} maxLength={72} autoComplete={signup?'new-password':'current-password'} placeholder="At least 8 characters for signup"/></label>
    {error&&<p className="error" role="alert">{error}</p>}<button className="primary" disabled={busy}>{busy?'Please wait…':signup?'Create account':'Sign in'}</button>
  </form><p className="switch">{signup?'Already registered?':'New to FinTrack?'} <button className="text-btn" disabled={busy} onClick={()=>{setSignup(!signup);setError('');}}>{signup?'Sign in':'Create account'}</button></p><small className="muted">Student capstone · MERN stack · INR</small></section></main>;
}

function Progress({value}) {return <div className="progress" role="progressbar" aria-valuenow={Math.min(100,Math.round(value))} aria-valuemin={0} aria-valuemax={100}><div className={value>=100?'over':value>=80?'warn':''} style={{width:`${Math.min(100,Math.max(0,value))}%`}}/></div>;}
function BudgetInfo({limit,expense}) {
  const percent=limit?expense/limit*100:0;
  return <><div className="line"><span className="muted">Monthly spending</span><strong>{money(expense)} / {limit?money(limit):'Not set'}</strong></div><Progress value={percent}/><p className={limit&&percent>=100?'negative':limit&&percent>=80?'warning':'muted'}>{!limit?'Set a monthly budget to enable spending alerts.':percent>=100?`Budget limit reached${expense>limit?` — ${money(expense-limit)} over budget`:''}.`:percent>=80?`Warning: ${Math.round(percent)}% of your budget used.`:`${Math.round(percent)}% used · ${money(limit-expense)} remaining`}</p></>;
}
function TransactionTable({records,onEdit,onDelete,busy}) {return <div className="table-wrap"><table><thead><tr><th>Date</th><th>Category / Note</th><th>Type</th><th>Amount</th>{onEdit&&<th>Actions</th>}</tr></thead><tbody>{records.map(t=><tr key={t._id}><td>{t.date}</td><td><strong>{t.category}</strong><small>{t.description||'—'}</small></td><td><span className={`tag ${t.type}`}>{t.type}</span></td><td className={t.type==='income'?'positive':'negative'}>{t.type==='income'?'+':'−'}{money(t.amount)}</td>{onEdit&&<td className="actions"><button disabled={busy} onClick={()=>onEdit(t)}>Edit</button><button className="danger" disabled={busy} onClick={()=>onDelete(t)}>Delete</button></td>}</tr>)}</tbody></table>{records.length===0&&<p className="empty">No transactions match this view.</p>}</div>;}

function Workspace({token,user,onLogout}) {
  const [page,setPage]=useState('Dashboard');
  const [month,setMonth]=useState(today().slice(0,7));
  const [transactions,setTransactions]=useState([]);
  const [goals,setGoals]=useState([]);
  const [budget,setBudget]=useState(null);
  const [limit,setLimit]=useState('');
  const [loading,setLoading]=useState(true);
  const [budgetLoading,setBudgetLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [tx,setTx]=useState(blankTransaction);
  const [txId,setTxId]=useState(null);
  const [goal,setGoal]=useState(blankGoal);
  const [goalId,setGoalId]=useState(null);
  const [filter,setFilter]=useState('all');
  const [search,setSearch]=useState('');
  const [categoryFilter,setCategoryFilter]=useState('all');
  const request=(path,options={})=>api(path,{...options,token});
  function fail(e) {if(e.status===401) onLogout(); else setError(e.message);}
  // Load the authenticated user's records from MongoDB via the API.
  useEffect(()=>{let active=true;setLoading(true);Promise.all([request('/finance/transactions'),request('/finance/goals')]).then(([t,g])=>{if(active){setTransactions(t);setGoals(g);}}).catch(e=>{if(active)fail(e);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[token]);
  // A budget belongs to one selected calendar month.
  useEffect(()=>{let active=true;setBudgetLoading(true);setBudget(null);setLimit('');request(`/finance/budget/${month}`).then(b=>{if(active){setBudget(b);setLimit(b.limit?String(b.limit):'');}}).catch(e=>{if(active)fail(e);}).finally(()=>{if(active)setBudgetLoading(false);});return()=>{active=false;};},[token,month]);
  const monthly=transactions.filter(t=>t.date.startsWith(month));
  const income=sum(monthly.filter(t=>t.type==='income'));
  const expense=sum(monthly.filter(t=>t.type==='expense'));
  const balance=Math.round((income-expense)*100)/100;
  const totals={};
  for(const t of monthly.filter(t=>t.type==='expense')) totals[t.category]=(totals[t.category]||0)+Math.round(t.amount*100);
  const chart=Object.entries(totals).map(([name,value])=>({name,value:value/100})).sort((a,b)=>b.value-a.value);
  const filtered=monthly.filter(t=>(filter==='all'||t.type===filter)&&(categoryFilter==='all'||t.category===categoryFilter)&&`${t.category} ${t.description||''}`.toLowerCase().includes(search.toLowerCase()));
  async function mutate(action,message) {setBusy(true);setError('');setNotice('');try{await action();setNotice(message);}catch(e){fail(e);}finally{setBusy(false);}}
  async function saveTransaction(e) {e.preventDefault();const body={...tx,amount:Number(tx.amount)};await mutate(async()=>{const data=await request('/finance/transactions'+(txId?`/${txId}`:''),{method:txId?'PUT':'POST',body});setTransactions(old=>[data,...old.filter(t=>t._id!==data._id)].sort((a,b)=>b.date.localeCompare(a.date)||String(b.createdAt).localeCompare(String(a.createdAt))));setMonth(data.date.slice(0,7));setTx(blankTransaction());setTxId(null);},txId?'Transaction updated.':'Transaction added.');}
  function editTransaction(t) {setPage('Transactions');setTxId(t._id);setTx({type:t.type,amount:String(t.amount),category:t.category,description:t.description||'',date:t.date});}
  function deleteTransaction(t) {if(!window.confirm('Delete this transaction?'))return;mutate(async()=>{await request(`/finance/transactions/${t._id}`,{method:'DELETE'});setTransactions(old=>old.filter(x=>x._id!==t._id));if(txId===t._id){setTxId(null);setTx(blankTransaction());}},'Transaction deleted.');}
  async function saveBudget(e) {e.preventDefault();await mutate(async()=>{const data=await request(`/finance/budget/${month}`,{method:'PUT',body:{limit:Number(limit)}});setBudget(data);},'Monthly budget saved.');}
  async function saveGoal(e) {e.preventDefault();if(Number(goal.saved)>Number(goal.target)){setError('Saved amount cannot exceed the target.');return;}await mutate(async()=>{const data=await request('/finance/goals'+(goalId?`/${goalId}`:''),{method:goalId?'PUT':'POST',body:{name:goal.name,target:Number(goal.target),saved:Number(goal.saved)}});setGoals(old=>goalId?old.map(g=>g._id===data._id?data:g):[data,...old]);setGoal(blankGoal());setGoalId(null);},goalId?'Savings goal updated.':'Savings goal created.');}
  function deleteGoal(g) {if(!window.confirm('Delete this savings goal?'))return;mutate(async()=>{await request(`/finance/goals/${g._id}`,{method:'DELETE'});setGoals(old=>old.filter(x=>x._id!==g._id));if(goalId===g._id){setGoalId(null);setGoal(blankGoal());}},'Savings goal deleted.');}
  function navigate(p) {setPage(p);setError('');setNotice('');}
  return <div className="layout"><aside className="sidebar"><div className="brand"><span className="logo">F</span> FinTrack</div><div className="nav-caption">WORKSPACE</div><nav aria-label="Main navigation">{['Dashboard','Transactions','Budgets','Savings goals','Reports'].map((p,i)=><button key={p} className={page===p?'nav-active':''} onClick={()=>navigate(p)}><span className="nav-icon">{['▦','⇄','◫','◎','▤'][i]}</span>{p}</button>)}</nav><div className="sidebar-footer"><span className="avatar">{user.name.slice(0,1).toUpperCase()}</span><div><strong>{user.name}</strong><small>{user.email}</small></div></div><button className="logout" onClick={onLogout}>Sign out ↗</button></aside><main className="workspace"><header className="header"><div><div className="eyebrow">PERSONAL FINANCE</div><h1>{page}</h1><p className="muted">{page==='Dashboard'?`Welcome back, ${user.name.split(' ')[0]}. Here's your monthly overview.`:'Manage your financial records.'}</p></div><label className="month-label">Reporting month<input aria-label="Reporting month" type="month" required value={month} disabled={busy} onChange={e=>{if(e.target.value){setMonth(e.target.value);setCategoryFilter('all');}}}/></label></header>
  {error&&<div className="error banner" role="alert">{error}<button onClick={()=>setError('')} aria-label="Dismiss error">×</button></div>}{notice&&<div className="success banner" role="status">{notice}<button onClick={()=>setNotice('')} aria-label="Dismiss message">×</button></div>}
  {loading?<div className="panel">Loading records…</div>:<>
  {page==='Dashboard'&&<><div className="stat-grid">{[['Monthly balance',balance,balance<0?'negative':''],['Total income',income,'positive'],['Total expenses',expense,'negative']].map(([label,val,style])=><section className="panel stat" key={label}><div className="muted">{label}</div><strong className={style}>{money(val)}</strong><small>Selected month</small></section>)}</div><div className="two-col"><section className="panel"><h2>Income vs. expenses</h2><div className="chart"><ResponsiveContainer width="100%" height={220}><BarChart data={[{name:'Income',value:income},{name:'Expenses',value:expense}]} margin={{left:10,right:10,top:15}}><CartesianGrid stroke="#29364a" vertical={false}/><XAxis dataKey="name" stroke="#9baec4"/><YAxis stroke="#9baec4" width={60}/><Tooltip formatter={v=>money(v)} contentStyle={{background:'#172235',border:'1px solid #334155'}} itemStyle={{color:'#e6eef8'}}/><Bar dataKey="value" radius={[5,5,0,0]}>{[0,1].map(i=><Cell key={i} fill={i?'#fb7185':'#34d399'}/>)}</Bar></BarChart></ResponsiveContainer></div></section><section className="panel"><h2>Spending by category</h2>{chart.length?<><div className="chart"><ResponsiveContainer width="100%" height={190}><PieChart><Pie data={chart} dataKey="value" nameKey="name" innerRadius={43} outerRadius={75} paddingAngle={2}>{chart.map((c,i)=><Cell key={c.name} fill={COLORS[i%COLORS.length]}/>)}</Pie><Tooltip formatter={v=>money(v)} contentStyle={{background:'#172235',border:'1px solid #334155'}} itemStyle={{color:'#e6eef8'}}/></PieChart></ResponsiveContainer></div><div className="legend">{chart.map((c,i)=><span key={c.name}><i style={{background:COLORS[i%COLORS.length]}}/>{c.name} · {money(c.value)}</span>)}</div></>:<p className="empty">Add expenses to see a chart.</p>}</section></div><section className="panel"><div className="line"><h2>Monthly budget</h2><button onClick={()=>navigate('Budgets')}>Manage budget</button></div>{budgetLoading?<p>Loading budget…</p>:budget?<BudgetInfo limit={budget.limit} expense={expense}/>:<p className="muted">Budget could not be loaded.</p>}</section><section className="panel"><div className="line"><h2>Recent transactions</h2><button onClick={()=>navigate('Transactions')}>View all →</button></div><TransactionTable records={monthly.slice(0,5)}/></section></>}
  {page==='Transactions'&&<><section className="panel"><h2>{txId?'Edit transaction':'Add a transaction'}</h2><form className="form-grid" onSubmit={saveTransaction}><label>Type<select value={tx.type} onChange={e=>setTx({...tx,type:e.target.value,category:categories[e.target.value][0]})}><option value="expense">Expense</option><option value="income">Income</option></select></label><label>Amount (INR)<input type="number" min="0.01" max="1000000000" step="0.01" required value={tx.amount} onChange={e=>setTx({...tx,amount:e.target.value})}/></label><label>Category<input list="categories" required maxLength={50} value={tx.category} onChange={e=>setTx({...tx,category:e.target.value})}/><datalist id="categories">{categories[tx.type].map(c=><option key={c} value={c}/>)}</datalist></label><label>Date<input type="date" required value={tx.date} onChange={e=>setTx({...tx,date:e.target.value})}/></label><label className="wide">Description (optional)<input maxLength={250} value={tx.description} onChange={e=>setTx({...tx,description:e.target.value})} placeholder="What was this transaction for?"/></label><div className="wide actions"><button className="primary" disabled={busy}>{busy?'Saving…':txId?'Save changes':'Add transaction'}</button>{txId&&<button type="button" disabled={busy} onClick={()=>{setTxId(null);setTx(blankTransaction());}}>Cancel</button>}</div></form></section><section className="panel"><div className="line"><h2>Transaction history</h2><button onClick={()=>downloadReport(filtered,month)} disabled={!filtered.length}>Download CSV ↓</button></div><div className="filters"><input aria-label="Search transactions" placeholder="Search category or note" value={search} onChange={e=>setSearch(e.target.value)}/><select aria-label="Filter transaction type" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All types</option><option value="income">Income</option><option value="expense">Expenses</option></select><select aria-label="Filter category" value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)}><option value="all">All categories</option>{[...new Set(monthly.map(t=>t.category))].sort().map(c=><option key={c} value={c}>{c}</option>)}</select></div><TransactionTable records={filtered} onEdit={editTransaction} onDelete={deleteTransaction} busy={busy}/></section></>}
  {page==='Budgets'&&<section className="panel"><h2>Set your monthly budget</h2><p className="muted">Choose a spending limit. FinTrack warns you at 80% and when the limit is reached.</p><form className="inline-form" onSubmit={saveBudget}><label>Budget limit (INR)<input type="number" min="0.01" max="1000000000" step="0.01" required value={limit} onChange={e=>setLimit(e.target.value)}/></label><button className="primary" disabled={busy||budgetLoading}>{busy?'Saving…':'Save budget'}</button></form>{budgetLoading?<p>Loading budget…</p>:budget?<BudgetInfo limit={budget.limit} expense={expense}/>:<p>Budget could not be loaded.</p>}</section>}
  {page==='Savings goals'&&<><section className="panel"><h2>{goalId?'Edit savings goal':'Create a savings goal'}</h2><p className="muted">Track money you have set aside manually. Goals do not change your transaction balance.</p><form className="form-grid" onSubmit={saveGoal}><label>Goal name<input required maxLength={100} value={goal.name} onChange={e=>setGoal({...goal,name:e.target.value})} placeholder="New phone, trip, emergency fund"/></label><label>Target amount (INR)<input type="number" required min="0.01" max="1000000000" step="0.01" value={goal.target} onChange={e=>setGoal({...goal,target:e.target.value})}/></label><label>Already saved (INR)<input type="number" required min="0" max={goal.target||1000000000} step="0.01" value={goal.saved} onChange={e=>setGoal({...goal,saved:e.target.value})}/></label><div className="wide actions"><button className="primary" disabled={busy}>{goalId?'Save changes':'Create goal'}</button>{goalId&&<button type="button" disabled={busy} onClick={()=>{setGoalId(null);setGoal(blankGoal());}}>Cancel</button>}</div></form></section><div className="two-col">{goals.map(g=><section className="panel" key={g._id}><div className="line"><h2>{g.name}</h2><span className="tag income">{Math.round(g.saved/g.target*100)}%</span></div><p>{money(g.saved)} of {money(g.target)}</p><Progress value={g.saved/g.target*100}/><p className="muted">{g.saved>=g.target?'Goal achieved!':`${money(g.target-g.saved)} to go`}</p><div className="actions"><button disabled={busy} onClick={()=>{setGoalId(g._id);setGoal({name:g.name,target:String(g.target),saved:String(g.saved)});}}>Edit / add savings</button><button className="danger" disabled={busy} onClick={()=>deleteGoal(g)}>Delete</button></div></section>)}</div>{!goals.length&&<p className="empty panel">No savings goals yet. Create your first goal above.</p>}</>}
  {page==='Reports'&&<><section className="panel"><div className="line"><h2>Monthly financial report</h2><button className="primary" disabled={!monthly.length} onClick={()=>downloadReport(monthly,month)}>Export CSV ↓</button></div><div className="stat-grid">{[['Income',income],['Expenses',expense],['Net balance',balance]].map(([label,val])=><div className="stat report-stat" key={label}><span className="muted">{label}</span><strong>{money(val)}</strong></div>)}</div><p className="muted">Export the selected month's transactions to open in Excel or other spreadsheet software.</p><TransactionTable records={monthly}/></section><section className="panel"><h2>Expense breakdown</h2>{chart.map(c=><div className="line breakdown" key={c.name}><span>{c.name}</span><strong>{money(c.value)}</strong></div>)}{!chart.length&&<p className="empty">No expenses for this month.</p>}</section></>}
  </>}
  <footer>FinTrack · MERN Stack Capstone Project · Financial data is manually entered.</footer></main></div>;
}

export default function App() {
  const [session,setSession]=useState(()=>({token:sessionStorage.getItem(TOKEN_KEY),user:null}));
  const [checking,setChecking]=useState(Boolean(session.token));
  function logout(){sessionStorage.removeItem(TOKEN_KEY);setSession({token:null,user:null});setChecking(false);}
  function login(token,user){sessionStorage.setItem(TOKEN_KEY,token);setSession({token,user});setChecking(false);}
  useEffect(()=>{if(!session.token||session.user)return;let active=true;api('/auth/me',{token:session.token}).then(user=>{if(active)setSession(s=>({...s,user}));}).catch(()=>{if(active)logout();}).finally(()=>{if(active)setChecking(false);});return()=>{active=false;};},[session.token,session.user]);
  if(checking)return <main className="loading-screen">Checking your session…</main>;
  return session.token&&session.user?<Workspace key={session.token} token={session.token} user={session.user} onLogout={logout}/>:<Auth onLogin={login}/>;
}
