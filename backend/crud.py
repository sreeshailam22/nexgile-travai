import random
import string
from datetime import datetime, date
from typing import Optional
from sqlalchemy.orm import Session
import models


def gen_code(prefix: str, length: int = 6) -> str:
    chars = string.ascii_uppercase + string.digits
    return f"{prefix}-{''.join(random.choices(chars, k=length))}"


def log_audit(db: Session, actor: str, role: str, action: str, entity: str, entity_id: str = "", details: str = ""):
    entry = models.AuditLog(
        actor=actor,
        role=role,
        action=action,
        entity=entity,
        entity_id=str(entity_id),
        details=details,
    )
    db.add(entry)


def add_notification(
    db: Session,
    title: str,
    message: str,
    category: str = "Operations",
    channel: str = "In-App",
    severity: str = "Info",
    user_id: Optional[int] = None,
):
    note = models.Notification(
        user_id=user_id,
        title=title,
        message=message,
        channel=channel,
        category=category,
        severity=severity,
        delivery_status="Delivered",
        is_read=False,
    )
    db.add(note)


def recalc_loyalty_tier(account: models.LoyaltyAccount):
    pts = account.lifetime_points or 0
    if pts >= 50000:
        account.tier = "Diamond"
    elif pts >= 25000:
        account.tier = "Platinum"
    elif pts >= 10000:
        account.tier = "Gold"
    elif pts >= 3000:
        account.tier = "Silver"
    else:
        account.tier = "Bronze"


def serialize_reservation(r: models.Reservation) -> dict:
    return {
        "id": r.id,
        "confirmation_code": r.confirmation_code,
        "property_id": r.property_id,
        "property_name": r.property.name if r.property else None,
        "room_id": r.room_id,
        "room_number": r.room.room_number if r.room else "Unassigned",
        "room_type": r.room.room_type if r.room else "TBD",
        "guest_id": r.guest_id,
        "guest_name": f"{r.guest.first_name} {r.guest.last_name}" if r.guest else "Guest",
        "guest_email": r.guest.email if r.guest else "",
        "channel_id": r.channel_id,
        "channel_name": r.channel.name if r.channel else r.source,
        "corporate_account_id": r.corporate_account_id,
        "check_in_date": str(r.check_in_date),
        "check_out_date": str(r.check_out_date),
        "nights": max(1, (r.check_out_date - r.check_in_date).days),
        "adults": r.adults,
        "children": r.children,
        "status": r.status,
        "approval_status": r.approval_status,
        "nightly_rate": r.nightly_rate,
        "tax_amount": r.tax_amount,
        "total_amount": r.total_amount,
        "currency": r.currency,
        "special_requests": r.special_requests,
        "source": r.source,
        "digital_key_code": r.digital_key_code,
        "is_group": r.is_group,
        "checked_in_at": r.checked_in_at.isoformat() if r.checked_in_at else None,
        "checked_out_at": r.checked_out_at.isoformat() if r.checked_out_at else None,
        "created_at": r.created_at.isoformat() if r.created_at else None,
    }


def concierge_ai_reply(message: str, language: str = "en", db: Optional[Session] = None) -> dict:
    """Rule-based multilingual AI concierge engine (zero external API keys required)."""
    text = message.lower().strip()
    lang = (language or "en").lower()[:2]

    greetings = {
        "es": "¡Hola! Soy TravAI, su conserje inteligente de Nexgile.",
        "fr": "Bonjour ! Je suis TravAI, votre concierge IA Nexgile.",
        "de": "Hallo! Ich bin TravAI, Ihr Nexgile KI-Concierge.",
        "hi": "नमस्ते! मैं TravAI हूँ, आपका नेक्सगाइल AI कॉन्सिएर्ज।",
        "ja": "こんにちは！NexgileのAIコンシェルジュ、TravAIです。",
        "ar": "مرحبًا! أنا TravAI، الكونسيرج الذكي من Nexgile.",
    }
    prefix = greetings.get(lang, "")

    escalate = False
    intent = "general"
    confidence = 0.91

    if any(k in text for k in ["complaint", "manager", "broken", "dirty", "refund", "urgent", "emergency", "not working"]):
        intent = "escalation"
        confidence = 0.96
        escalate = True
        reply = (
            "I sincerely apologize for the inconvenience. I have prioritized your concern and escalated it to our Duty Manager & Front Desk team. "
            "A staff member will reach out within 10 minutes. You can also track this under Service Requests."
        )
    elif any(k in text for k in ["room service", "food", "breakfast", "dinner", "coffee", "menu", "order", "eat", "restaurant"]):
        intent = "dining_room_service"
        confidence = 0.94
        reply = (
            "Our 24/7 in-room dining is open! Popular picks:\n"
            "• Artisan Breakfast Tray (06:30–11:00) — $28\n"
            "• Grilled Mediterranean Sea Bass — $42\n"
            "• Truffle Mushroom Risotto (Vegan option) — $31\n"
            "• Rooftop Signature Bistro & Lounge (Level 12, open until 23:30)\n"
            "Would you like me to create a room service request for your room?"
        )
    elif any(k in text for k in ["check-in", "check in", "checkout", "check-out", "key", "late checkout", "early"]):
        intent = "checkin_checkout"
        confidence = 0.95
        reply = (
            "Standard check-in is at 3:00 PM and check-out is at 11:00 AM. "
            "Contactless check-in and mobile Digital Keys are available directly in your Loyalty & Super App tab. "
            "Gold, Platinum & Diamond members enjoy complimentary 2:00 PM late check-out subject to availability."
        )
    elif any(k in text for k in ["itinerary", "plan", "tour", "activity", "things to do", "sightseeing", "weather", "guide"]):
        intent = "itinerary_planning"
        confidence = 0.93
        reply = (
            "Here is a curated 1-day AI itinerary based on top guest ratings and clear weather forecasts:\n"
            "• 09:00 AM — Guided Heritage Walk & Artisan Coffee Tasting\n"
            "• 12:30 PM — Waterfront Lunch at Harbor Terrace\n"
            "• 03:00 PM — Spa Recovery Session or Private Museum Skip-the-Line Tour\n"
            "• 06:30 PM — Sunset Yacht Cruise / Rooftop Panoramic Lounge\n"
            "Check the Travel Marketplace to reserve transfers or tours instantly!"
        )
    elif any(k in text for k in ["spa", "pool", "gym", "wifi", "shuttle", "airport", "parking", "amenities", "towel"]):
        intent = "hotel_services"
        confidence = 0.94
        reply = (
            "Property Amenities & Guest Services:\n"
            "• WiFi: Network `Nexgile-Guest-5G` (password-free via room login)\n"
            "• Heated Infinity Pool & Wellness Spa: 06:00 AM – 10:00 PM (Floor 4)\n"
            "• 24-Hour Fitness Center & Peloton Studio (Floor 3)\n"
            "• Airport Chauffeur Shuttle: Departs every 30 min — $35 sedan / $65 VIP SUV\n"
            "Let me know if you need extra towels or a wake-up call."
        )
    elif any(k in text for k in ["loyalty", "points", "reward", "tier", "cashback", "discount", "offer", "wallet"]):
        intent = "loyalty_rewards"
        confidence = 0.95
        reply = (
            "Nexgile Rewards gives you 10 points per $1 spent on stays & marketplace bookings. "
            "Redeem points for free room upgrades (2,500 pts), dining vouchers (1,500 pts), or cashback directly in your Digital Wallet. "
            "Visit the Loyalty & Super App page to check your tier perks and referral bonus code!"
        )
    elif any(k in text for k in ["book", "available", "room", "price", "rate", "flight", "car"]):
        intent = "booking_inquiry"
        confidence = 0.9
        avail_info = ""
        if db is not None:
            avail_count = db.query(models.Room).filter(models.Room.status == "Available").count()
            avail_info = f" Right now we have {avail_count} rooms immediately Available across our portfolio."
        reply = (
            f"I can help you find stays, flights, car rentals, or dynamic packages!{avail_info} "
            "Head to the Reservations tab for live room inventory, or the Travel Marketplace for flights, cars, restaurants & tours."
        )
    else:
        intent = "general_assistance"
        confidence = 0.85
        reply = (
            "I'm Nexgile-TravAI Concierge, available 24/7 in 60+ languages. I can help with:\n"
            "1. Room service & restaurant reservations\n"
            "2. Check-in, check-out & mobile digital keys\n"
            "3. Curated itineraries, local tours & weather-aware recommendations\n"
            "4. Airport transfers, spa bookings & hotel amenities\n"
            "5. Loyalty points, rewards & urgent staff escalations\n"
            "How may I elevate your stay today?"
        )

    if prefix and lang != "en":
        reply = f"{prefix}\n\n{reply}"

    return {
        "reply": reply,
        "intent": intent,
        "confidence": confidence,
        "escalated": escalate,
        "rationale": f"Rule-based NLU matched intent '{intent}' with {int(confidence*100)}% confidence (no external LLM required).",
    }
