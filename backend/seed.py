import json
from datetime import date, datetime, timedelta
from sqlalchemy.orm import Session
import models
from security import hash_password


def seed_database(db: Session):
    if db.query(models.Role).count() > 0:
        return

    today = date.today()
    now = datetime.utcnow()

    # 1. Roles (all 9 requested)
    role_specs = [
        ("Administrator", "admin", "Full platform control across properties, users, revenue, enterprise & audit logs.", ["*"]),
        ("Front Desk", "front_desk", "Check-in/out, room status, guest profiles, digital keys, service requests & payments.", ["dashboard", "pms", "guests", "reservations", "payments", "concierge"]),
        ("Reservations Manager", "reservations", "Central calendar, bookings, waitlists, group blocks, corporate rates & channels.", ["dashboard", "pms", "guests", "reservations", "channels", "marketplace"]),
        ("Revenue Manager", "revenue", "Occupancy, ADR, RevPAR, AI forecasting, dynamic pricing & competitor rate intelligence.", ["dashboard", "revenue", "channels", "analytics", "reservations"]),
        ("Housekeeping", "housekeeping", "Room turnaround board, task assignment, inspections, supplies & maintenance escalations.", ["dashboard", "housekeeping", "maintenance", "pms"]),
        ("Travel Agent", "travel_agent", "Travel marketplace, flights, cars, tours, dynamic packages, PNR & commissions.", ["dashboard", "marketplace", "reservations", "guests", "channels"]),
        ("Corporate Travel Manager", "corporate", "Corporate policies, employee bookings, approval workflows, expenses & VAT recovery.", ["dashboard", "enterprise", "marketplace", "analytics", "reservations"]),
        ("Finance Manager", "finance", "Folios, invoices, multi-currency payments, reconciliation, refunds, VAT & exports.", ["dashboard", "payments", "enterprise", "analytics", "revenue"]),
        ("Guest / Traveler", "guest", "Self-service itinerary, digital wallet, loyalty points, concierge chat & marketplace.", ["dashboard", "marketplace", "concierge", "loyalty"]),
    ]
    roles = {}
    for name, slug, desc, perms in role_specs:
        r = models.Role(name=name, slug=slug, description=desc, permissions=json.dumps(perms))
        db.add(r)
        db.flush()
        roles[slug] = r

    # 2. Properties (3 flagship properties)
    props_data = [
        dict(code="NGH-NYC", name="Nexgile Grand Manhattan", brand="Nexgile Luxury", property_type="Urban Flagship Hotel", city="New York", country="USA", address="450 Park Avenue, Midtown, NY", star_rating=5.0, total_floors=18, currency="USD", tax_rate=14.75, timezone="America/New_York", manager_name="Elena Rostova", contact_email="nyc@nexgile-travai.com", contact_phone="+1-212-555-0140"),
        dict(code="NGR-DXB", name="Nexgile Azure Palm Resort", brand="Nexgile Resorts", property_type="Beachfront Resort", city="Dubai", country="UAE", address="Palm Jumeirah Crescent Rd", star_rating=5.0, total_floors=10, currency="USD", tax_rate=10.0, timezone="Asia/Dubai", manager_name="Tariq Al-Mansoor", contact_email="dxb@nexgile-travai.com", contact_phone="+971-4-555-0192"),
        dict(code="NGH-LDN", name="Nexgile Kensington Suites", brand="Nexgile Boutique", property_type="Boutique Aparthotel", city="London", country="UK", address="22 Cromwell Road, South Kensington", star_rating=4.5, total_floors=8, currency="GBP", tax_rate=20.0, timezone="Europe/London", manager_name="Oliver Bennett", contact_email="ldn@nexgile-travai.com", contact_phone="+44-20-7946-0821"),
    ]
    props = []
    for p in props_data:
        obj = models.Property(**p)
        db.add(obj)
        db.flush()
        props.append(obj)

    # 3. Users (one demo account per role, password = demo123)
    pw_hash = hash_password("demo123")
    user_specs = [
        ("admin@nexgile.com", "Aarav Mehta", "admin", None, "Executive", "AM"),
        ("frontdesk@nexgile.com", "Sophia Laurent", "front_desk", props[0].id, "Front Office", "SL"),
        ("reservations@nexgile.com", "Marcus Rivera", "reservations", props[0].id, "Reservations", "MR"),
        ("revenue@nexgile.com", "Priya Nair", "revenue", props[0].id, "Revenue Strategy", "PN"),
        ("housekeeping@nexgile.com", "Maria Santos", "housekeeping", props[0].id, "Housekeeping", "MS"),
        ("agent@nexgile.com", "Liam O'Connor", "travel_agent", None, "Global Distribution", "LO"),
        ("corporate@nexgile.com", "Hannah Brooks", "corporate", None, "Corporate Travel", "HB"),
        ("finance@nexgile.com", "Vikram Kapoor", "finance", None, "Finance & Tax", "VK"),
        ("guest@nexgile.com", "Maya Patel", "guest", None, "Traveler", "MP"),
    ]
    for email, name, rslug, pid, dept, init in user_specs:
        db.add(models.User(
            email=email, full_name=name, password_hash=pw_hash, role_id=roles[rslug].id,
            property_id=pid, department=dept, avatar_initials=init,
            phone="+1-555-0100", language="en", currency="USD", timezone="UTC",
        ))
    db.flush()

    # 4. Rooms (24 rooms across 3 properties)
    room_templates = [
        ("101", "Standard", 1, 2, "Queen", 195.0, "Available"),
        ("102", "Standard", 1, 2, "Twin", 190.0, "Occupied"),
        ("201", "Deluxe", 2, 2, "King", 275.0, "Available"),
        ("202", "Deluxe", 2, 3, "King", 285.0, "Occupied"),
        ("301", "Executive Suite", 3, 4, "King + Sofa", 460.0, "Occupied"),
        ("302", "Executive Suite", 3, 4, "King", 450.0, "Cleaning"),
        ("401", "Presidential Suite", 4, 4, "2x King", 920.0, "Available"),
        ("402", "Deluxe", 4, 2, "King", 295.0, "Maintenance"),
    ]
    rooms = []
    for p_idx, prop in enumerate(props):
        mult = 1.0 if p_idx == 0 else (1.15 if p_idx == 1 else 0.92)
        for num, rtype, fl, cap, bed, rate, status in room_templates:
            room = models.Room(
                property_id=prop.id,
                room_number=f"{num}" if p_idx == 0 else (f"B{num}" if p_idx == 1 else f"K{num}"),
                room_type=rtype,
                floor=fl,
                capacity=cap,
                bed_type=bed,
                base_rate=round(rate * mult, 2),
                status=status if p_idx == 0 else ("Occupied" if status in ("Occupied", "Cleaning") else status),
                amenities="High-Speed WiFi, Smart TV, Rain Shower, Minibar, Safe, Climate Control",
                digital_key_enabled=True,
            )
            db.add(room)
            db.flush()
            rooms.append(room)

    # 5. Corporate Accounts
    corps = [
        models.CorporateAccount(company_name="Vertex Global Systems", industry="Enterprise Software", contact_name="Hannah Brooks", contact_email="h.brooks@vertexglobal.example", tax_id="US-94-82103", annual_budget=280000, spent_amount=94200, policy_max_nightly=380, policy_max_flight=1400, approval_required_above=1200, negotiated_discount=15.0),
        models.CorporateAccount(company_name="Aurora BioTech Labs", industry="Healthcare & Pharma", contact_name="Dr. Kenji Sato", contact_email="travel@aurorabio.example", tax_id="JP-112-9083", annual_budget=180000, spent_amount=61850, policy_max_nightly=320, policy_max_flight=1100, approval_required_above=900, negotiated_discount=12.0),
        models.CorporateAccount(company_name="Meridian FinServe", industry="Financial Services", contact_name="Claire Dupont", contact_email="corp@meridianfin.example", tax_id="UK-77-40219", annual_budget=420000, spent_amount=178400, policy_max_nightly=450, policy_max_flight=1800, approval_required_above=1500, negotiated_discount=18.0),
    ]
    db.add_all(corps)
    db.flush()

    # 6. Guests (12 diverse travelers)
    guest_specs = [
        ("Maya", "Patel", "maya.patel@example.com", "+1-415-555-0112", "India", "Platinum", "Luxury", 9, 14850.0, "Low", None),
        ("Ethan", "Williams", "ethan.w@example.com", "+1-212-555-0148", "USA", "Gold", "Business", 14, 18200.0, "Low", corps[0].id),
        ("Amira", "Hassan", "amira.h@example.com", "+971-50-555-0177", "UAE", "VIP", "Luxury", 11, 26400.0, "Low", None),
        ("Lucas", "Meyer", "lucas.meyer@example.com", "+49-170-555-0190", "Germany", "Silver", "Business", 5, 6100.0, "Medium", corps[1].id),
        ("Chloe", "Martin", "chloe.m@example.com", "+33-6-555-0166", "France", "Gold", "Leisure", 7, 9450.0, "Low", None),
        ("Rohan", "Verma", "rohan.v@example.com", "+91-98-555-0123", "India", "Silver", "Family", 4, 4820.0, "Low", None),
        ("Sofia", "Rossi", "sofia.r@example.com", "+39-340-555-0131", "Italy", "Standard", "Leisure", 2, 1650.0, "High", None),
        ("Daniel", "Kim", "daniel.kim@example.com", "+82-10-555-0188", "South Korea", "Platinum", "Business", 16, 21900.0, "Low", corps[2].id),
        ("Olivia", "Brown", "olivia.b@example.com", "+44-7700-900123", "UK", "Gold", "Group", 6, 8340.0, "Medium", None),
        ("Carlos", "Gomez", "carlos.g@example.com", "+34-600-555-0145", "Spain", "Standard", "Leisure", 3, 2790.0, "Medium", None),
    ]
    guests = []
    for fn, ln, em, ph, nat, vip, seg, stays, ltv, churn, cid in guest_specs:
        g = models.Guest(
            first_name=fn, last_name=ln, email=em, phone=ph, nationality=nat,
            id_type="Passport", id_number=f"P{100450 + len(guests)*73}",
            vip_tier=vip, segment=seg, total_stays=stays, lifetime_value=ltv,
            churn_risk=churn, corporate_account_id=cid,
            preferences="High floor, hypoallergenic pillows, late checkout when available",
        )
        db.add(g)
        db.flush()
        guests.append(g)

    # 7. Loyalty Accounts & Transactions
    for i, g in enumerate(guests):
        pts = [28400, 14200, 54100, 4800, 11900, 3900, 1200, 31500, 10800, 2100][i]
        tier = "Diamond" if pts >= 50000 else "Platinum" if pts >= 25000 else "Gold" if pts >= 10000 else "Silver" if pts >= 3000 else "Bronze"
        la = models.LoyaltyAccount(
            guest_id=g.id, member_number=f"NXG-{202600 + i}", tier=tier,
            points_balance=pts, lifetime_points=pts + 2500,
            wallet_balance=round(120.0 + i * 65.5, 2), cashback_earned=round(45.0 + i * 28.0, 2),
            referral_code=f"TRAV-{g.first_name.upper()[:4]}{10+i}", referrals_count=(i % 4) + 1,
        )
        db.add(la)
        db.flush()
        db.add(models.LoyaltyTransaction(
            account_id=la.id, tx_type="Earn", points=1500, amount_value=15.0,
            description="Stay points credited — Nexgile Grand", reference_code=f"STAY-{2026+i}",
        ))
        if i < 4:
            db.add(models.LoyaltyTransaction(
                account_id=la.id, tx_type="Cashback", points=500, amount_value=25.0,
                description="Visa Digital Wallet 2% cashback bonus", reference_code=f"CB-{300+i}",
            ))

    # 8. Distribution Channels
    ch_specs = [
        ("Direct Website", "Direct", 0.0, "Connected", "In Parity", 45, 112, 84500.0, 2.8, 0),
        ("Booking.com", "OTA", 15.0, "Connected", "In Parity", 30, 88, 62300.0, 7.2, 0),
        ("Expedia Group", "OTA", 18.0, "Connected", "Variance", 24, 61, 44900.0, 6.4, 2),
        ("Amadeus GDS", "GDS", 12.0, "Connected", "In Parity", 18, 43, 39100.0, 3.1, 0),
        ("Sabre GDS", "GDS", 12.5, "Connected", "In Parity", 14, 29, 24800.0, 3.8, 1),
        ("Google Hotel Ads", "Metasearch", 8.0, "Connected", "In Parity", 20, 37, 27400.0, 4.9, 0),
        ("Corporate Portal", "Corporate", 5.0, "Connected", "In Parity", 25, 52, 49600.0, 2.1, 0),
        ("Agoda & AsiaBeds", "OTA", 16.5, "Warning", "Alert", 15, 22, 16200.0, 8.9, 3),
    ]
    channels = []
    for name, ctype, comm, st, parity, allot, bcnt, grev, cr, err in ch_specs:
        ch = models.Channel(
            name=name, channel_type=ctype, commission_rate=comm, status=st,
            rate_parity_status=parity, active_allotment=allot, bookings_count=bcnt,
            gross_revenue=grev, cancellation_rate=cr, error_queue_count=err,
            last_synced_at=now - timedelta(minutes=err * 12 + 4),
        )
        db.add(ch)
        db.flush()
        channels.append(ch)

    # 9. Reservations (18 realistic reservations spanning past, active, upcoming)
    res_specs = [
        (0, 1, 0, 0, -2, 3, "Checked-In", "Direct Website", 190.0),
        (0, 3, 1, 6, -1, 4, "Checked-In", "Corporate Portal", 285.0),
        (0, 4, 2, 0, -3, 2, "Checked-In", "Direct Website", 460.0),
        (0, 0, 3, 3, 0, 3, "Confirmed", "Amadeus GDS", 195.0),
        (0, 2, 4, 1, 0, 2, "Confirmed", "Booking.com", 275.0),
        (0, 6, 5, 2, 1, 4, "Pending", "Expedia Group", 920.0),
        (0, 5, 6, 5, -5, -1, "Checked-Out", "Google Hotel Ads", 450.0),
        (1, 9, 7, 6, -2, 5, "Checked-In", "Corporate Portal", 218.5),
        (1, 11, 8, 1, 2, 6, "Confirmed", "Booking.com", 327.75),
        (1, 12, 9, 4, 3, 7, "Pending", "Sabre GDS", 529.0),
        (1, 14, 2, 0, -10, -5, "Checked-Out", "Direct Website", 1058.0),
        (2, 17, 1, 6, -1, 2, "Checked-In", "Corporate Portal", 174.8),
        (2, 19, 4, 1, 4, 8, "Confirmed", "Booking.com", 262.2),
        (2, 20, 0, 0, -20, -16, "Checked-Out", "Direct Website", 423.2),
        (0, 2, 7, 6, -40, -36, "Checked-Out", "Corporate Portal", 275.0),
        (1, 10, 5, 2, -65, -60, "Checked-Out", "Expedia Group", 316.25),
        (0, 4, 8, 3, -95, -91, "Checked-Out", "Amadeus GDS", 460.0),
        (2, 18, 9, 7, -120, -117, "Cancelled", "Agoda & AsiaBeds", 253.0),
    ]
    reservations = []
    for idx, (pi, ri, gi, chi, off_in, off_out, status, src, nrate) in enumerate(res_specs):
        prop = props[pi]
        room = rooms[ri]
        guest = guests[gi]
        nights = max(1, off_out - off_in)
        sub = round(nrate * nights, 2)
        tax = round(sub * (prop.tax_rate / 100.0), 2)
        total = round(sub + tax, 2)
        res = models.Reservation(
            confirmation_code=f"NG-{260100 + idx}",
            property_id=prop.id, room_id=room.id, guest_id=guest.id,
            channel_id=channels[chi].id,
            corporate_account_id=guest.corporate_account_id,
            check_in_date=today + timedelta(days=off_in),
            check_out_date=today + timedelta(days=off_out),
            adults=2 if idx % 3 else 1, children=1 if idx % 5 == 0 else 0,
            status=status, approval_status="Approved" if status != "Pending" else "Pending Approval",
            nightly_rate=nrate, tax_amount=tax, total_amount=total, currency=prop.currency,
            source=src, digital_key_code=f"DK-{7800 + idx}",
            special_requests="Airport pickup requested" if idx % 4 == 0 else "",
            checked_in_at=(now - timedelta(days=abs(off_in))) if status in ("Checked-In", "Checked-Out") else None,
            checked_out_at=(now - timedelta(days=abs(off_out))) if status == "Checked-Out" else None,
        )
        db.add(res)
        db.flush()
        reservations.append(res)

        # Invoices & Payments
        inv_status = "Paid" if status in ("Checked-Out", "Checked-In") else ("Refunded" if status == "Cancelled" else "Issued")
        paid_amt = total if inv_status == "Paid" else (round(total * 0.3, 2) if status == "Confirmed" else 0.0)
        inv = models.Invoice(
            invoice_number=f"INV-2026-{1001 + idx}", reservation_id=res.id, guest_id=guest.id,
            property_id=prop.id, subtotal=sub, tax_rate=prop.tax_rate, tax_amount=tax,
            total_amount=total, paid_amount=paid_amt, currency=prop.currency,
            status="Partial" if 0 < paid_amt < total else inv_status,
            due_date=today + timedelta(days=off_out),
        )
        db.add(inv)
        db.flush()

        if paid_amt > 0:
            db.add(models.Payment(
                transaction_ref=f"PAY-{88000 + idx}", reservation_id=res.id, invoice_id=inv.id,
                guest_id=guest.id, amount=paid_amt, currency=prop.currency,
                payment_method=["Credit Card", "Corporate Card", "Digital Wallet", "Wire Transfer"][idx % 4],
                payment_type="Deposit" if paid_amt < total else "Charge",
                status="Completed", reconciled=True,
                paid_at=now - timedelta(days=max(0, -off_in) + (idx % 3)),
            ))

    # 10. Housekeeping Tasks
    hk_specs = [
        (0, 5, "Turnover Cleaning", "Maria Santos", "Urgent", "In Progress", "Guest checked out, prepare for VIP arrival"),
        (0, 0, "Inspection", "Carlos Mendez", "Medium", "Pending", "Final smart-lock & minibar check"),
        (0, 2, "Deep Clean", "Elena Popov", "Low", "Completed", "Quarterly carpet & upholstery steam"),
        (1, 13, "Turnover Cleaning", "Amina Yusuf", "High", "Pending", "Beach villa sand removal & linen refresh"),
        (2, 21, "Turndown", "Grace Kelly", "Medium", "In Progress", "Evening turndown service"),
    ]
    for pi, ri, ttype, staff, prio, st, notes in hk_specs:
        db.add(models.HousekeepingTask(
            property_id=props[pi].id, room_id=rooms[ri].id, task_type=ttype,
            assigned_to=staff, priority=prio, status=st, notes=notes,
        ))

    # 11. Maintenance Requests
    mt_specs = [
        (0, 7, "Thermostat AC Sensor Replacement", "HVAC", "High", "Open", "David Chen", 240.0, True),
        (0, 4, "Smart Lock Firmware Update", "IoT/Key", "Medium", "In Progress", "Rajesh Kumar", 0.0, False),
        (1, 15, "Balcony Sliding Door Seal", "General", "Low", "Open", "Hassan Ali", 120.0, False),
        (2, 23, "Bathroom Rain Shower Pressure", "Plumbing", "High", "In Progress", "Tom Hardy", 185.0, True),
        (0, 1, "Desk Lamp USB-C Port Loose", "Electrical", "Low", "Resolved", "David Chen", 45.0, False),
    ]
    for pi, ri, title, cat, prio, st, staff, cost, ooo in mt_specs:
        db.add(models.MaintenanceRequest(
            property_id=props[pi].id, room_id=rooms[ri].id, title=title, category=cat,
            priority=prio, status=st, assigned_to=staff, estimated_cost=cost, out_of_order=ooo,
            description=f"Reported via staff inspection app at {props[pi].name}.",
        ))

    # 12. Room Rates (Dynamic Pricing & Competitor Monitoring)
    for prop in props:
        for rtype, base, comp, dem, occ in [
            ("Standard", 195.0, 210.0, 1.08, 76.0),
            ("Deluxe", 275.0, 295.0, 1.15, 82.0),
            ("Executive Suite", 455.0, 480.0, 1.22, 88.0),
            ("Presidential Suite", 920.0, 990.0, 1.10, 64.0),
        ]:
            mult = 1.0 if prop.code == "NGH-NYC" else (1.15 if prop.code == "NGR-DXB" else 0.92)
            b = round(base * mult, 2)
            c = round(comp * mult, 2)
            rec = round(b * dem, 2)
            db.add(models.RoomRate(
                property_id=prop.id, room_type=rtype, rate_plan="Best Available Rate",
                base_rate=b, recommended_rate=rec, active_rate=b,
                min_rate=round(b * 0.75, 2), max_rate=round(b * 1.6, 2),
                competitor_avg_rate=c, demand_index=dem, occupancy_forecast=occ,
                ai_rationale=f"Demand index {dem}x driven by conference pace & {occ}% forecast occupancy vs competitor avg {prop.currency} {c}.",
                effective_date=today,
            ))

    # 13. Travel Marketplace Packages & Inventory
    pkg_specs = [
        ("Manhattan Executive Escape", "Package", "New York", "Nexgile Luxury", "4 Days / 3 Nights", 1290, 1590, 4.9, 12, "hotel", True, "5-star suite, airport sedan, Broadway show & rooftop tasting menu."),
        ("Dubai Palm Wellness Retreat", "Package", "Dubai", "Nexgile Resorts", "5 Days / 4 Nights", 1890, 2350, 4.9, 8, "beach", True, "Overwater spa suite, yacht sunset cruise, desert safari & breakfast."),
        ("NYC → London Business Class", "Flight", "London", "SkyLink Airlines", "7h 10m Nonstop", 1640, 1980, 4.8, 18, "flight", True, "Lie-flat pod, lounge access, 2x 32kg bags & priority boarding."),
        ("Dubai → Tokyo Direct Economy", "Flight", "Tokyo", "AeroGlobal", "9h 45m Nonstop", 680, 820, 4.6, 30, "flight", False, "Extra legroom seat, inflight WiFi & gourmet meal selection."),
        ("Tesla Model S Luxury Rental", "Car Rental", "New York", "DrivePro Mobility", "Per Day", 145, 180, 4.8, 10, "car", False, "Full EV charge, unlimited miles, concierge drop-off at hotel."),
        ("Porsche Macan Airport SUV", "Car Rental", "Dubai", "Apex Fleet", "Per Day", 210, 250, 4.9, 6, "car", False, "VIP terminal pickup, comprehensive insurance & GPS navigation."),
        ("Skyline Michelin Tasting Dinner", "Restaurant", "New York", "Le Sommet Bistro", "2.5 Hours", 195, None, 4.9, 16, "dining", True, "7-course chef tasting menu with panoramic skyline window table."),
        ("Private Sunset Yacht Charter", "Tour", "Dubai", "Marina Voyages", "3 Hours", 420, 490, 4.8, 9, "yacht", False, "Crew, refreshments, Palm Jumeirah & Atlantis photo stops."),
        ("Thames Heritage Walking & Museum", "Activity", "London", "CityPass Experts", "4 Hours", 85, 110, 4.7, 25, "tour", False, "Skip-the-line access with certified historian guide."),
        ("VIP Chauffeur Airport Transfer", "Transfer", "Global", "BlackLane Sim", "One Way", 75, 95, 4.8, 50, "transfer", False, "Flight tracking, 60-min free wait time & meet-and-greet."),
    ]
    pkgs = []
    for title, cat, dest, prov, dur, price, orig, rat, slots, tag, feat, desc in pkg_specs:
        p = models.TravelPackage(
            title=title, category=cat, destination=dest, provider=prov, duration=dur,
            price=price, original_price=orig, rating=rat, available_slots=slots,
            image_tag=tag, is_featured=feat, description=desc,
            highlights="Instant confirmation • Free cancellation 24h • Earn 10x loyalty pts",
        )
        db.add(p)
        db.flush()
        pkgs.append(p)

    # 14. Marketplace Bookings (PNRs)
    for i in range(6):
        pk = pkgs[i]
        g = guests[i]
        tax = round(pk.price * 0.1, 2)
        db.add(models.Booking(
            pnr_code=f"PNR-{7100 + i}", guest_id=g.id, package_id=pk.id,
            booking_type=pk.category, item_title=pk.title, provider=pk.provider,
            destination=pk.destination, travel_date=today + timedelta(days=5 + i * 4),
            travelers=(i % 2) + 1, amount=pk.price, tax_amount=tax, total_amount=pk.price + tax,
            currency="USD", status="Confirmed" if i < 5 else "Completed", voucher_code=f"VCH-{9010 + i}",
        ))

    # 15. Expenses (Corporate Travel)
    exp_specs = [
        (0, "Ethan Williams", "Lodging", "Nexgile Grand Manhattan", "Q4 Client Summit stay (3 nights)", 855.0, 126.11, "RCPT-401", "Compliant", True, "Approved"),
        (0, "Sarah Jenkins", "Flight", "SkyLink Airlines", "SFO-JFK round trip business", 1620.0, 162.0, "RCPT-402", "Warning", False, "Pending"),
        (1, "Lucas Meyer", "Meals", "Le Sommet Bistro", "Executive team dinner", 340.0, 30.2, "RCPT-403", "Compliant", True, "Reimbursed"),
        (2, "Daniel Kim", "Ground Transport", "DrivePro Mobility", "Executive SUV rental 2 days", 420.0, 42.0, "RCPT-404", "Compliant", False, "Pending"),
        (0, "Mark Evans", "Conference", "Global SaaS Expo", "Registration + keynote pass", 1150.0, 115.0, "RCPT-405", "Exception", False, "Pending"),
    ]
    for ci, emp, cat, ven, desc, amt, vat, rcpt, pol, rec, st in exp_specs:
        db.add(models.Expense(
            corporate_account_id=corps[ci].id, employee_name=emp, category=cat, vendor=ven,
            description=desc, amount=amt, vat_amount=vat, currency="USD",
            expense_date=today - timedelta(days=ci * 3 + 1), receipt_ref=rcpt,
            policy_check=pol, reconciled=rec, status=st,
        ))

    # 16. Reviews
    rev_specs = [
        (0, 0, "Maya Patel", "Direct Survey", 5.0, "Positive", "Service", "Seamless contactless check-in and breathtaking suite view. AI concierge arranged dinner instantly!"),
        (0, 1, "Ethan Williams", "Google", 4.8, "Positive", "Amenities", "Excellent WiFi and executive lounge. Great business stay experience."),
        (1, 2, "Amira Hassan", "TripAdvisor", 5.0, "Positive", "Cleanliness", "Immaculate beachfront resort. Staff remembered every family preference."),
        (2, 4, "Chloe Martin", "Booking.com", 4.0, "Neutral", "Location", "Great Kensington location, though shower pressure could be improved."),
        (0, 6, "Sofia Rossi", "Google", 3.2, "Negative", "Value", "AC sensor needed repair on night one, though maintenance resolved it quickly."),
    ]
    for pi, gi, name, src, rat, sent, cat, cmt in rev_specs:
        db.add(models.Review(
            property_id=props[pi].id, guest_id=guests[gi].id, guest_name=name,
            source=src, rating=rat, sentiment=sent, category=cat, comment=cmt,
            response_text="Thank you for sharing your valuable feedback with Nexgile-TravAI!" if rat >= 4.5 else "",
        ))

    # 17. Notifications
    note_specs = [
        ("VIP Arrival Today", "Amira Hassan (Diamond) checks into Suite 301 at 15:00.", "Booking", "Push", "Info"),
        ("Rate Parity Alert", "Agoda & AsiaBeds shows a $18 variance on Deluxe King.", "Alert", "Email", "Warning"),
        ("Payment Reconciled", "Corporate invoice INV-2026-1002 settled via Corporate Card.", "Payment", "In-App", "Success"),
        ("Maintenance Escalation", "Room 402 marked Out of Order pending HVAC sensor part.", "Service", "WhatsApp", "Critical"),
    ]
    for t, m, c, ch, s in note_specs:
        db.add(models.Notification(title=t, message=m, category=c, channel=ch, severity=s))

    # 18. Concierge Messages
    db.add_all([
        models.ConciergeMessage(session_id="demo", guest_id=guests[0].id, sender="assistant", channel="Web Chat", language="en", intent="greeting", message="Welcome to Nexgile-TravAI AI Concierge! I speak 60+ languages. Ask me about room service, itineraries, check-in digital keys, spa hours, or loyalty points."),
        models.ConciergeMessage(session_id="demo", guest_id=guests[0].id, sender="user", channel="Web Chat", language="en", intent="inquiry", message="What dining or room service options are available tonight?"),
        models.ConciergeMessage(session_id="demo", guest_id=guests[0].id, sender="assistant", channel="Web Chat", language="en", intent="dining_room_service", message="Our 24/7 in-room dining is open! Popular picks include Grilled Mediterranean Sea Bass ($42) and Truffle Mushroom Risotto ($31), or Rooftop Signature Bistro on Level 12 until 23:30."),
    ])

    # 19. Additional Core Data Objects (tables 22-34)
    for d_off in range(7):
        for rtype in ("Standard", "Deluxe", "Executive Suite"):
            db.add(models.Availability(
                property_id=props[0].id, room_type=rtype, date=today + timedelta(days=d_off),
                total_units=10, booked_units=5 + (d_off % 4), allotted_units=8, stop_sell=False, min_stay=1,
            ))

    db.add_all([
        models.Inventory(property_id=props[0].id, sku="HK-LIN-001", item_name="Egyptian Cotton Sheet Set (King)", category="Housekeeping", quantity=140, reorder_level=40, unit="sets", unit_cost=38.0, status="In Stock"),
        models.Inventory(property_id=props[0].id, sku="AMN-SPA-012", item_name="Botanical Bath Amenity Kit", category="Amenities", quantity=18, reorder_level=30, unit="boxes", unit_cost=24.0, status="Low Stock"),
        models.Inventory(property_id=props[1].id, sku="MNT-IOT-009", item_name="BLE Digital Lock Battery Pack", category="Maintenance", quantity=65, reorder_level=20, unit="packs", unit_cost=12.5, status="In Stock"),
    ])

    sup1 = models.Supplier(name="GlobalBeds Wholesale", supplier_type="Bedbank", contact_email="ops@globalbeds.example", rating=4.7)
    sup2 = models.Supplier(name="SkyLink Airlines", supplier_type="Airline", contact_email="ndc@skylink.example", rating=4.8)
    sup3 = models.Supplier(name="DrivePro Mobility", supplier_type="Car Rental", contact_email="api@drivepro.example", rating=4.6)
    db.add_all([sup1, sup2, sup3])
    db.flush()

    db.add_all([
        models.Product(supplier_id=sup1.id, name="Early Check-In Guarantee (11 AM)", product_type="Room Add-on", price=45.0, description="Confirmed room readiness by 11:00 AM."),
        models.Product(supplier_id=sup1.id, name="Couples Thermal Spa Pass", product_type="Spa", price=160.0, description="Access to sauna, steam & hydrotherapy pool."),
        models.Product(supplier_id=sup3.id, name="Executive Airport Sedan", product_type="Transfer", price=75.0, description="Private door-to-door chauffeur."),
    ])

    db.add_all([
        models.Commission(channel_id=channels[1].id, booking_ref="NG-260104", gross_amount=550.0, commission_rate=15.0, commission_amount=82.5, net_revenue=467.5, status="Settled"),
        models.Commission(channel_id=channels[2].id, booking_ref="NG-260105", gross_amount=3680.0, commission_rate=18.0, commission_amount=662.4, net_revenue=3017.6, status="Pending"),
    ])

    db.add_all([
        models.Contract(partner_name="Booking.com EMEA", contract_type="OTA Agreement", start_date=today - timedelta(days=120), end_date=today + timedelta(days=245), value=250000, terms_summary="15% commission, parity clause, free cancel 24h.", status="Active"),
        models.Contract(partner_name="Vertex Global Systems", contract_type="Corporate Rate", start_date=today - timedelta(days=60), end_date=today + timedelta(days=305), value=280000, terms_summary="15% off BAR, guaranteed last-room availability.", status="Active"),
    ])

    db.add_all([
        models.Task(title="Verify Q1 Channel Rate Parity", department="Revenue", assigned_to="Priya Nair", priority="High", status="Open", due_date=today + timedelta(days=2)),
        models.Task(title="Prepare VIP Group Block (18 rooms)", department="Reservations", assigned_to="Marcus Rivera", priority="Medium", status="In Progress", due_date=today + timedelta(days=4)),
    ])

    db.add_all([
        models.ServiceRequest(property_id=props[0].id, guest_id=guests[0].id, room_number="301", request_type="Room Service", details="2x Artisan Cappuccino & Gluten-Free Croissant", priority="Medium", status="Open"),
        models.ServiceRequest(property_id=props[0].id, guest_id=guests[2].id, room_number="301", request_type="Airport Pickup", details="Flight EK201 arriving 18:45 JFK — VIP SUV", priority="High", status="In Progress"),
    ])

    db.add_all([
        models.Offer(code="NEXGILE15", title="15% Off Direct Stays", offer_type="Discount", discount_value=15.0, points_cost=0, valid_until=today + timedelta(days=60), channel_scope="Direct Website", description="Exclusive direct booking incentive."),
        models.Offer(code="UPGRADE2500", title="Complimentary Suite Upgrade", offer_type="Loyalty Reward", discount_value=100.0, points_cost=2500, valid_until=today + timedelta(days=90), channel_scope="Loyalty App", description="Redeem 2,500 pts for one-tier room upgrade."),
        models.Offer(code="DINING50", title="$50 Rooftop Bistro Voucher", offer_type="Loyalty Reward", discount_value=50.0, points_cost=1500, valid_until=today + timedelta(days=90), channel_scope="All Properties", description="Valid at all Nexgile restaurants."),
        models.Offer(code="CORPFLASH", title="Corporate Weekend Bonus 2x Pts", offer_type="Cashback", discount_value=10.0, points_cost=0, valid_until=today + timedelta(days=45), channel_scope="Corporate Portal", description="Double points on Friday–Sunday extensions."),
    ])

    db.add(models.Itinerary(
        guest_id=guests[0].id, trip_name="NYC Executive & Culture Week", destination="New York",
        start_date=today + timedelta(days=2), end_date=today + timedelta(days=6),
        items_json=json.dumps([
            {"day": "Day 1", "time": "15:00", "title": "Contactless Check-In & Digital Key", "location": "Nexgile Grand Manhattan"},
            {"day": "Day 1", "time": "19:30", "title": "Skyline Tasting Dinner", "location": "Le Sommet Bistro, Level 12"},
            {"day": "Day 2", "time": "09:30", "title": "Executive Client Summit", "location": "Midtown Conference Hub"},
            {"day": "Day 3", "time": "14:00", "title": "Private MoMA Guided Tour", "location": "53rd Street, Manhattan"},
        ]),
    ))

    db.add_all([
        models.Message(guest_id=guests[0].id, recipient="maya.patel@example.com", channel="Email", subject="Your Nexgile Digital Key Is Ready", body="Tap your Mobile Super App to unlock Suite 301 upon arrival.", status="Delivered", template_name="pre_arrival"),
        models.Message(guest_id=guests[1].id, recipient="+1-212-555-0148", channel="WhatsApp", subject="Express Checkout Confirmed", body="Your invoice INV-2026-1002 has been emailed. Safe travels!", status="Delivered", template_name="post_stay"),
    ])

    db.add_all([
        models.SavedReport(name="Monthly Executive Revenue Rollup", report_type="revenue", schedule="Weekly (Mon)", created_by="Aarav Mehta"),
        models.SavedReport(name="Corporate VAT Recovery Export", report_type="expenses", schedule="Monthly", created_by="Vikram Kapoor"),
    ])

    db.add_all([
        models.AuditLog(actor="System Bootstrap", role="system", action="SEED_COMPLETE", entity="Database", entity_id="ALL", details="Initialized 34 relational tables with realistic Nexgile-TravAI demonstration data."),
        models.AuditLog(actor="Priya Nair", role="revenue", action="AI_RATE_SYNC", entity="RoomRate", entity_id="ALL", details="Updated dynamic demand index recommendations across 3 flagship properties."),
    ])

    db.commit()
