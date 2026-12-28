from datetime import date, datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
from crud import concierge_ai_reply, log_audit, add_notification

router = APIRouter(prefix="/api", tags=["Enterprise & Concierge"])


# ================= CORPORATE ACCOUNTS =================
@router.get("/corporate/accounts")
def list_corporate_accounts(db: Session = Depends(get_db)):
    return db.query(models.CorporateAccount).order_by(models.CorporateAccount.id).all()


@router.post("/corporate/accounts")
def create_corporate_account(payload: schemas.CorporateAccountCreate, db: Session = Depends(get_db)):
    ca = models.CorporateAccount(**payload.model_dump())
    db.add(ca)
    db.commit()
    db.refresh(ca)
    return ca


# ================= EXPENSES =================
@router.get("/expenses")
def list_expenses(status: Optional[str] = None, db: Session = Depends(get_db)):
    q = db.query(models.Expense)
    if status and status != "All":
        q = q.filter(models.Expense.status == status)
    rows = q.order_by(models.Expense.id.desc()).all()
    return [
        {
            "id": e.id, "corporate_account_id": e.corporate_account_id,
            "company_name": e.corporate_account.company_name if e.corporate_account else "General",
            "employee_name": e.employee_name, "category": e.category, "vendor": e.vendor,
            "description": e.description, "amount": e.amount, "vat_amount": e.vat_amount,
            "currency": e.currency, "expense_date": str(e.expense_date) if e.expense_date else None,
            "receipt_ref": e.receipt_ref, "payment_card": e.payment_card,
            "policy_check": e.policy_check, "reconciled": e.reconciled, "status": e.status,
        }
        for e in rows
    ]


@router.post("/expenses")
def create_expense(payload: schemas.ExpenseCreate, db: Session = Depends(get_db)):
    policy = "Compliant"
    if payload.corporate_account_id:
        ca = db.query(models.CorporateAccount).filter(models.CorporateAccount.id == payload.corporate_account_id).first()
        if ca:
            if payload.amount > ca.approval_required_above:
                policy = "Warning"
            if payload.category == "Lodging" and payload.amount > ca.policy_max_nightly * 4:
                policy = "Exception"
    vat = payload.vat_amount if payload.vat_amount > 0 else round(payload.amount * 0.10, 2)
    e = models.Expense(
        **{**payload.model_dump(), "vat_amount": vat, "expense_date": payload.expense_date or date.today()},
        policy_check=policy, status="Pending",
    )
    db.add(e)
    db.commit()
    db.refresh(e)
    return e


@router.put("/expenses/{expense_id}")
def update_expense(expense_id: int, payload: schemas.ExpenseUpdate, db: Session = Depends(get_db)):
    e = db.query(models.Expense).filter(models.Expense.id == expense_id).first()
    if not e:
        raise HTTPException(status_code=404, detail="Expense not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(e, k, v)
    if payload.status == "Approved" and e.corporate_account:
        e.corporate_account.spent_amount = round((e.corporate_account.spent_amount or 0.0) + e.amount, 2)
    log_audit(db, "Corporate Manager", "corporate", "UPDATE_EXPENSE", "Expense", e.id, f"Status={e.status}, Reconciled={e.reconciled}")
    db.commit()
    db.refresh(e)
    return e


# ================= AI CONCIERGE =================
@router.get("/concierge/messages")
def list_concierge_messages(session_id: str = "demo", db: Session = Depends(get_db)):
    return (
        db.query(models.ConciergeMessage)
        .filter(models.ConciergeMessage.session_id == session_id)
        .order_by(models.ConciergeMessage.id.asc())
        .all()
    )


@router.post("/concierge/chat")
def concierge_chat(payload: schemas.ConciergeSend, db: Session = Depends(get_db)):
    user_msg = models.ConciergeMessage(
        session_id=payload.session_id,
        guest_id=payload.guest_id,
        sender="user",
        channel=payload.channel,
        language=payload.language,
        message=payload.message,
        intent="user_prompt",
    )
    db.add(user_msg)
    db.flush()

    ai = concierge_ai_reply(payload.message, payload.language, db)
    bot_msg = models.ConciergeMessage(
        session_id=payload.session_id,
        guest_id=payload.guest_id,
        sender="assistant",
        channel=payload.channel,
        language=payload.language,
        message=ai["reply"],
        intent=ai["intent"],
        confidence=ai["confidence"],
        escalated_to_staff=ai["escalated"],
    )
    db.add(bot_msg)
    if ai["escalated"]:
        db.add(models.ServiceRequest(
            guest_id=payload.guest_id, request_type="Escalation",
            details=f"[AI Escalation] {payload.message}", priority="High", status="Open",
        ))
        add_notification(db, "Concierge Escalation", f"Guest message escalated: {payload.message[:80]}", "Service", payload.channel, "Warning")
    db.commit()
    db.refresh(user_msg)
    db.refresh(bot_msg)
    return {"user_message": user_msg, "assistant_message": bot_msg, "rationale": ai["rationale"]}


# ================= REVIEWS =================
@router.get("/reviews")
def list_reviews(db: Session = Depends(get_db)):
    rows = db.query(models.Review).order_by(models.Review.id.desc()).all()
    return [
        {
            "id": r.id, "property_id": r.property_id,
            "property_name": r.property.name if r.property else "",
            "guest_name": r.guest_name, "source": r.source, "rating": r.rating,
            "sentiment": r.sentiment, "category": r.category, "comment": r.comment,
            "response_text": r.response_text,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.post("/reviews")
def create_review(payload: schemas.ReviewCreate, db: Session = Depends(get_db)):
    sent = "Positive" if payload.rating >= 4.2 else ("Neutral" if payload.rating >= 3.4 else "Negative")
    r = models.Review(**payload.model_dump(), sentiment=sent)
    db.add(r)
    db.commit()
    db.refresh(r)
    return r


@router.put("/reviews/{review_id}/respond")
def respond_review(review_id: int, payload: schemas.ReviewResponse, db: Session = Depends(get_db)):
    r = db.query(models.Review).filter(models.Review.id == review_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Review not found")
    r.response_text = payload.response_text
    r.responded_at = datetime.utcnow()
    db.commit()
    db.refresh(r)
    return r


# ================= SERVICE REQUESTS & MESSAGES =================
@router.get("/service-requests")
def list_service_requests(db: Session = Depends(get_db)):
    return db.query(models.ServiceRequest).order_by(models.ServiceRequest.id.desc()).all()


@router.post("/service-requests")
def create_service_request(payload: schemas.ServiceRequestCreate, db: Session = Depends(get_db)):
    sr = models.ServiceRequest(**payload.model_dump())
    db.add(sr)
    add_notification(db, f"Service Request: {payload.request_type}", f"Room {payload.room_number}: {payload.details}", "Service", "In-App", "Info")
    db.commit()
    db.refresh(sr)
    return sr


@router.put("/service-requests/{req_id}")
def update_service_request(req_id: int, payload: schemas.ServiceRequestUpdate, db: Session = Depends(get_db)):
    sr = db.query(models.ServiceRequest).filter(models.ServiceRequest.id == req_id).first()
    if not sr:
        raise HTTPException(status_code=404, detail="Service request not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(sr, k, v)
    db.commit()
    db.refresh(sr)
    return sr


@router.get("/messages")
def list_messages(db: Session = Depends(get_db)):
    return db.query(models.Message).order_by(models.Message.id.desc()).all()


@router.post("/messages")
def send_message(payload: schemas.MessageSend, db: Session = Depends(get_db)):
    m = models.Message(**payload.model_dump(), status="Delivered")
    db.add(m)
    add_notification(db, f"{payload.channel} Sent", f"To {payload.recipient}: {payload.subject or payload.body[:50]}", "Service", payload.channel, "Success")
    db.commit()
    db.refresh(m)
    return m


# ================= NOTIFICATIONS =================
@router.get("/notifications")
def list_notifications(db: Session = Depends(get_db)):
    return db.query(models.Notification).order_by(models.Notification.id.desc()).limit(30).all()


@router.put("/notifications/{note_id}/read")
def mark_notification_read(note_id: int, db: Session = Depends(get_db)):
    n = db.query(models.Notification).filter(models.Notification.id == note_id).first()
    if not n:
        raise HTTPException(status_code=404, detail="Notification not found")
    n.is_read = True
    db.commit()
    return {"status": "ok"}


@router.post("/notifications/read-all")
def mark_all_read(db: Session = Depends(get_db)):
    db.query(models.Notification).update({models.Notification.is_read: True})
    db.commit()
    return {"status": "ok"}
