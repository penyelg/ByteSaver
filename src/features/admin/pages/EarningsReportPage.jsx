import React, { useEffect, useState } from 'react';
import { Activity, CircleDollarSign, Receipt } from 'lucide-react';
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { getEarningsReport } from '../services/adminService';
import ListingSpecDropdown from '../../listings/components/ListingSpecDropdown';
import { exportEarningsPdf, exportEarningsXlsx } from '../utils/earningsReportExport';
import '../styles/EarningsReportPage.css';

const money = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 0 });
const exactMoney = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 2 });
const dayLabel = new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', month: 'short', day: 'numeric' });
const monthLabel = new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', month: 'short', year: '2-digit' });
const dateFromKey = (date) => new Date(`${date}T12:00:00+08:00`);

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return <div className="earnings-tooltip"><span>{label}</span>
    <strong>{exactMoney.format(Number(payload.find((item) => item.dataKey === 'amount')?.value) || 0)}</strong>
    <small>{Number(payload.find((item) => item.dataKey === 'paid_reservations')?.value) || 0} paid reservations</small>
  </div>;
}

export default function EarningsReportPage() {
  const [days, setDays] = useState(30);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  function exportReport(event) {
    if (event.target.value === 'xlsx') exportEarningsXlsx({ report, days });
    if (event.target.value === 'pdf') exportEarningsPdf({ report, days });
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getEarningsReport(days).then(({ data, error: requestError }) => {
      if (!active) return;
      if (requestError) throw requestError;
      setReport(data);
      setLoading(false);
    }).catch((failure) => {
      if (!active) return;
      setError(failure.message || 'Unable to load earnings report.');
      setReport(null);
      setLoading(false);
    });
    return () => { active = false; };
  }, [days]);

  const daily = report?.daily || [];
  const chartData = days === 365 ? Object.values(daily.reduce((months, item) => {
    const month = item.date.slice(0, 7);
    months[month] ||= { date: `${month}-01`, amount: 0, paid_reservations: 0 };
    months[month].amount += Number(item.amount) || 0;
    months[month].paid_reservations += Number(item.paid_reservations) || 0;
    return months;
  }, {})) : daily;
  const labelFor = (date) => (days === 365 ? monthLabel : dayLabel).format(dateFromKey(date));
  const total = Number(report?.total) || 0;
  const paidReservations = Number(report?.paid_reservations) || 0;
  const average = paidReservations ? total / paidReservations : 0;

  return <section className="earnings-report" aria-labelledby="earnings-report-title" aria-busy={loading}>
    <div className="earnings-report-heading">
      <div><h2 id="earnings-report-title">Reservation fee earnings</h2><p>Confirmed reservation fees received by ByteSaver. Item prices are paid directly to sellers.</p></div>
      <div className="earnings-report-actions">
        <label className="earnings-range">Reporting period
          <ListingSpecDropdown name="reporting-period" value={days} placeholder="Choose reporting period" options={[
            { value: 7, label: 'Last 7 days' }, { value: 30, label: 'Last 30 days' },
            { value: 90, label: 'Last 90 days' }, { value: 365, label: 'Last 12 months' },
          ]} onChange={(event) => setDays(Number(event.target.value))} />
        </label>
        <label className="earnings-export">Export report
          <ListingSpecDropdown name="earnings-export-format" placeholder="Choose file type" disabled={loading || !report} options={[
            { value: 'xlsx', label: 'Excel workbook (.xlsx)' },
            { value: 'pdf', label: 'PDF document (.pdf)' },
          ]} onChange={exportReport} />
        </label>
      </div>
    </div>
    {error ? <div className="earnings-report-error" role="alert">{error}</div> : <>
      <div className="earnings-stats">
        <article><span className="earnings-stat-icon"><CircleDollarSign size={18} aria-hidden="true" /></span><div><small>Total fees received</small><strong>{loading ? 'Loading…' : exactMoney.format(total)}</strong></div></article>
        <article><span className="earnings-stat-icon"><Receipt size={18} aria-hidden="true" /></span><div><small>Paid reservations</small><strong>{loading ? 'Loading…' : new Intl.NumberFormat('en-PH').format(paidReservations)}</strong></div></article>
        <article><span className="earnings-stat-icon"><Activity size={18} aria-hidden="true" /></span><div><small>Average fee</small><strong>{loading ? 'Loading…' : exactMoney.format(average)}</strong></div></article>
      </div>
      <section className="earnings-chart" aria-label={`Daily fees and paid reservations in the last ${days} days`}>
        <div className="earnings-chart-heading"><div><h3>Fees and reservations</h3><p>Track revenue alongside the number of successful reservations</p></div><span className="earnings-chart-period">{days === 365 ? 'MONTHLY' : 'DAILY'}</span></div>
        <div className="earnings-legend" aria-hidden="true"><span><i className="earnings-legend-fees" />Fees received</span><span><i className="earnings-legend-reservations" />Paid reservations</span></div>
        {loading ? <p className="earnings-report-message" role="status">Loading report…</p> : chartData.some((item) => Number(item.amount) > 0 || Number(item.paid_reservations) > 0) ? <div className="earnings-chart-canvas">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 12, right: 10, left: 2, bottom: 4 }}>
              <defs><linearGradient id="earningsFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#69e89a" stopOpacity={0.25} /><stop offset="95%" stopColor="#69e89a" stopOpacity={0.01} /></linearGradient></defs>
              <CartesianGrid vertical={false} stroke="#293a31" strokeDasharray="3 5" />
              <XAxis dataKey="date" tickFormatter={labelFor} tick={{ fill: '#9bb2a4', fontSize: 11 }} tickLine={false} axisLine={false} minTickGap={days === 365 ? 22 : 34} dy={10} />
              <YAxis yAxisId="fees" tickFormatter={(value) => `₱${Number(value).toLocaleString('en-PH')}`} tick={{ fill: '#9bb2a4', fontSize: 11 }} tickLine={false} axisLine={false} width={66} />
              <YAxis yAxisId="reservations" orientation="right" allowDecimals={false} tick={{ fill: '#9bb2a4', fontSize: 11 }} tickLine={false} axisLine={false} width={28} />
              <Tooltip content={<ChartTooltip />} labelFormatter={labelFor} cursor={{ stroke: '#91aa9a', strokeDasharray: '4 4' }} />
              <Area yAxisId="fees" type="monotone" dataKey="amount" stroke="#72e7a0" strokeWidth={2.5} fill="url(#earningsFill)" activeDot={{ r: 5, stroke: '#102018', strokeWidth: 2 }} isAnimationActive={false} />
              <Line yAxisId="reservations" type="monotone" dataKey="paid_reservations" stroke="#b7a0ff" strokeWidth={2} strokeDasharray="5 5" dot={false} activeDot={{ r: 5, fill: '#c9b9ff', stroke: '#171322', strokeWidth: 2 }} isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div> : <p className="earnings-report-message">No confirmed reservation fees in this period yet.</p>}
        <p className="earnings-chart-footnote">Daily totals use Manila time. The 12 month view groups results by month.</p>
      </section>
      <p className="earnings-report-note">Earnings include reservation fees after payment confirmation. Pending, failed, expired, or under-review payments are excluded.</p>
    </>}
  </section>;
}
