import React, { useEffect, useState } from 'react';
import { BadgeCheck, CircleDollarSign, Receipt, ShoppingBag } from 'lucide-react';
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

function ReservationChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return <div className="earnings-tooltip"><span>{label}</span>
    <strong>{exactMoney.format(Number(payload.find((item) => item.dataKey === 'amount')?.value) || 0)}</strong>
    <small>{Number(payload.find((item) => item.dataKey === 'paid_reservations')?.value) || 0} paid reservations</small>
  </div>;
}

function CompletedChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return <div className="earnings-tooltip"><span>{label}</span>
    <strong>{Number(payload.find((item) => item.dataKey === 'completed_transactions')?.value) || 0} completed transactions</strong>
    <small>Completed item value: {exactMoney.format(Number(payload.find((item) => item.dataKey === 'completed_item_value')?.value) || 0)}</small>
  </div>;
}

export default function EarningsReportPage() {
  const [days, setDays] = useState(7);
  const [completedDays, setCompletedDays] = useState(7);
  const [report, setReport] = useState(null);
  const [completedReport, setCompletedReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [completedLoading, setCompletedLoading] = useState(true);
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

  useEffect(() => {
    let active = true;
    setCompletedLoading(true);
    getEarningsReport(completedDays).then(({ data, error: requestError }) => {
      if (!active) return;
      if (requestError) throw requestError;
      setCompletedReport(data);
      setCompletedLoading(false);
    }).catch(() => {
      if (!active) return;
      setCompletedReport(null);
      setCompletedLoading(false);
    });
    return () => { active = false; };
  }, [completedDays]);

  const daily = report?.daily || [];
  const chartData = days === 365 ? Object.values(daily.reduce((months, item) => {
    const month = item.date.slice(0, 7);
    months[month] ||= { date: `${month}-01`, amount: 0, paid_reservations: 0, completed_transactions: 0, completed_item_value: 0 };
    months[month].amount += Number(item.amount) || 0;
    months[month].paid_reservations += Number(item.paid_reservations) || 0;
    months[month].completed_transactions += Number(item.completed_transactions) || 0;
    months[month].completed_item_value += Number(item.completed_item_value) || 0;
    return months;
  }, {})) : daily;
  const completedDaily = completedReport?.daily || [];
  const completedChartData = completedDays === 365 ? Object.values(completedDaily.reduce((months, item) => {
    const month = item.date.slice(0, 7);
    months[month] ||= { date: `${month}-01`, completed_transactions: 0, completed_item_value: 0 };
    months[month].completed_transactions += Number(item.completed_transactions) || 0;
    months[month].completed_item_value += Number(item.completed_item_value) || 0;
    return months;
  }, {})) : completedDaily;
  const reportHasCompletedAnalytics = daily.some((item) => Object.hasOwn(item, 'completed_transactions') && Object.hasOwn(item, 'completed_item_value'));
  const hasCompletedAnalytics = completedDaily.some((item) => Object.hasOwn(item, 'completed_transactions') && Object.hasOwn(item, 'completed_item_value'));
  const labelFor = (date) => (days === 365 ? monthLabel : dayLabel).format(dateFromKey(date));
  const completedLabelFor = (date) => (completedDays === 365 ? monthLabel : dayLabel).format(dateFromKey(date));
  const total = Number(report?.total) || 0;
  const paidReservations = Number(report?.paid_reservations) || 0;
  const completedTransactions = Number(report?.completed_transactions) || 0;
  const completedItemValue = Number(report?.completed_item_value) || 0;

  return <section className="earnings-report" aria-labelledby="earnings-report-title" aria-busy={loading}>
    <div className="earnings-report-heading">
      <div><h2 id="earnings-report-title">Reservation fee earnings</h2></div>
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
        <article><span className="earnings-stat-icon"><BadgeCheck size={18} aria-hidden="true" /></span><div><small>Completed transactions</small><strong>{loading ? 'Loading…' : reportHasCompletedAnalytics ? new Intl.NumberFormat('en-PH').format(completedTransactions) : '—'}</strong></div></article>
        <article><span className="earnings-stat-icon"><ShoppingBag size={18} aria-hidden="true" /></span><div><small>Completed item value</small><strong>{loading ? 'Loading…' : reportHasCompletedAnalytics ? exactMoney.format(completedItemValue) : '—'}</strong></div></article>
      </div>
      <section className="earnings-chart" aria-label={`Daily fees and paid reservations in the last ${days} days`}>
        <div className="earnings-chart-heading"><h3>Fees and paid reservations</h3><span className="earnings-chart-period">{days === 365 ? 'MONTHLY' : 'DAILY'}</span></div>
        <div className="earnings-legend" aria-hidden="true"><span><i className="earnings-legend-fees" />Fees received</span><span><i className="earnings-legend-reservations" />Paid reservations</span></div>
        {loading ? <p className="earnings-report-message" role="status">Loading report…</p> : chartData.some((item) => Number(item.amount) > 0 || Number(item.paid_reservations) > 0) ? <div className="earnings-chart-canvas">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 12, right: 10, left: 2, bottom: 4 }}>
              <defs><linearGradient id="earningsFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#69e89a" stopOpacity={0.25} /><stop offset="95%" stopColor="#69e89a" stopOpacity={0.01} /></linearGradient></defs>
              <CartesianGrid vertical={false} stroke="#293a31" strokeDasharray="3 5" />
              <XAxis dataKey="date" tickFormatter={labelFor} tick={{ fill: '#9bb2a4', fontSize: 11 }} tickLine={false} axisLine={false} minTickGap={days === 365 ? 22 : 34} dy={10} />
              <YAxis yAxisId="fees" tickFormatter={(value) => `₱${Number(value).toLocaleString('en-PH')}`} tick={{ fill: '#9bb2a4', fontSize: 11 }} tickLine={false} axisLine={false} width={66} />
              <YAxis yAxisId="reservations" orientation="right" allowDecimals={false} tick={{ fill: '#9bb2a4', fontSize: 11 }} tickLine={false} axisLine={false} width={28} />
              <Tooltip content={<ReservationChartTooltip />} labelFormatter={labelFor} cursor={{ stroke: '#91aa9a', strokeDasharray: '4 4' }} />
              <Area yAxisId="fees" type="monotone" dataKey="amount" stroke="#72e7a0" strokeWidth={2.5} fill="url(#earningsFill)" activeDot={{ r: 5, stroke: '#102018', strokeWidth: 2 }} isAnimationActive={false} />
              <Line yAxisId="reservations" type="monotone" dataKey="paid_reservations" stroke="#b7a0ff" strokeWidth={2} strokeDasharray="5 5" dot={false} activeDot={{ r: 5, fill: '#c9b9ff', stroke: '#171322', strokeWidth: 2 }} isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div> : <p className="earnings-report-message">No confirmed reservation fees in this period yet.</p>}
        <p className="earnings-chart-footnote">Daily totals use Manila time. The 12 month view groups results by month.</p>
      </section>
      <section className="earnings-chart earnings-chart-completed" aria-label={`Successful transactions in the last ${completedDays} days`}>
        <div className="earnings-chart-heading"><h3>Successful transactions</h3>
          <label className="earnings-range earnings-chart-range">Reporting period
            <ListingSpecDropdown name="successful-transactions-period" value={completedDays} placeholder="Choose reporting period" options={[
              { value: 7, label: 'Last 7 days' }, { value: 30, label: 'Last 30 days' },
              { value: 90, label: 'Last 90 days' }, { value: 365, label: 'Last 12 months' },
            ]} onChange={(event) => setCompletedDays(Number(event.target.value))} />
          </label>
        </div>
        <div className="earnings-legend" aria-hidden="true"><span><i className="earnings-legend-transactions" />Completed transactions</span><span><i className="earnings-legend-item-value" />Completed item value</span></div>
        {completedLoading ? <p className="earnings-report-message" role="status">Loading transaction report…</p> : !hasCompletedAnalytics ? <p className="earnings-report-message">Transaction analytics aren’t available yet.</p> : completedChartData.some((item) => Number(item.completed_transactions) > 0 || Number(item.completed_item_value) > 0) ? <div className="earnings-chart-canvas">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={completedChartData} margin={{ top: 12, right: 10, left: 2, bottom: 4 }}>
              <defs><linearGradient id="completedValueFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#69e89a" stopOpacity={0.25} /><stop offset="95%" stopColor="#69e89a" stopOpacity={0.01} /></linearGradient></defs>
              <CartesianGrid vertical={false} stroke="#293a31" strokeDasharray="3 5" />
              <XAxis dataKey="date" tickFormatter={completedLabelFor} tick={{ fill: '#9bb2a4', fontSize: 11 }} tickLine={false} axisLine={false} minTickGap={completedDays === 365 ? 22 : 34} dy={10} />
              <YAxis yAxisId="transactions" allowDecimals={false} tick={{ fill: '#9bb2a4', fontSize: 11 }} tickLine={false} axisLine={false} width={36} />
              <YAxis yAxisId="item-value" orientation="right" tickFormatter={(value) => money.format(Number(value))} tick={{ fill: '#9bb2a4', fontSize: 11 }} tickLine={false} axisLine={false} width={66} />
              <Tooltip content={<CompletedChartTooltip />} labelFormatter={completedLabelFor} cursor={{ stroke: '#91aa9a', strokeDasharray: '4 4' }} />
              <Area yAxisId="item-value" type="monotone" dataKey="completed_item_value" stroke="#72e7a0" strokeWidth={2.5} fill="url(#completedValueFill)" activeDot={{ r: 5, stroke: '#102018', strokeWidth: 2 }} isAnimationActive={false} />
              <Line yAxisId="transactions" type="monotone" dataKey="completed_transactions" stroke="#f0bf68" strokeWidth={2} strokeDasharray="5 5" dot={false} activeDot={{ r: 5, fill: '#f0bf68', stroke: '#2c2111', strokeWidth: 2 }} isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div> : <p className="earnings-report-message">No successful transactions in this period yet.</p>}
        <p className="earnings-chart-footnote">A transaction is complete after both buyer and seller confirm. Item value is the recorded listing price, paid directly to the seller.</p>
      </section>
      <p className="earnings-report-note">Completed transactions are counted when both buyer and seller confirm the sale. Completed item value is the recorded listing price; the buyer pays the seller directly. Reservation fee earnings are reported separately. Pending, failed, expired, and under-review payments are excluded from fee totals.</p>
    </>}
  </section>;
}
