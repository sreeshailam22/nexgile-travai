from datetime import datetime, date
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
from crud import gen_code, log_audit, add_notification, serialize_reservation, recalc_loyalty_tier

router = APIRouter(prefix="/api", tags=["PMS"])


# ================= PROPERTIES =================
@router.get("/properties")
def list_properties(search: Optional[str] = None, db: Session = Depends(get_db)):
    q = db.query(models.Property)
    if search:
        like = f"%{search}%"
        q = q.filter(
            (models.Property.name.ilike(like))
            | (models.Property.city.ilike(like))
            | (models.Property.code.ilike(like))
        )
    props = q.order_by(models.Property.id).all()
    out = []
    for p in props:
        room_count = len(p.rooms)
        avail = sum(1 for r in p.rooms if r.status == "Available")
        occ = sum(1 for r in p.rooms if r.status == "Occupied")
        out.append({
            "id": p.id, "code": p.code, "name": p.name, "brand": p.brand,
            "property_type": p.property_type, "city": p.city, "country": p.country,
            "address": p.address, "star_rating": p.star_rating, "total_floors": p.total_floors,
            "currency": p.currency, "tax_rate": p.tax_rate, "timezone": p.timezone,
            "amenities": p.amenities, "status": p.status, "manager_name": p.manager_name,
            "contact_email": p.contact_email, "contact_phone": p.contact_phone,
            "room_count": room_count, "available_rooms": avail, "occupied_rooms": occ,
        })
    return out


@router.post("/properties")
def create_property(payload: schemas.PropertyCreate, db: Session = Depends(get_db)):
    if db.query(models.Property).filter(models.Property.code == payload.code).first():
        raise HTTPException(status_code=400, detail="Property code already exists")
    p = models.Property(**payload.model_dump())
    db.add(p)
    db.flush()
    log_audit(db, "Portal User", "staff", "CREATE_PROPERTY", "Property", p.id, f"Created property {p.name}")
    db.commit()
    db.refresh(p)
    return {**payload.model_dump(), "id": p.id, "room_count": 0, "available_rooms": 0, "occupied_rooms": 0}


@router.put("/properties/{property_id}")
def update_property(property_id: int, payload: schemas.PropertyUpdate, db: Session = Depends(get_db)):
    p = db.query(models.Property).filter(models.Property.id == property_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Property not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(p, k, v)
    log_audit(db, "Portal User", "staff", "UPDATE_PROPERTY", "Property", p.id, f"Updated {p.name}")
    db.commit()
    db.refresh(p)
    return p


@router.delete("/properties/{property_id}")
def delete_property(property_id: int, db: Session = Depends(get_db)):
    p = db.query(models.Property).filter(models.Property.id == property_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Property not found")
    db.delete(p)
    db.commit()
    return {"status": "deleted", "id": property_id}


# ================= ROOMS =================
@router.get("/rooms")
def list_rooms(
    property_id: Optional[int] = None,
    status: Optional[str] = None,
    room_type: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
):
    q = db.query(models.Room)
    if property_id:
        q = q.filter(models.Room.property_id == property_id)
    if status and status != "All":
        q = q.filter(models.Room.status == status)
    if room_type and room_type != "All":
        q = q.filter(models.Room.room_type == room_type)
    if search:
        like = f"%{search}%"
        q = q.filter((models.Room.room_number.ilike(like)) | (models.Room.room_type.ilike(like)))
    rooms = q.order_by(models.Room.property_id, models.Room.room_number).all()
    return [
        {
            "id": r.id, "property_id": r.property_id,
            "property_name": r.property.name if r.property else "",
            "room_number": r.room_number, "room_type": r.room_type,
            "floor": r.floor, "capacity": r.capacity, "bed_type": r.bed_type,
            "base_rate": r.base_rate, "status": r.status, "amenities": r.amenities,
            "digital_key_enabled": r.digital_key_enabled, "notes": r.notes,
        }
        for r in rooms
    ]


@router.post("/rooms")
def create_room(payload: schemas.RoomCreate, db: Session = Depends(get_db)):
    prop = db.query(models.Property).filter(models.Property.id == payload.property_id).first()
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    r = models.Room(**payload.model_dump())
    db.add(r)
    db.flush()
    log_audit(db, "Portal User", "staff", "CREATE_ROOM", "Room", r.id, f"Added room {r.room_number} at {prop.name}")
    db.commit()
    db.refresh(r)
    return {
        "id": r.id, "property_id": r.property_id, "property_name": prop.name,
        "room_number": r.room_number, "room_type": r.room_type, "floor": r.floor,
        "capacity": r.capacity, "bed_type": r.bed_type, "base_rate": r.base_rate,
        "status": r.status, "amenities": r.amenities, "digital_key_enabled": r.digital_key_enabled,
        "notes": r.notes,
    }


@router.put("/rooms/{room_id}")
def update_room(room_id: int, payload: schemas.RoomUpdate, db: Session = Depends(get_db)):
    r = db.query(models.Room).filter(models.Room.id == room_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Room not found")
    old_status = r.status
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(r, k, v)
    if payload.status and payload.status != old_status:
        log_audit(db, "Portal User", "staff", "ROOM_STATUS_CHANGE", "Room", r.id, f"Room {r.room_number}: {old_status} → {payload.status}")
        if payload.status == "Cleaning":
            db.add(models.HousekeepingTask(
                property_id=r.property_id, room_id=r.id, task_type="Turnover Cleaning",
                priority="High", status="Pending", notes="Auto-created from room status change",
            ))
    db.commit()
    db.refresh(r)
    return {
        "id": r.id, "property_id": r.property_id, "property_name": r.property.name if r.property else "",
        "room_number": r.room_number, "room_type": r.room_type, "floor": r.floor,
        "capacity": r.capacity, "bed_type": r.bed_type, "base_rate": r.base_rate,
        "status": r.status, "amenities": r.amenities, "digital_key_enabled": r.digital_key_enabled,
        "notes": r.notes,
    }


@router.delete("/rooms/{room_id}")
def delete_room(room_id: int, db: Session = Depends(get_db)):
    r = db.query(models.Room).filter(models.Room.id == room_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Room not found")
    db.delete(r)
    db.commit()
    return {"status": "deleted", "id": room_id}


# ================= GUESTS =================
@router.get("/guests")
def list_guests(search: Optional[str] = None, segment: Optional[str] = None, db: Session = Depends(get_db)):
    q = db.query(models.Guest)
    if segment and segment != "All":
        q = q.filter(models.Guest.segment == segment)
    if search:
        like = f"%{search}%"
        q = q.filter(
            (models.Guest.first_name.ilike(like))
            | (models.Guest.last_name.ilike(like))
            | (models.Guest.email.ilike(like))
        )
    guests = q.order_by(models.Guest.id.desc()).all()
    return [
        {
            "id": g.id, "first_name": g.first_name, "last_name": g.last_name,
            "full_name": f"{g.first_name} {g.last_name}", "email": g.email, "phone": g.phone,
            "nationality": g.nationality, "id_type": g.id_type, "id_number": g.id_number,
            "language_pref": g.language_pref, "vip_tier": g.vip_tier, "segment": g.segment,
            "preferences": g.preferences, "consent_marketing": g.consent_marketing,
            "total_stays": g.total_stays, "lifetime_value": g.lifetime_value,
            "churn_risk": g.churn_risk, "corporate_account_id": g.corporate_account_id,
            "loyalty_points": g.loyalty_account.points_balance if g.loyalty_account else 0,
            "loyalty_tier": g.loyalty_account.tier if g.loyalty_account else "Bronze",
            "loyalty_account_id": g.loyalty_account.id if g.loyalty_account else None,
        }
        for g in guests
    ]


@router.post("/guests")
def create_guest(payload: schemas.GuestCreate, db: Session = Depends(get_db)):
    if db.query(models.Guest).filter(models.Guest.email == payload.email.strip().lower()).first():
        raise HTTPException(status_code=400, detail="Guest with this email already exists")
    data = payload.model_dump()
    data["email"] = data["email"].strip().lower()
    g = models.Guest(**data)
    db.add(g)
    db.flush()
    # Auto-provision loyalty account
    la = models.LoyaltyAccount(
        guest_id=g.id, member_number=f"NXG-{260000 + g.id}", tier="Bronze",
        points_balance=250, lifetime_points=250, wallet_balance=0.0,
        referral_code=f"TRAV-{g.first_name.upper()[:4]}{g.id}",
    )
    db.add(la)
    db.flush()
    db.add(models.LoyaltyTransaction(
        account_id=la.id, tx_type="Earn", points=250, amount_value=2.5,
        description="Welcome enrollment bonus", reference_code=f"WELCOME-{g.id}",
    ))
    log_audit(db, "Portal User", "staff", "CREATE_GUEST", "Guest", g.id, f"Registered guest {g.first_name} {g.last_name}")
    db.commit()
    db.refresh(g)
    return {
        **data, "id": g.id, "full_name": f"{g.first_name} {g.last_name}",
        "total_stays": 0, "lifetime_value": 0.0, "churn_risk": "Low",
        "loyalty_points": 250, "loyalty_tier": "Bronze", "loyalty_account_id": la.id,
    }


@router.put("/guests/{guest_id}")
def update_guest(guest_id: int, payload: schemas.GuestUpdate, db: Session = Depends(get_db)):
    g = db.query(models.Guest).filter(models.Guest.id == guest_id).first()
    if not g:
        raise HTTPException(status_code=404, detail="Guest not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(g, k, v)
    db.commit()
    db.refresh(g)
    return g


@router.delete("/guests/{guest_id}")
def delete_guest(guest_id: int, db: Session = Depends(get_db)):
    g = db.query(models.Guest).filter(models.Guest.id == guest_id).first()
    if not g:
        raise HTTPException(status_code=404, detail="Guest not found")
    if g.reservations:
        raise HTTPException(status_code=400, detail="Cannot delete guest with active/historical reservations")
    db.delete(g)
    db.commit()
    return {"status": "deleted", "id": guest_id}


# ================= RESERVATIONS =================
@router.get("/reservations")
def list_reservations(
    status: Optional[str] = None,
    property_id: Optional[int] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
):
    q = db.query(models.Reservation)
    if status and status != "All":
        q = q.filter(models.Reservation.status == status)
    if property_id:
        q = q.filter(models.Reservation.property_id == property_id)
    rows = q.order_by(models.Reservation.id.desc()).all()
    items = [serialize_reservation(r) for r in rows]
    if search:
        s = search.lower()
        items = [
            i for i in items
            if s in i["confirmation_code"].lower()
            or s in (i["guest_name"] or "").lower()
            or s in (i["room_number"] or "").lower()
            or s in (i["property_name"] or "").lower()
        ]
    return items


@router.post("/reservations")
def create_reservation(payload: schemas.ReservationCreate, db: Session = Depends(get_db)):
    prop = db.query(models.Property).filter(models.Property.id == payload.property_id).first()
    guest = db.query(models.Guest).filter(models.Guest.id == payload.guest_id).first()
    if not prop or not guest:
        raise HTTPException(status_code=404, detail="Property or Guest not found")
    if payload.check_out_date <= payload.check_in_date:
        raise HTTPException(status_code=400, detail="Check-out date must be after check-in date")

    room = None
    if payload.room_id:
        room = db.query(models.Room).filter(models.Room.id == payload.room_id).first()
        if not room:
            raise HTTPException(status_code=404, detail="Room not found")

    nightly = payload.nightly_rate if payload.nightly_rate is not None else (room.base_rate if room else 220.0)
    nights = max(1, (payload.check_out_date - payload.check_in_date).days)
    subtotal = round(nightly * nights, 2)
    tax_amount = round(subtotal * (prop.tax_rate / 100.0), 2)
    total = round(subtotal + tax_amount, 2)

    res = models.Reservation(
        confirmation_code=gen_code("NG"),
        property_id=prop.id,
        room_id=room.id if room else None,
        guest_id=guest.id,
        channel_id=payload.channel_id,
        corporate_account_id=payload.corporate_account_id or guest.corporate_account_id,
        check_in_date=payload.check_in_date,
        check_out_date=payload.check_out_date,
        adults=payload.adults,
        children=payload.children,
        status="Confirmed",
        approval_status="Approved",
        nightly_rate=nightly,
        tax_amount=tax_amount,
        total_amount=total,
        currency=payload.currency or prop.currency,
        special_requests=payload.special_requests,
        source=payload.source,
        digital_key_code=gen_code("DK", 4),
        is_group=payload.is_group,
    )
    db.add(res)
    db.flush()

    inv = models.Invoice(
        invoice_number=gen_code("INV", 6),
        reservation_id=res.id,
        guest_id=guest.id,
        property_id=prop.id,
        subtotal=subtotal,
        tax_rate=prop.tax_rate,
        tax_amount=tax_amount,
        total_amount=total,
        paid_amount=0.0,
        currency=res.currency,
        status="Issued",
        due_date=payload.check_out_date,
    )
    db.add(inv)
    add_notification(db, "New Reservation", f"{guest.first_name} {guest.last_name} booked {prop.name} ({res.confirmation_code})", "Booking", "In-App", "Success")
    log_audit(db, "Portal User", "staff", "CREATE_RESERVATION", "Reservation", res.confirmation_code, f"Total {res.currency} {total}")
    db.commit()
    db.refresh(res)
    return serialize_reservation(res)


@router.put("/reservations/{res_id}")
def update_reservation(res_id: int, payload: schemas.ReservationUpdate, db: Session = Depends(get_db)):
    r = db.query(models.Reservation).filter(models.Reservation.id == res_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Reservation not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(r, k, v)
    nights = max(1, (r.check_out_date - r.check_in_date).days)
    sub = round(r.nightly_rate * nights, 2)
    tax_rate = r.property.tax_rate if r.property else 12.0
    r.tax_amount = round(sub * (tax_rate / 100.0), 2)
    r.total_amount = round(sub + r.tax_amount, 2)
    db.commit()
    db.refresh(r)
    return serialize_reservation(r)


@router.post("/reservations/{res_id}/check-in")
def check_in_reservation(res_id: int, db: Session = Depends(get_db)):
    r = db.query(models.Reservation).filter(models.Reservation.id == res_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Reservation not found")
    if r.status == "Cancelled":
        raise HTTPException(status_code=400, detail="Cannot check in a cancelled reservation")
    r.status = "Checked-In"
    r.checked_in_at = datetime.utcnow()
    if not r.digital_key_code:
        r.digital_key_code = gen_code("DK", 4)
    if r.room:
        r.room.status = "Occupied"
    add_notification(db, "Guest Checked In", f"{r.guest.first_name} {r.guest.last_name} checked in ({r.confirmation_code}), Key: {r.digital_key_code}", "Booking", "Push", "Info")
    log_audit(db, "Front Desk", "front_desk", "CHECK_IN", "Reservation", r.confirmation_code, f"Room {r.room.room_number if r.room else 'N/A'} set to Occupied")
    db.commit()
    db.refresh(r)
    return serialize_reservation(r)


@router.post("/reservations/{res_id}/check-out")
def check_out_reservation(res_id: int, db: Session = Depends(get_db)):
    r = db.query(models.Reservation).filter(models.Reservation.id == res_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Reservation not found")
    r.status = "Checked-Out"
    r.checked_out_at = datetime.utcnow()
    if r.room:
        r.room.status = "Cleaning"
        db.add(models.HousekeepingTask(
            property_id=r.property_id, room_id=r.room_id, task_type="Turnover Cleaning",
            priority="High", status="Pending", notes=f"Post check-out turnover ({r.confirmation_code})",
        ))
    if r.guest:
        r.guest.total_stays = (r.guest.total_stays or 0) + 1
        r.guest.lifetime_value = round((r.guest.lifetime_value or 0.0) + r.total_amount, 2)
        if r.guest.loyalty_account:
            pts = max(100, int(r.total_amount * 10))
            la = r.guest.loyalty_account
            la.points_balance += pts
            la.lifetime_points += pts
            recalc_loyalty_tier(la)
            db.add(models.LoyaltyTransaction(
                account_id=la.id, tx_type="Earn", points=pts, amount_value=round(pts * 0.01, 2),
                description=f"Stay completed ({r.confirmation_code})", reference_code=r.confirmation_code,
            ))
    add_notification(db, "Guest Checked Out", f"{r.guest.first_name} {r.guest.last_name} checked out; room sent to Housekeeping.", "Booking", "In-App", "Success")
    log_audit(db, "Front Desk", "front_desk", "CHECK_OUT", "Reservation", r.confirmation_code, "Room set to Cleaning, loyalty points awarded")
    db.commit()
    db.refresh(r)
    return serialize_reservation(r)


@router.post("/reservations/{res_id}/cancel")
def cancel_reservation(res_id: int, db: Session = Depends(get_db)):
    r = db.query(models.Reservation).filter(models.Reservation.id == res_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Reservation not found")
    r.status = "Cancelled"
    if r.room and r.room.status == "Occupied":
        r.room.status = "Available"
    log_audit(db, "Portal User", "staff", "CANCEL_RESERVATION", "Reservation", r.confirmation_code, "Cancelled reservation")
    db.commit()
    db.refresh(r)
    return serialize_reservation(r)


@router.delete("/reservations/{res_id}")
def delete_reservation(res_id: int, db: Session = Depends(get_db)):
    r = db.query(models.Reservation).filter(models.Reservation.id == res_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Reservation not found")
    db.query(models.Payment).filter(models.Payment.reservation_id == res_id).delete()
    db.query(models.Invoice).filter(models.Invoice.reservation_id == res_id).delete()
    db.delete(r)
    db.commit()
    return {"status": "deleted", "id": res_id}


# ================= INVOICES & PAYMENTS =================
@router.get("/invoices")
def list_invoices(db: Session = Depends(get_db)):
    rows = db.query(models.Invoice).order_by(models.Invoice.id.desc()).all()
    return [
        {
            "id": i.id, "invoice_number": i.invoice_number, "reservation_id": i.reservation_id,
            "confirmation_code": i.reservation.confirmation_code if i.reservation else "",
            "guest_id": i.guest_id,
            "guest_name": f"{i.guest.first_name} {i.guest.last_name}" if i.guest else "N/A",
            "property_id": i.property_id, "subtotal": i.subtotal, "tax_rate": i.tax_rate,
            "tax_amount": i.tax_amount, "total_amount": i.total_amount, "paid_amount": i.paid_amount,
            "balance_due": round(max(0.0, i.total_amount - i.paid_amount), 2),
            "currency": i.currency, "status": i.status,
            "due_date": str(i.due_date) if i.due_date else None, "notes": i.notes,
        }
        for i in rows
    ]


@router.post("/invoices")
def create_invoice(payload: schemas.InvoiceCreate, db: Session = Depends(get_db)):
    tax = round(payload.subtotal * (payload.tax_rate / 100.0), 2)
    inv = models.Invoice(
        invoice_number=gen_code("INV", 6),
        reservation_id=payload.reservation_id,
        guest_id=payload.guest_id,
        property_id=payload.property_id,
        subtotal=payload.subtotal,
        tax_rate=payload.tax_rate,
        tax_amount=tax,
        total_amount=round(payload.subtotal + tax, 2),
        paid_amount=0.0,
        currency=payload.currency,
        due_date=payload.due_date or date.today(),
        notes=payload.notes,
        status="Issued",
    )
    db.add(inv)
    db.commit()
    db.refresh(inv)
    return inv


@router.get("/payments")
def list_payments(db: Session = Depends(get_db)):
    rows = db.query(models.Payment).order_by(models.Payment.id.desc()).all()
    return [
        {
            "id": p.id, "transaction_ref": p.transaction_ref,
            "reservation_id": p.reservation_id,
            "confirmation_code": p.reservation.confirmation_code if p.reservation else "",
            "invoice_id": p.invoice_id,
            "guest_id": p.guest_id,
            "guest_name": f"{p.guest.first_name} {p.guest.last_name}" if p.guest else "Walk-in",
            "amount": p.amount, "currency": p.currency, "payment_method": p.payment_method,
            "payment_type": p.payment_type, "status": p.status, "reconciled": p.reconciled,
            "notes": p.notes, "paid_at": p.paid_at.isoformat() if p.paid_at else None,
        }
        for p in rows
    ]


@router.post("/payments")
def create_payment(payload: schemas.PaymentCreate, db: Session = Depends(get_db)):
    inv = None
    guest_id = payload.guest_id
    if payload.invoice_id:
        inv = db.query(models.Invoice).filter(models.Invoice.id == payload.invoice_id).first()
    if payload.reservation_id:
        res = db.query(models.Reservation).filter(models.Reservation.id == payload.reservation_id).first()
        if res:
            guest_id = guest_id or res.guest_id
            if not inv and res.invoices:
                inv = res.invoices[0]

    pay = models.Payment(
        transaction_ref=gen_code("PAY", 6),
        reservation_id=payload.reservation_id,
        invoice_id=inv.id if inv else None,
        guest_id=guest_id,
        amount=payload.amount,
        currency=payload.currency,
        payment_method=payload.payment_method,
        payment_type=payload.payment_type,
        status=payload.status,
        reconciled=True,
        notes=payload.notes,
        paid_at=datetime.utcnow(),
    )
    db.add(pay)
    if inv and payload.payment_type != "Refund":
        inv.paid_amount = round((inv.paid_amount or 0.0) + payload.amount, 2)
        inv.status = "Paid" if inv.paid_amount >= inv.total_amount else "Partial"
    elif inv and payload.payment_type == "Refund":
        inv.paid_amount = max(0.0, round((inv.paid_amount or 0.0) - payload.amount, 2))
        inv.status = "Refunded"
    add_notification(db, "Payment Recorded", f"{payload.payment_type} of {payload.currency} {payload.amount:.2f} via {payload.payment_method}", "Payment", "In-App", "Success")
    log_audit(db, "Finance", "finance", "RECORD_PAYMENT", "Payment", pay.transaction_ref, f"{payload.currency} {payload.amount} ({payload.payment_method})")
    db.commit()
    db.refresh(pay)
    return pay


# ================= HOUSEKEEPING =================
@router.get("/housekeeping")
def list_housekeeping(status: Optional[str] = None, db: Session = Depends(get_db)):
    q = db.query(models.HousekeepingTask)
    if status and status != "All":
        q = q.filter(models.HousekeepingTask.status == status)
    rows = q.order_by(models.HousekeepingTask.id.desc()).all()
    return [
        {
            "id": t.id, "property_id": t.property_id,
            "property_name": t.property.name if t.property else "",
            "room_id": t.room_id, "room_number": t.room.room_number if t.room else "",
            "room_type": t.room.room_type if t.room else "",
            "task_type": t.task_type, "assigned_to": t.assigned_to,
            "priority": t.priority, "status": t.status, "notes": t.notes,
            "scheduled_for": t.scheduled_for.isoformat() if t.scheduled_for else None,
            "completed_at": t.completed_at.isoformat() if t.completed_at else None,
        }
        for t in rows
    ]


@router.post("/housekeeping")
def create_housekeeping(payload: schemas.HousekeepingCreate, db: Session = Depends(get_db)):
    room = db.query(models.Room).filter(models.Room.id == payload.room_id).first()
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    t = models.HousekeepingTask(**payload.model_dump())
    db.add(t)
    if payload.status in ("Pending", "In Progress") and room.status == "Available":
        room.status = "Cleaning"
    log_audit(db, "Housekeeping", "housekeeping", "CREATE_TASK", "HousekeepingTask", room.room_number, payload.task_type)
    db.commit()
    db.refresh(t)
    return t


@router.put("/housekeeping/{task_id}")
def update_housekeeping(task_id: int, payload: schemas.HousekeepingUpdate, db: Session = Depends(get_db)):
    t = db.query(models.HousekeepingTask).filter(models.HousekeepingTask.id == task_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Task not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(t, k, v)
    if payload.status in ("Completed", "Inspected"):
        t.completed_at = datetime.utcnow()
        if t.room and t.room.status == "Cleaning":
            t.room.status = "Available"
    db.commit()
    db.refresh(t)
    return t


@router.delete("/housekeeping/{task_id}")
def delete_housekeeping(task_id: int, db: Session = Depends(get_db)):
    t = db.query(models.HousekeepingTask).filter(models.HousekeepingTask.id == task_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Task not found")
    db.delete(t)
    db.commit()
    return {"status": "deleted", "id": task_id}


# ================= MAINTENANCE =================
@router.get("/maintenance")
def list_maintenance(status: Optional[str] = None, db: Session = Depends(get_db)):
    q = db.query(models.MaintenanceRequest)
    if status and status != "All":
        q = q.filter(models.MaintenanceRequest.status == status)
    rows = q.order_by(models.MaintenanceRequest.id.desc()).all()
    return [
        {
            "id": m.id, "property_id": m.property_id,
            "property_name": m.property.name if m.property else "",
            "room_id": m.room_id,
            "room_number": m.room.room_number if m.room else "Common Area",
            "title": m.title, "category": m.category, "description": m.description,
            "priority": m.priority, "status": m.status, "assigned_to": m.assigned_to,
            "estimated_cost": m.estimated_cost, "out_of_order": m.out_of_order,
            "created_at": m.created_at.isoformat() if m.created_at else None,
            "resolved_at": m.resolved_at.isoformat() if m.resolved_at else None,
        }
        for m in rows
    ]


@router.post("/maintenance")
def create_maintenance(payload: schemas.MaintenanceCreate, db: Session = Depends(get_db)):
    m = models.MaintenanceRequest(**payload.model_dump())
    db.add(m)
    if payload.room_id and payload.out_of_order:
        room = db.query(models.Room).filter(models.Room.id == payload.room_id).first()
        if room:
            room.status = "Maintenance"
    add_notification(db, "Maintenance Request", f"{payload.title} ({payload.priority})", "Service", "In-App", "Warning" if payload.priority in ("High", "Urgent") else "Info")
    log_audit(db, "Maintenance", "housekeeping", "CREATE_MAINTENANCE", "MaintenanceRequest", payload.title, payload.category)
    db.commit()
    db.refresh(m)
    return m


@router.put("/maintenance/{req_id}")
def update_maintenance(req_id: int, payload: schemas.MaintenanceUpdate, db: Session = Depends(get_db)):
    m = db.query(models.MaintenanceRequest).filter(models.MaintenanceRequest.id == req_id).first()
    if not m:
        raise HTTPException(status_code=404, detail="Maintenance request not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(m, k, v)
    if payload.status in ("Resolved", "Closed"):
        m.resolved_at = datetime.utcnow()
        if m.room and m.room.status == "Maintenance":
            m.room.status = "Available"
    db.commit()
    db.refresh(m)
    return m


@router.delete("/maintenance/{req_id}")
def delete_maintenance(req_id: int, db: Session = Depends(get_db)):
    m = db.query(models.MaintenanceRequest).filter(models.MaintenanceRequest.id == req_id).first()
    if not m:
        raise HTTPException(status_code=404, detail="Maintenance request not found")
    db.delete(m)
    db.commit()
    return {"status": "deleted", "id": req_id}
