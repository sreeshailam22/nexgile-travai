from datetime import datetime
from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import relationship
from database import Base


def utcnow():
    return datetime.utcnow()


class TimestampMixin:
    created_at = Column(DateTime, default=utcnow, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)


# 1. Roles
class Role(Base, TimestampMixin):
    __tablename__ = "roles"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(80), unique=True, nullable=False, index=True)
    slug = Column(String(60), unique=True, nullable=False, index=True)
    description = Column(Text, default="")
    permissions = Column(Text, default="[]")  # JSON string
    users = relationship("User", back_populates="role")


# 2. Users
class User(Base, TimestampMixin):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(120), unique=True, nullable=False, index=True)
    full_name = Column(String(120), nullable=False)
    password_hash = Column(String(256), nullable=False)
    role_id = Column(Integer, ForeignKey("roles.id"), nullable=False)
    property_id = Column(Integer, ForeignKey("properties.id"), nullable=True)
    department = Column(String(80), default="Operations")
    phone = Column(String(40), default="")
    language = Column(String(16), default="en")
    currency = Column(String(10), default="USD")
    timezone = Column(String(60), default="UTC")
    is_active = Column(Boolean, default=True)
    avatar_initials = Column(String(8), default="NT")

    role = relationship("Role", back_populates="users")
    assigned_property = relationship("Property", foreign_keys=[property_id])


# 3. Properties
class Property(Base, TimestampMixin):
    __tablename__ = "properties"
    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(20), unique=True, nullable=False, index=True)
    name = Column(String(140), nullable=False)
    brand = Column(String(100), default="Nexgile Collection")
    property_type = Column(String(60), default="Hotel")
    city = Column(String(80), nullable=False)
    country = Column(String(80), nullable=False)
    address = Column(String(220), default="")
    star_rating = Column(Float, default=4.5)
    total_floors = Column(Integer, default=6)
    currency = Column(String(10), default="USD")
    tax_rate = Column(Float, default=12.0)  # percentage
    timezone = Column(String(60), default="UTC")
    amenities = Column(Text, default="WiFi, Pool, Spa, Gym, Restaurant, Airport Shuttle")
    status = Column(String(40), default="Active")
    manager_name = Column(String(100), default="")
    contact_email = Column(String(120), default="")
    contact_phone = Column(String(40), default="")

    rooms = relationship("Room", back_populates="property", cascade="all, delete-orphan")
    reservations = relationship("Reservation", back_populates="property")


# 4. Rooms
class Room(Base, TimestampMixin):
    __tablename__ = "rooms"
    id = Column(Integer, primary_key=True, index=True)
    property_id = Column(Integer, ForeignKey("properties.id"), nullable=False, index=True)
    room_number = Column(String(20), nullable=False)
    room_type = Column(String(60), nullable=False)  # Standard, Deluxe, Executive Suite, Presidential Suite, Villa
    floor = Column(Integer, default=1)
    capacity = Column(Integer, default=2)
    bed_type = Column(String(40), default="King")
    base_rate = Column(Float, nullable=False)
    status = Column(String(30), default="Available", index=True)  # Available, Occupied, Cleaning, Maintenance, Out of Order
    amenities = Column(Text, default="AC, Smart TV, Minibar, WiFi")
    digital_key_enabled = Column(Boolean, default=True)
    notes = Column(Text, default="")

    property = relationship("Property", back_populates="rooms")
    reservations = relationship("Reservation", back_populates="room")
    housekeeping_tasks = relationship("HousekeepingTask", back_populates="room")
    maintenance_requests = relationship("MaintenanceRequest", back_populates="room")


# 5. Corporate Accounts
class CorporateAccount(Base, TimestampMixin):
    __tablename__ = "corporate_accounts"
    id = Column(Integer, primary_key=True, index=True)
    company_name = Column(String(140), nullable=False, unique=True)
    industry = Column(String(80), default="Technology")
    contact_name = Column(String(100), default="")
    contact_email = Column(String(120), default="")
    tax_id = Column(String(60), default="")
    annual_budget = Column(Float, default=150000.0)
    spent_amount = Column(Float, default=0.0)
    policy_max_nightly = Column(Float, default=350.0)
    policy_max_flight = Column(Float, default=1200.0)
    approval_required_above = Column(Float, default=1000.0)
    preferred_vendors = Column(Text, default="Nexgile Grand Hotels, SkyLink Air, DrivePro Rentals")
    negotiated_discount = Column(Float, default=12.0)  # %
    status = Column(String(30), default="Active")


# 6. Guests
class Guest(Base, TimestampMixin):
    __tablename__ = "guests"
    id = Column(Integer, primary_key=True, index=True)
    first_name = Column(String(80), nullable=False)
    last_name = Column(String(80), nullable=False)
    email = Column(String(120), unique=True, nullable=False, index=True)
    phone = Column(String(40), default="")
    nationality = Column(String(60), default="United States")
    id_type = Column(String(40), default="Passport")
    id_number = Column(String(60), default="")
    language_pref = Column(String(20), default="en")
    vip_tier = Column(String(30), default="Standard")  # Standard, Silver, Gold, Platinum, VIP
    segment = Column(String(40), default="Leisure")  # Leisure, Business, Group, Family, Luxury
    preferences = Column(Text, default="")
    consent_marketing = Column(Boolean, default=True)
    total_stays = Column(Integer, default=0)
    lifetime_value = Column(Float, default=0.0)
    churn_risk = Column(String(20), default="Low")  # Low, Medium, High
    corporate_account_id = Column(Integer, ForeignKey("corporate_accounts.id"), nullable=True)

    reservations = relationship("Reservation", back_populates="guest")
    loyalty_account = relationship("LoyaltyAccount", back_populates="guest", uselist=False)


# 7. Channels
class Channel(Base, TimestampMixin):
    __tablename__ = "channels"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    channel_type = Column(String(50), default="OTA")  # Direct, OTA, GDS, Metasearch, Corporate, Travel Agent
    commission_rate = Column(Float, default=15.0)
    status = Column(String(30), default="Connected")  # Connected, Syncing, Warning, Paused
    rate_parity_status = Column(String(30), default="In Parity")  # In Parity, Variance, Alert
    active_allotment = Column(Integer, default=20)
    stop_sell = Column(Boolean, default=False)
    bookings_count = Column(Integer, default=0)
    gross_revenue = Column(Float, default=0.0)
    cancellation_rate = Column(Float, default=4.5)
    last_synced_at = Column(DateTime, default=utcnow)
    error_queue_count = Column(Integer, default=0)


# 8. Reservations
class Reservation(Base, TimestampMixin):
    __tablename__ = "reservations"
    id = Column(Integer, primary_key=True, index=True)
    confirmation_code = Column(String(32), unique=True, nullable=False, index=True)
    property_id = Column(Integer, ForeignKey("properties.id"), nullable=False)
    room_id = Column(Integer, ForeignKey("rooms.id"), nullable=True)
    guest_id = Column(Integer, ForeignKey("guests.id"), nullable=False)
    channel_id = Column(Integer, ForeignKey("channels.id"), nullable=True)
    corporate_account_id = Column(Integer, ForeignKey("corporate_accounts.id"), nullable=True)
    check_in_date = Column(Date, nullable=False)
    check_out_date = Column(Date, nullable=False)
    adults = Column(Integer, default=2)
    children = Column(Integer, default=0)
    status = Column(String(30), default="Confirmed", index=True)  # Pending, Confirmed, Checked-In, Checked-Out, Cancelled, No-Show
    approval_status = Column(String(30), default="Approved")  # Approved, Pending Approval, Rejected
    nightly_rate = Column(Float, nullable=False)
    tax_amount = Column(Float, default=0.0)
    total_amount = Column(Float, nullable=False)
    currency = Column(String(10), default="USD")
    special_requests = Column(Text, default="")
    source = Column(String(60), default="Direct")
    digital_key_code = Column(String(24), default="")
    is_group = Column(Boolean, default=False)
    checked_in_at = Column(DateTime, nullable=True)
    checked_out_at = Column(DateTime, nullable=True)

    property = relationship("Property", back_populates="reservations")
    room = relationship("Room", back_populates="reservations")
    guest = relationship("Guest", back_populates="reservations")
    channel = relationship("Channel")
    payments = relationship("Payment", back_populates="reservation")
    invoices = relationship("Invoice", back_populates="reservation")


# 9. Invoices
class Invoice(Base, TimestampMixin):
    __tablename__ = "invoices"
    id = Column(Integer, primary_key=True, index=True)
    invoice_number = Column(String(40), unique=True, nullable=False, index=True)
    reservation_id = Column(Integer, ForeignKey("reservations.id"), nullable=True)
    guest_id = Column(Integer, ForeignKey("guests.id"), nullable=True)
    property_id = Column(Integer, ForeignKey("properties.id"), nullable=True)
    subtotal = Column(Float, default=0.0)
    tax_rate = Column(Float, default=12.0)
    tax_amount = Column(Float, default=0.0)
    total_amount = Column(Float, default=0.0)
    paid_amount = Column(Float, default=0.0)
    currency = Column(String(10), default="USD")
    status = Column(String(30), default="Issued")  # Draft, Issued, Partial, Paid, Refunded, Overdue
    due_date = Column(Date, nullable=True)
    notes = Column(Text, default="")

    reservation = relationship("Reservation", back_populates="invoices")
    guest = relationship("Guest")


# 10. Payments
class Payment(Base, TimestampMixin):
    __tablename__ = "payments"
    id = Column(Integer, primary_key=True, index=True)
    transaction_ref = Column(String(40), unique=True, nullable=False, index=True)
    reservation_id = Column(Integer, ForeignKey("reservations.id"), nullable=True)
    invoice_id = Column(Integer, ForeignKey("invoices.id"), nullable=True)
    guest_id = Column(Integer, ForeignKey("guests.id"), nullable=True)
    amount = Column(Float, nullable=False)
    currency = Column(String(10), default="USD")
    payment_method = Column(String(50), default="Credit Card")  # Credit Card, Debit Card, Wire Transfer, Digital Wallet, Corporate Card, Cash, UPI
    payment_type = Column(String(30), default="Charge")  # Charge, Deposit, Refund
    status = Column(String(30), default="Completed")  # Pending, Completed, Failed, Refunded
    reconciled = Column(Boolean, default=True)
    notes = Column(Text, default="")
    paid_at = Column(DateTime, default=utcnow)

    reservation = relationship("Reservation", back_populates="payments")
    invoice = relationship("Invoice")
    guest = relationship("Guest")


# 11. Housekeeping Tasks
class HousekeepingTask(Base, TimestampMixin):
    __tablename__ = "housekeeping_tasks"
    id = Column(Integer, primary_key=True, index=True)
    property_id = Column(Integer, ForeignKey("properties.id"), nullable=False)
    room_id = Column(Integer, ForeignKey("rooms.id"), nullable=False)
    task_type = Column(String(50), default="Turnover Cleaning")  # Turnover Cleaning, Deep Clean, Turndown, Inspection, Linen Change
    assigned_to = Column(String(100), default="Maria Santos")
    priority = Column(String(20), default="Medium")  # Low, Medium, High, Urgent
    status = Column(String(30), default="Pending")  # Pending, In Progress, Inspected, Completed
    scheduled_for = Column(DateTime, default=utcnow)
    completed_at = Column(DateTime, nullable=True)
    notes = Column(Text, default="")

    room = relationship("Room", back_populates="housekeeping_tasks")
    property = relationship("Property")


# 12. Maintenance Requests
class MaintenanceRequest(Base, TimestampMixin):
    __tablename__ = "maintenance_requests"
    id = Column(Integer, primary_key=True, index=True)
    property_id = Column(Integer, ForeignKey("properties.id"), nullable=False)
    room_id = Column(Integer, ForeignKey("rooms.id"), nullable=True)
    title = Column(String(140), nullable=False)
    category = Column(String(50), default="HVAC")  # HVAC, Plumbing, Electrical, Furniture, IoT/Key, General
    description = Column(Text, default="")
    priority = Column(String(20), default="Medium")
    status = Column(String(30), default="Open")  # Open, In Progress, Resolved, Closed
    assigned_to = Column(String(100), default="David Chen")
    estimated_cost = Column(Float, default=0.0)
    out_of_order = Column(Boolean, default=False)
    resolved_at = Column(DateTime, nullable=True)

    room = relationship("Room", back_populates="maintenance_requests")
    property = relationship("Property")


# 13. Room Rates (Dynamic Pricing & Competitor Rate Monitoring)
class RoomRate(Base, TimestampMixin):
    __tablename__ = "room_rates"
    id = Column(Integer, primary_key=True, index=True)
    property_id = Column(Integer, ForeignKey("properties.id"), nullable=False)
    room_type = Column(String(60), nullable=False)
    rate_plan = Column(String(60), default="Best Available Rate")
    base_rate = Column(Float, nullable=False)
    recommended_rate = Column(Float, nullable=False)
    active_rate = Column(Float, nullable=False)
    min_rate = Column(Float, default=80.0)
    max_rate = Column(Float, default=1500.0)
    competitor_avg_rate = Column(Float, default=200.0)
    demand_index = Column(Float, default=1.0)  # 0.7 - 1.5
    occupancy_forecast = Column(Float, default=72.0)
    ai_rationale = Column(Text, default="Standard seasonal demand baseline.")
    override_by = Column(String(100), nullable=True)
    effective_date = Column(Date, nullable=True)

    property = relationship("Property")


# 14. Travel Packages
class TravelPackage(Base, TimestampMixin):
    __tablename__ = "travel_packages"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(160), nullable=False)
    category = Column(String(50), default="Package")  # Package, Hotel, Flight, Car Rental, Restaurant, Activity, Tour, Transfer
    destination = Column(String(100), nullable=False)
    provider = Column(String(100), default="Nexgile Marketplace")
    duration = Column(String(60), default="3 Days / 2 Nights")
    price = Column(Float, nullable=False)
    original_price = Column(Float, nullable=True)
    currency = Column(String(10), default="USD")
    rating = Column(Float, default=4.7)
    available_slots = Column(Integer, default=25)
    description = Column(Text, default="")
    highlights = Column(Text, default="")
    image_tag = Column(String(40), default="resort")
    is_featured = Column(Boolean, default=False)


# 15. Bookings (Travel Marketplace unified bookings / PNR)
class Booking(Base, TimestampMixin):
    __tablename__ = "bookings"
    id = Column(Integer, primary_key=True, index=True)
    pnr_code = Column(String(32), unique=True, nullable=False, index=True)
    guest_id = Column(Integer, ForeignKey("guests.id"), nullable=True)
    package_id = Column(Integer, ForeignKey("travel_packages.id"), nullable=True)
    booking_type = Column(String(40), default="Package")  # Hotel, Flight, Car Rental, Restaurant, Activity, Tour, Transfer, Package
    item_title = Column(String(180), nullable=False)
    provider = Column(String(100), default="Nexgile Marketplace")
    destination = Column(String(100), default="")
    travel_date = Column(Date, nullable=True)
    return_date = Column(Date, nullable=True)
    travelers = Column(Integer, default=1)
    amount = Column(Float, nullable=False)
    tax_amount = Column(Float, default=0.0)
    total_amount = Column(Float, nullable=False)
    currency = Column(String(10), default="USD")
    status = Column(String(30), default="Confirmed")  # Held, Confirmed, Cancelled, Refunded, Completed
    refund_amount = Column(Float, default=0.0)
    voucher_code = Column(String(40), default="")
    notes = Column(Text, default="")

    guest = relationship("Guest")
    package = relationship("TravelPackage")


# 16. Loyalty Accounts
class LoyaltyAccount(Base, TimestampMixin):
    __tablename__ = "loyalty_accounts"
    id = Column(Integer, primary_key=True, index=True)
    guest_id = Column(Integer, ForeignKey("guests.id"), unique=True, nullable=False)
    member_number = Column(String(40), unique=True, nullable=False)
    tier = Column(String(30), default="Silver")  # Bronze, Silver, Gold, Platinum, Diamond
    points_balance = Column(Integer, default=0)
    lifetime_points = Column(Integer, default=0)
    wallet_balance = Column(Float, default=0.0)
    cashback_earned = Column(Float, default=0.0)
    referral_code = Column(String(30), default="")
    referrals_count = Column(Integer, default=0)
    saved_places = Column(Text, default="Paris, Tokyo, Maldives, Santorini")
    travel_documents = Column(Text, default="Passport (Valid 2031), Visa Schengen, Travel Insurance #NT-9921")

    guest = relationship("Guest", back_populates="loyalty_account")
    transactions = relationship("LoyaltyTransaction", back_populates="account", cascade="all, delete-orphan")


# 17. Loyalty Transactions
class LoyaltyTransaction(Base, TimestampMixin):
    __tablename__ = "loyalty_transactions"
    id = Column(Integer, primary_key=True, index=True)
    account_id = Column(Integer, ForeignKey("loyalty_accounts.id"), nullable=False)
    tx_type = Column(String(30), nullable=False)  # Earn, Redeem, Cashback, Referral Bonus, Adjustment
    points = Column(Integer, nullable=False)
    amount_value = Column(Float, default=0.0)
    description = Column(String(200), default="")
    reference_code = Column(String(50), default="")

    account = relationship("LoyaltyAccount", back_populates="transactions")


# 18. Expenses (Enterprise Corporate Travel)
class Expense(Base, TimestampMixin):
    __tablename__ = "expenses"
    id = Column(Integer, primary_key=True, index=True)
    corporate_account_id = Column(Integer, ForeignKey("corporate_accounts.id"), nullable=True)
    employee_name = Column(String(120), nullable=False)
    category = Column(String(50), default="Lodging")  # Lodging, Flight, Meals, Ground Transport, Conference, Misc
    vendor = Column(String(120), default="")
    description = Column(String(220), default="")
    amount = Column(Float, nullable=False)
    vat_amount = Column(Float, default=0.0)
    currency = Column(String(10), default="USD")
    expense_date = Column(Date, nullable=True)
    receipt_ref = Column(String(60), default="")
    payment_card = Column(String(40), default="Corp Visa •••• 4821")
    policy_check = Column(String(30), default="Compliant")  # Compliant, Warning, Exception
    reconciled = Column(Boolean, default=False)
    status = Column(String(30), default="Pending")  # Pending, Approved, Rejected, Reimbursed

    corporate_account = relationship("CorporateAccount")


# 19. Notifications
class Notification(Base, TimestampMixin):
    __tablename__ = "notifications"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    title = Column(String(160), nullable=False)
    message = Column(Text, nullable=False)
    channel = Column(String(30), default="In-App")  # In-App, Email, SMS, WhatsApp, Push
    category = Column(String(40), default="Operations")  # Booking, Payment, Service, Alert, Loyalty, Disruption
    severity = Column(String(20), default="Info")  # Info, Success, Warning, Critical
    delivery_status = Column(String(30), default="Delivered")
    is_read = Column(Boolean, default=False)


# 20. Reviews
class Review(Base, TimestampMixin):
    __tablename__ = "reviews"
    id = Column(Integer, primary_key=True, index=True)
    property_id = Column(Integer, ForeignKey("properties.id"), nullable=False)
    guest_id = Column(Integer, ForeignKey("guests.id"), nullable=True)
    guest_name = Column(String(120), default="Verified Guest")
    source = Column(String(50), default="Direct Survey")  # Direct Survey, TripAdvisor, Google, Booking.com
    rating = Column(Float, nullable=False)
    sentiment = Column(String(30), default="Positive")  # Positive, Neutral, Negative
    category = Column(String(50), default="Overall")  # Cleanliness, Service, Location, Value, Amenities, Overall
    comment = Column(Text, default="")
    response_text = Column(Text, default="")
    responded_at = Column(DateTime, nullable=True)

    property = relationship("Property")


# 21. Concierge Messages
class ConciergeMessage(Base, TimestampMixin):
    __tablename__ = "concierge_messages"
    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String(60), default="default", index=True)
    guest_id = Column(Integer, ForeignKey("guests.id"), nullable=True)
    sender = Column(String(20), nullable=False)  # user, assistant, staff
    channel = Column(String(30), default="Web Chat")  # Web Chat, WhatsApp, SMS, Email, Voice
    language = Column(String(20), default="en")
    message = Column(Text, nullable=False)
    intent = Column(String(60), default="general")
    confidence = Column(Float, default=0.92)
    escalated_to_staff = Column(Boolean, default=False)


# 22. Availability
class Availability(Base, TimestampMixin):
    __tablename__ = "availability"
    id = Column(Integer, primary_key=True, index=True)
    property_id = Column(Integer, ForeignKey("properties.id"), nullable=False)
    room_type = Column(String(60), nullable=False)
    date = Column(Date, nullable=False)
    total_units = Column(Integer, default=10)
    booked_units = Column(Integer, default=0)
    allotted_units = Column(Integer, default=10)
    stop_sell = Column(Boolean, default=False)
    min_stay = Column(Integer, default=1)


# 23. Inventory (Supplies & Central Allotment)
class Inventory(Base, TimestampMixin):
    __tablename__ = "inventory"
    id = Column(Integer, primary_key=True, index=True)
    property_id = Column(Integer, ForeignKey("properties.id"), nullable=True)
    sku = Column(String(40), unique=True, nullable=False)
    item_name = Column(String(120), nullable=False)
    category = Column(String(60), default="Housekeeping")  # Housekeeping, F&B, Amenities, Maintenance, Room Block
    quantity = Column(Integer, default=0)
    reorder_level = Column(Integer, default=20)
    unit = Column(String(30), default="pcs")
    unit_cost = Column(Float, default=5.0)
    status = Column(String(30), default="In Stock")  # In Stock, Low Stock, Out of Stock


# 24. Suppliers
class Supplier(Base, TimestampMixin):
    __tablename__ = "suppliers"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(140), nullable=False, unique=True)
    supplier_type = Column(String(60), default="Bedbank")  # Airline, Hotel Chain, Bedbank, Car Rental, Tours, Linen, F&B
    contact_email = Column(String(120), default="")
    api_status = Column(String(30), default="Active")
    rating = Column(Float, default=4.5)
    country = Column(String(60), default="Global")


# 25. Products
class Product(Base, TimestampMixin):
    __tablename__ = "products"
    id = Column(Integer, primary_key=True, index=True)
    supplier_id = Column(Integer, ForeignKey("suppliers.id"), nullable=True)
    name = Column(String(140), nullable=False)
    product_type = Column(String(50), default="Room Add-on")  # Room Add-on, Dining, Spa, Transfer, Excursion, Insurance
    price = Column(Float, default=50.0)
    currency = Column(String(10), default="USD")
    active = Column(Boolean, default=True)
    description = Column(Text, default="")


# 26. Commissions
class Commission(Base, TimestampMixin):
    __tablename__ = "commissions"
    id = Column(Integer, primary_key=True, index=True)
    channel_id = Column(Integer, ForeignKey("channels.id"), nullable=True)
    supplier_id = Column(Integer, ForeignKey("suppliers.id"), nullable=True)
    booking_ref = Column(String(40), default="")
    gross_amount = Column(Float, default=0.0)
    commission_rate = Column(Float, default=15.0)
    commission_amount = Column(Float, default=0.0)
    net_revenue = Column(Float, default=0.0)
    status = Column(String(30), default="Pending")  # Pending, Settled, Disputed


# 27. Contracts
class Contract(Base, TimestampMixin):
    __tablename__ = "contracts"
    id = Column(Integer, primary_key=True, index=True)
    partner_name = Column(String(140), nullable=False)
    contract_type = Column(String(60), default="OTA Agreement")  # OTA Agreement, Corporate Rate, Supplier SLA, Group Block
    start_date = Column(Date, nullable=True)
    end_date = Column(Date, nullable=True)
    value = Column(Float, default=0.0)
    terms_summary = Column(Text, default="")
    status = Column(String(30), default="Active")


# 28. Tasks (General operational tasks)
class Task(Base, TimestampMixin):
    __tablename__ = "tasks"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(160), nullable=False)
    department = Column(String(60), default="Operations")
    assigned_to = Column(String(100), default="Unassigned")
    priority = Column(String(20), default="Medium")
    status = Column(String(30), default="Open")
    due_date = Column(Date, nullable=True)
    notes = Column(Text, default="")


# 29. Service Requests (Room service, concierge escalations, guest requests)
class ServiceRequest(Base, TimestampMixin):
    __tablename__ = "service_requests"
    id = Column(Integer, primary_key=True, index=True)
    property_id = Column(Integer, ForeignKey("properties.id"), nullable=True)
    guest_id = Column(Integer, ForeignKey("guests.id"), nullable=True)
    room_number = Column(String(20), default="")
    request_type = Column(String(60), default="Room Service")  # Room Service, Wake-up Call, Extra Towels, Airport Pickup, Late Checkout, Complaint
    details = Column(Text, default="")
    priority = Column(String(20), default="Medium")
    status = Column(String(30), default="Open")  # Open, In Progress, Fulfilled, Cancelled
    assigned_to = Column(String(100), default="Concierge Desk")


# 30. Offers (Promotions & Loyalty Rewards)
class Offer(Base, TimestampMixin):
    __tablename__ = "offers"
    id = Column(Integer, primary_key=True, index=True)
    code = Column(String(40), unique=True, nullable=False)
    title = Column(String(140), nullable=False)
    offer_type = Column(String(40), default="Discount")  # Discount, Loyalty Reward, Package Deal, Cashback, Corporate Perk
    discount_value = Column(Float, default=15.0)
    points_cost = Column(Integer, default=0)
    valid_until = Column(Date, nullable=True)
    channel_scope = Column(String(80), default="All Channels")
    description = Column(Text, default="")
    active = Column(Boolean, default=True)


# 31. Itineraries (Guest trip itineraries)
class Itinerary(Base, TimestampMixin):
    __tablename__ = "itineraries"
    id = Column(Integer, primary_key=True, index=True)
    guest_id = Column(Integer, ForeignKey("guests.id"), nullable=True)
    trip_name = Column(String(160), nullable=False)
    destination = Column(String(100), nullable=False)
    start_date = Column(Date, nullable=True)
    end_date = Column(Date, nullable=True)
    items_json = Column(Text, default="[]")  # JSON list of day/time/activity/location
    status = Column(String(30), default="Upcoming")  # Upcoming, Active, Completed


# 32. Messages (Omnichannel staff-guest log: SMS/WhatsApp/Email simulation)
class Message(Base, TimestampMixin):
    __tablename__ = "messages"
    id = Column(Integer, primary_key=True, index=True)
    guest_id = Column(Integer, ForeignKey("guests.id"), nullable=True)
    recipient = Column(String(140), nullable=False)
    channel = Column(String(30), default="Email")  # Email, SMS, WhatsApp, Push
    subject = Column(String(160), default="")
    body = Column(Text, nullable=False)
    status = Column(String(30), default="Sent")  # Queued, Sent, Delivered, Failed
    template_name = Column(String(60), default="custom")


# 33. Audit Logs
class AuditLog(Base):
    __tablename__ = "audit_logs"
    id = Column(Integer, primary_key=True, index=True)
    actor = Column(String(120), default="System")
    role = Column(String(60), default="system")
    action = Column(String(100), nullable=False)
    entity = Column(String(60), nullable=False)
    entity_id = Column(String(40), default="")
    details = Column(Text, default="")
    created_at = Column(DateTime, default=utcnow, nullable=False)


# 34. Saved Reports
class SavedReport(Base, TimestampMixin):
    __tablename__ = "saved_reports"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(140), nullable=False)
    report_type = Column(String(60), nullable=False)  # reservations, revenue, expenses, guests, payments, channels, loyalty
    filters_json = Column(Text, default="{}")
    schedule = Column(String(40), default="On-demand")
    created_by = Column(String(120), default="Administrator")
