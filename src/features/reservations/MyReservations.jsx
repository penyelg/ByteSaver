import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Clock3, MessageSquare, Phone, RefreshCw } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { MobileBrand } from '../../components/mobile/MobileNavigation';
import ShopDialog from '../../components/mobile/ShopDialog';
import LoadingIndicator from '../../components/LoadingIndicator';
import SellerIdentity from '../marketplace/components/SellerIdentity';
import { peso, reservationDate, reservationRequest } from './reservationService';
import { sellerPayout } from './pricing';
import '../marketplace/styles/ListingDetailsPage.css';
import './MyReservations.css';

const labels = {
  pending: 'Awaiting payment confirmation',
  reserved: 'Reserved',
  sold: 'Completed by both parties',
  expired: 'Expired',
  failed: 'Checkout failed',
  payment_review: 'Payment needs review',
};
const RESERVATIONS_PER_PAGE = 6;

export default function MyReservations({ onBack }) {
  const [records, setRecords] = useState(null);
  const [totalReservations, setTotalReservations] = useState(0);
  const [hasActiveReservations, setHasActiveReservations] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmRecord, setConfirmRecord] = useState(null);
  const [view, setView] = useState('buying');
  const [page, setPage] = useState(1);
  const requestSequence = useRef(0);
  const [params] = useSearchParams();
  const selectedId = params.get('reservation');
  const pageCount = Math.max(1, Math.ceil(totalReservations / RESERVATIONS_PER_PAGE));
  const currentPage = Math.min(page, pageCount);
  const visibleRecords = records;

  useEffect(() => { setPage(1); }, [view, selectedId]);
  useEffect(() => { if (page > pageCount) setPage(pageCount); }, [page, pageCount]);

  const refresh = useCallback(async (bypassCache = false) => {
    const requestId = ++requestSequence.current;
    setBusy(true);
    setError('');
    try {
      const data = await reservationRequest('list', {
        page,
        page_size: RESERVATIONS_PER_PAGE,
        is_seller: view === 'selling',
        selected_id: selectedId,
      }, { bypassCache });
      if (requestId !== requestSequence.current) return;
      setRecords(data.reservations || []);
      setTotalReservations(Number(data.total) || 0);
      setHasActiveReservations(Boolean(data.has_active));
    } catch (failure) {
      if (requestId !== requestSequence.current) return;
      setRecords(null);
      setTotalReservations(0);
      setHasActiveReservations(false);
      setError(failure.message);
    } finally {
      if (requestId === requestSequence.current) setBusy(false);
    }
  }, [page, selectedId, view]);

  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => {
    if (!hasActiveReservations) return;
    const timer = window.setTimeout(refresh, 8000);
    return () => window.clearTimeout(timer);
  }, [hasActiveReservations, refresh]);

  async function markSold() {
    if (!confirmRecord) return;
    setBusy(true);
    try {
      await reservationRequest('sold', { id: confirmRecord.id });
      setConfirmRecord(null);
      await refresh();
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  }

  return (
    <main className="details-page reservations-page">
      <MobileBrand />
      <button className="back-button reservation-back-button" type="button" onClick={onBack}><ArrowLeft aria-hidden="true" /> Back to marketplace</button>
      <div className="reservations-heading">
        <div><h1>Reservations</h1></div>
        <button type="button" aria-label="Refresh reservations" disabled={busy} onClick={() => refresh(true)}><RefreshCw aria-hidden="true" /></button>
      </div>
      <div className="reservation-views" role="group" aria-label="Reservation type">
        <button type="button" aria-pressed={view === 'buying'} onClick={() => { setView('buying'); setPage(1); }}>Buying</button>
        <button type="button" aria-pressed={view === 'selling'} onClick={() => { setView('selling'); setPage(1); }}>Selling</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {!records && !error && (
        <div className="reservations-loading" role="status" aria-live="polite">
          <LoadingIndicator />
          <span>Loading reservations…</span>
        </div>
      )}
      {visibleRecords?.length === 0 && <p className="reservations-empty">{view === 'buying' ? 'You haven’t reserved any items yet.' : 'No one has reserved one of your listings yet.'}</p>}
      {visibleRecords?.map((record) => (
        <section className="details-section reservation-card" key={record.id}>
          <div className="shop-reservation-title"><h2>{record.item_name || 'Hardware listing'}</h2><span className="reservation-status" data-status={record.status}>{labels[record.status] || record.status}</span></div>
          <strong className="shop-reservation-price">{peso.format(sellerPayout(record.item_price))} to seller</strong>
          {(!record.is_seller || record.buyer_name) && <div className="reservation-seller"><span className="reservation-seller-label">{record.is_seller ? 'Buyer' : 'Seller'}</span><SellerIdentity name={record.is_seller ? record.buyer_name : record.seller_name} avatarUrl={record.is_seller ? record.buyer_avatar_url : record.seller_avatar_url} compact /></div>}
          {['pending', 'reserved'].includes(record.status) && <p className="shop-reservation-expiry"><Clock3 aria-hidden="true" /> Ends {reservationDate.format(new Date(record.expires_at))} (Philippine time)</p>}
          <dl className="reservation-amounts">
            <div><dt>Reservation fee paid to ByteSaver (5%)</dt><dd>{peso.format(record.fee)}</dd></div>
            <div><dt>Remaining amount to seller (95%)</dt><dd>{peso.format(sellerPayout(record.item_price))}</dd></div>
            <div><dt>Full listed price (100%)</dt><dd>{peso.format(record.item_price)}</dd></div>
          </dl>
          {record.checkout_url && <a className="reservation-resume-checkout" href={record.checkout_url}>Resume checkout <span aria-hidden="true">→</span></a>}
          {!record.is_seller && ['reserved', 'sold'].includes(record.status) && (
            <Link className="reservation-payment-link" to={`/reservations/payment?reservation=${record.id}`}>Payment details</Link>
          )}
          {record.seller_phone && Date.parse(record.expires_at) > Date.now() && (
            <div className="reservation-contact">
              <a href={'tel:' + record.seller_phone}><Phone aria-hidden="true" /> Call Seller</a>
              <a href={'sms:' + record.seller_phone}><MessageSquare aria-hidden="true" /> Text Seller</a>
            </div>
          )}
          {record.status === 'reserved' && !record.is_seller && (
            <div className="shop-handover shop-handover--approval">
              <div className="shop-handover-copy">
                <strong>Confirm transaction</strong>
                <p>Confirm after you’ve received the item and completed payment with the seller.</p>
              </div>
              <div className="shop-handover-approvals" aria-label="Transaction confirmations">
                <div><span>Seller</span><span data-approved={record.seller_approved}>{record.seller_approved ? 'Confirmed' : 'Waiting'}</span></div>
                <div><span>You</span><span data-approved={record.buyer_approved}>{record.buyer_approved ? 'Confirmed' : 'Waiting'}</span></div>
              </div>
              {record.buyer_approved
                ? <p className="shop-handover-waiting">Your confirmation is saved. Waiting for the seller.</p>
                : <button className="details-add-cart" type="button" disabled={busy} onClick={() => setConfirmRecord(record)}>Confirm transaction</button>}
            </div>
          )}
          {record.status === 'reserved' && record.is_seller && (
            <div className="shop-handover shop-handover--approval">
              <div className="shop-handover-copy">
                <strong>Confirm transaction</strong>
                <p>Confirm after receiving payment and handing over the item.</p>
              </div>
              <div className="shop-handover-approvals" aria-label="Transaction confirmations">
                <div><span>Buyer</span><span data-approved={record.buyer_approved}>{record.buyer_approved ? 'Confirmed' : 'Waiting'}</span></div>
                <div><span>You</span><span data-approved={record.seller_approved}>{record.seller_approved ? 'Confirmed' : 'Waiting'}</span></div>
              </div>
              {record.seller_approved
                ? <p className="shop-handover-waiting">Your confirmation is saved. Waiting for the buyer.</p>
                : <button className="details-add-cart" type="button" disabled={busy} onClick={() => setConfirmRecord(record)}>Confirm transaction</button>}
            </div>
          )}
        </section>
      ))}
      {totalReservations > RESERVATIONS_PER_PAGE && (
        <nav className="reservation-pagination" aria-label={`${view === 'buying' ? 'Buying' : 'Selling'} reservations pages`}>
          <span>Showing {(currentPage - 1) * RESERVATIONS_PER_PAGE + 1}–{Math.min(currentPage * RESERVATIONS_PER_PAGE, totalReservations)} of {totalReservations}</span>
          <div>
            <button type="button" disabled={currentPage === 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</button>
            <span aria-live="polite">Page {currentPage} of {pageCount}</span>
            <button type="button" disabled={currentPage === pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))}>Next</button>
          </div>
        </nav>
      )}
      {confirmRecord && (
        <ShopDialog title="Confirm transaction?" onClose={() => { if (!busy) setConfirmRecord(null); }} className="shop-confirm-dialog">
          <p className="shop-confirm-message">Confirm that payment and item handover are complete. The transaction will be marked sold after both buyer and seller confirm.</p>
          <div className="shop-confirm-actions">
            <button className="shop-secondary" type="button" disabled={busy} onClick={() => setConfirmRecord(null)}>Cancel</button>
            <button className="shop-primary" type="button" disabled={busy} onClick={markSold}>{busy ? 'Confirming…' : 'Confirm transaction'}</button>
          </div>
        </ShopDialog>
      )}
    </main>
  );
}
