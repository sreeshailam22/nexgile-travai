from datetime import date
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
from crud import gen_code, log_audit, add_notification, recalc_loyalty_tier

router = APIRouter(prefix="/api", tags=["Marketplace & Loyalty"])


# ================= TRAVEL MARKETPLACE =================
@router.get("/marketplace/packages")
def list_packages(
    category: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
):
    q = db.query(models.TravelPackage)
    if category and category != "All":
        q = q.filter(models.TravelPackage.category == category)
    if search:
        like = f"%{search}%"
        q = q.filter(
            (models.TravelPackage.title.ilike(like))
            | (models.TravelPackage.destination.ilike(like))
            | (models.TravelPackage.provider.ilike(like))
        )
    return q.order_by(models.TravelPackage.is_featured.desc(), models.TravelPackage.id).all()


@router.post("/marketplace/packages")
def create_package(payload: schemas.TravelPackageCreate, db: Session = Depends(get_db)):
    p = models.TravelPackage(**payload.model_dump())
    db.add(p)
    db.commit()
    db.refresh(p)
    return p


@router.get("/marketplace/bookings")
def list_bookings(status: Optional[str] = None, db: Session = Depends(get_db)):
    q = db.query(models.Booking)
    if status and status != "All":
        q = q.filter(models.Booking.status == status)
    rows = q.order_by(models.Booking.id.desc()).all()
    return [
        {
            "id": b.id, "pnr_code": b.pnr_code, "guest_id": b.guest_id,
            "guest_name": f"{b.guest.first_name} {b.guest.last_name}" if b.guest else "Walk-in Traveler",
            "package_id": b.package_id, "booking_type": b.booking_type,
            "item_title": b.item_title, "provider": b.provider, "destination": b.destination,
            "travel_date": str(b.travel_date) if b.travel_date else None,
            "travelers": b.travelers, "amount": b.amount, "tax_amount": b.tax_amount,
            "total_amount": b.total_amount, "currency": b.currency, "status": b.status,
            "refund_amount": b.refund_amount, "voucher_code": b.voucher_code, "notes": b.notes,
            "created_at": b.created_at.isoformat() if b.created_at else None,
        }
        for b in rows
    ]


@router.post("/marketplace/bookings")
def create_booking(payload: schemas.BookingCreate, db: Session = Depends(get_db)):
    sub = round(payload.amount * max(1, payload.travelers), 2)
    tax = round(sub * 0.10, 2)
    total = round(sub + tax, 2)
    b = models.Booking(
        pnr_code=gen_code("PNR", 6),
        guest_id=payload.guest_id,
        package_id=payload.package_id,
        booking_type=payload.booking_type,
        item_title=payload.item_title,
        provider=payload.provider,
        destination=payload.destination,
        travel_date=payload.travel_date or date.today(),
        return_date=payload.return_date,
        travelers=payload.travelers,
        amount=sub,
        tax_amount=tax,
        total_amount=total,
        currency=payload.currency,
        status="Confirmed",
        voucher_code=gen_code("VCH", 6),
        notes=payload.notes,
    )
    db.add(b)
    if payload.package_id:
        pkg = db.query(models.TravelPackage).filter(models.TravelPackage.id == payload.package_id).first()
        if pkg and pkg.available_slots > 0:
            pkg.available_slots = max(0, pkg.available_slots - payload.travelers)

    if payload.guest_id:
        guest = db.query(models.Guest).filter(models.Guest.id == payload.guest_id).first()
        if guest and guest.loyalty_account:
            pts = int(total * 10)
            la = guest.loyalty_account
            la.points_balance += pts
            la.lifetime_points += pts
            la.cashback_earned = round((la.cashback_earned or 0.0) + total * 0.02, 2)
            la.wallet_balance = round((la.wallet_balance or 0.0) + total * 0.02, 2)
            recalc_loyalty_tier(la)
            db.add(models.LoyaltyTransaction(
                account_id=la.id, tx_type="Earn", points=pts, amount_value=round(total * 0.02, 2),
                description=f"Marketplace booking: {payload.item_title}", reference_code=b.pnr_code,
            ))

    add_notification(db, "Travel Booking Confirmed", f"{payload.item_title} ({b.pnr_code}) — Voucher {b.voucher_code}", "Booking", "Email", "Success")
    log_audit(db, "Marketplace", "travel_agent", "CREATE_BOOKING", "Booking", b.pnr_code, f"{payload.booking_type}: {payload.item_title}")
    db.commit()
    db.refresh(b)
    return b


@router.post("/marketplace/bookings/{booking_id}/cancel")
def cancel_booking(booking_id: int, db: Session = Depends(get_db)):
    b = db.query(models.Booking).filter(models.Booking.id == booking_id).first()
    if not b:
        raise HTTPException(status_code=404, detail="Booking not found")
    b.status = "Refunded"
    b.refund_amount = round(b.total_amount * 0.90, 2)
    add_notification(db, "Booking Cancelled & Refunded", f"{b.pnr_code} cancelled; refund ${b.refund_amount:.2f} queued.", "Booking", "Email", "Warning")
    log_audit(db, "Marketplace", "travel_agent", "CANCEL_BOOKING", "Booking", b.pnr_code, f"Refund {b.refund_amount}")
    db.commit()
    db.refresh(b)
    return b


# ================= LOYALTY & SUPER APP =================
@router.get("/loyalty/accounts")
def list_loyalty_accounts(db: Session = Depends(get_db)):
    rows = db.query(models.LoyaltyAccount).order_by(models.LoyaltyAccount.points_balance.desc()).all()
    return [
        {
            "id": la.id, "guest_id": la.guest_id,
            "guest_name": f"{la.guest.first_name} {la.guest.last_name}" if la.guest else "Member",
            "guest_email": la.guest.email if la.guest else "",
            "member_number": la.member_number, "tier": la.tier,
            "points_balance": la.points_balance, "lifetime_points": la.lifetime_points,
            "wallet_balance": la.wallet_balance, "cashback_earned": la.cashback_earned,
            "referral_code": la.referral_code, "referrals_count": la.referrals_count,
            "saved_places": la.saved_places, "travel_documents": la.travel_documents,
            "recent_transactions": [
                {
                    "id": tx.id, "tx_type": tx.tx_type, "points": tx.points,
                    "amount_value": tx.amount_value, "description": tx.description,
                    "reference_code": tx.reference_code,
                    "created_at": tx.created_at.isoformat() if tx.created_at else None,
                }
                for tx in sorted(la.transactions, key=lambda x: x.id, reverse=True)[:8]
            ],
        }
        for la in rows
    ]


@router.post("/loyalty/accounts/{account_id}/transaction")
def loyalty_transaction(account_id: int, payload: schemas.LoyaltyAdjust, db: Session = Depends(get_db)):
    la = db.query(models.LoyaltyAccount).filter(models.LoyaltyAccount.id == account_id).first()
    if not la:
        raise HTTPException(status_code=404, detail="Loyalty account not found")
    pts = abs(payload.points)
    if payload.tx_type == "Redeem":
        if la.points_balance < pts:
            raise HTTPException(status_code=400, detail=f"Insufficient points balance ({la.points_balance} available)")
        la.points_balance -= pts
        credit_val = payload.amount_value or round(pts * 0.02, 2)
        la.wallet_balance = round((la.wallet_balance or 0.0) + credit_val, 2)
        signed_pts = -pts
        amount_val = credit_val
    else:
        la.points_balance += pts
        la.lifetime_points += pts
        if payload.tx_type == "Cashback":
            la.cashback_earned = round((la.cashback_earned or 0.0) + (payload.amount_value or 10.0), 2)
            la.wallet_balance = round((la.wallet_balance or 0.0) + (payload.amount_value or 10.0), 2)
        signed_pts = pts
        amount_val = payload.amount_value or round(pts * 0.01, 2)
        recalc_loyalty_tier(la)

    tx = models.LoyaltyTransaction(
        account_id=la.id, tx_type=payload.tx_type, points=signed_pts,
        amount_value=amount_val, description=payload.description or f"{payload.tx_type} points",
        reference_code=gen_code("LYL", 5),
    )
    db.add(tx)
    log_audit(db, "Loyalty", "guest", f"LOYALTY_{payload.tx_type.upper()}", "LoyaltyAccount", la.member_number, f"{signed_pts} pts")
    db.commit()
    db.refresh(la)
    return {
        "id": la.id, "points_balance": la.points_balance, "lifetime_points": la.lifetime_points,
        "tier": la.tier, "wallet_balance": la.wallet_balance, "cashback_earned": la.cashback_earned,
    }


@router.get("/offers")
def list_offers(db: Session = Depends(get_db)):
    return db.query(models.Offer).order_by(models.Offer.id.desc()).all()


@router.post("/offers")
def create_offer(payload: schemas.OfferCreate, db: Session = Depends(get_db)):
    o = models.Offer(**payload.model_dump())
    db.add(o)
    db.commit()
    db.refresh(o)
    return o


@router.get("/itineraries")
def list_itineraries(db: Session = Depends(get_db)):
    return db.query(models.Itinerary).order_by(models.Itinerary.id.desc()).all()


@router.post("/itineraries")
def create_itinerary(payload: schemas.ItineraryCreate, db: Session = Depends(get_db)):
    it = models.Itinerary(**payload.model_dump())
    db.add(it)
    db.commit()
    db.refresh(it)
    return it
