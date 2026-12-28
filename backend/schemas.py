from datetime import date, datetime
from typing import List, Optional, Any
from pydantic import BaseModel, ConfigDict


class ORMBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# --- Auth ---
class LoginRequest(BaseModel):
    email: str
    password: str


class RoleLoginRequest(BaseModel):
    role_slug: str


class RegisterRequest(BaseModel):
    email: str
    full_name: str
    password: str
    role_slug: str = "guest"


class RoleOut(ORMBase):
    id: int
    name: str
    slug: str
    description: str
    permissions: str


class UserOut(ORMBase):
    id: int
    email: str
    full_name: str
    role_id: int
    property_id: Optional[int] = None
    department: str
    phone: str
    language: str
    currency: str
    timezone: str
    is_active: bool
    avatar_initials: str
    role_name: Optional[str] = None
    role_slug: Optional[str] = None


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    department: Optional[str] = None
    phone: Optional[str] = None
    language: Optional[str] = None
    currency: Optional[str] = None
    timezone: Optional[str] = None
    is_active: Optional[bool] = None
    role_id: Optional[int] = None
    property_id: Optional[int] = None


class UserCreate(BaseModel):
    email: str
    full_name: str
    password: str = "demo123"
    role_id: int
    property_id: Optional[int] = None
    department: str = "Operations"
    phone: str = ""


# --- Properties ---
class PropertyCreate(BaseModel):
    code: str
    name: str
    brand: str = "Nexgile Collection"
    property_type: str = "Hotel"
    city: str
    country: str
    address: str = ""
    star_rating: float = 4.5
    total_floors: int = 6
    currency: str = "USD"
    tax_rate: float = 12.0
    timezone: str = "UTC"
    amenities: str = "WiFi, Pool, Spa, Gym, Restaurant"
    status: str = "Active"
    manager_name: str = ""
    contact_email: str = ""
    contact_phone: str = ""


class PropertyUpdate(BaseModel):
    name: Optional[str] = None
    brand: Optional[str] = None
    property_type: Optional[str] = None
    city: Optional[str] = None
    country: Optional[str] = None
    address: Optional[str] = None
    star_rating: Optional[float] = None
    total_floors: Optional[int] = None
    currency: Optional[str] = None
    tax_rate: Optional[float] = None
    timezone: Optional[str] = None
    amenities: Optional[str] = None
    status: Optional[str] = None
    manager_name: Optional[str] = None
    contact_email: Optional[str] = None
    contact_phone: Optional[str] = None


class PropertyOut(ORMBase):
    id: int
    code: str
    name: str
    brand: str
    property_type: str
    city: str
    country: str
    address: str
    star_rating: float
    total_floors: int
    currency: str
    tax_rate: float
    timezone: str
    amenities: str
    status: str
    manager_name: str
    contact_email: str
    contact_phone: str
    room_count: int = 0
    available_rooms: int = 0
    occupied_rooms: int = 0


# --- Rooms ---
class RoomCreate(BaseModel):
    property_id: int
    room_number: str
    room_type: str
    floor: int = 1
    capacity: int = 2
    bed_type: str = "King"
    base_rate: float
    status: str = "Available"
    amenities: str = "AC, Smart TV, Minibar, WiFi"
    digital_key_enabled: bool = True
    notes: str = ""


class RoomUpdate(BaseModel):
    room_number: Optional[str] = None
    room_type: Optional[str] = None
    floor: Optional[int] = None
    capacity: Optional[int] = None
    bed_type: Optional[str] = None
    base_rate: Optional[float] = None
    status: Optional[str] = None
    amenities: Optional[str] = None
    digital_key_enabled: Optional[bool] = None
    notes: Optional[str] = None


class RoomOut(ORMBase):
    id: int
    property_id: int
    property_name: Optional[str] = None
    room_number: str
    room_type: str
    floor: int
    capacity: int
    bed_type: str
    base_rate: float
    status: str
    amenities: str
    digital_key_enabled: bool
    notes: str


# --- Guests ---
class GuestCreate(BaseModel):
    first_name: str
    last_name: str
    email: str
    phone: str = ""
    nationality: str = "United States"
    id_type: str = "Passport"
    id_number: str = ""
    language_pref: str = "en"
    vip_tier: str = "Standard"
    segment: str = "Leisure"
    preferences: str = ""
    consent_marketing: bool = True
    corporate_account_id: Optional[int] = None


class GuestUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    nationality: Optional[str] = None
    id_type: Optional[str] = None
    id_number: Optional[str] = None
    language_pref: Optional[str] = None
    vip_tier: Optional[str] = None
    segment: Optional[str] = None
    preferences: Optional[str] = None
    consent_marketing: Optional[bool] = None
    churn_risk: Optional[str] = None
    corporate_account_id: Optional[int] = None


class GuestOut(ORMBase):
    id: int
    first_name: str
    last_name: str
    email: str
    phone: str
    nationality: str
    id_type: str
    id_number: str
    language_pref: str
    vip_tier: str
    segment: str
    preferences: str
    consent_marketing: bool
    total_stays: int
    lifetime_value: float
    churn_risk: str
    corporate_account_id: Optional[int] = None
    loyalty_points: Optional[int] = 0
    loyalty_tier: Optional[str] = None


# --- Reservations ---
class ReservationCreate(BaseModel):
    property_id: int
    room_id: Optional[int] = None
    guest_id: int
    channel_id: Optional[int] = None
    corporate_account_id: Optional[int] = None
    check_in_date: date
    check_out_date: date
    adults: int = 2
    children: int = 0
    nightly_rate: Optional[float] = None
    currency: str = "USD"
    special_requests: str = ""
    source: str = "Direct"
    is_group: bool = False


class ReservationUpdate(BaseModel):
    room_id: Optional[int] = None
    check_in_date: Optional[date] = None
    check_out_date: Optional[date] = None
    adults: Optional[int] = None
    children: Optional[int] = None
    status: Optional[str] = None
    approval_status: Optional[str] = None
    nightly_rate: Optional[float] = None
    special_requests: Optional[str] = None
    source: Optional[str] = None


# --- Invoices & Payments ---
class PaymentCreate(BaseModel):
    reservation_id: Optional[int] = None
    invoice_id: Optional[int] = None
    guest_id: Optional[int] = None
    amount: float
    currency: str = "USD"
    payment_method: str = "Credit Card"
    payment_type: str = "Charge"
    status: str = "Completed"
    notes: str = ""


class InvoiceCreate(BaseModel):
    reservation_id: Optional[int] = None
    guest_id: Optional[int] = None
    property_id: Optional[int] = None
    subtotal: float
    tax_rate: float = 12.0
    currency: str = "USD"
    due_date: Optional[date] = None
    notes: str = ""


# --- Housekeeping & Maintenance ---
class HousekeepingCreate(BaseModel):
    property_id: int
    room_id: int
    task_type: str = "Turnover Cleaning"
    assigned_to: str = "Maria Santos"
    priority: str = "Medium"
    status: str = "Pending"
    notes: str = ""


class HousekeepingUpdate(BaseModel):
    task_type: Optional[str] = None
    assigned_to: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    notes: Optional[str] = None


class MaintenanceCreate(BaseModel):
    property_id: int
    room_id: Optional[int] = None
    title: str
    category: str = "HVAC"
    description: str = ""
    priority: str = "Medium"
    assigned_to: str = "David Chen"
    estimated_cost: float = 0.0
    out_of_order: bool = False


class MaintenanceUpdate(BaseModel):
    title: Optional[str] = None
    category: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    assigned_to: Optional[str] = None
    estimated_cost: Optional[float] = None
    out_of_order: Optional[bool] = None


# --- Rates & Channels ---
class RoomRateUpdate(BaseModel):
    active_rate: Optional[float] = None
    min_rate: Optional[float] = None
    max_rate: Optional[float] = None
    override_by: Optional[str] = None
    ai_rationale: Optional[str] = None


class ChannelCreate(BaseModel):
    name: str
    channel_type: str = "OTA"
    commission_rate: float = 15.0
    active_allotment: int = 20
    status: str = "Connected"


class ChannelUpdate(BaseModel):
    commission_rate: Optional[float] = None
    active_allotment: Optional[int] = None
    stop_sell: Optional[bool] = None
    status: Optional[str] = None
    rate_parity_status: Optional[str] = None


# --- Marketplace ---
class TravelPackageCreate(BaseModel):
    title: str
    category: str = "Package"
    destination: str
    provider: str = "Nexgile Marketplace"
    duration: str = "3 Days / 2 Nights"
    price: float
    original_price: Optional[float] = None
    currency: str = "USD"
    available_slots: int = 20
    description: str = ""
    highlights: str = ""


class BookingCreate(BaseModel):
    guest_id: Optional[int] = None
    package_id: Optional[int] = None
    booking_type: str = "Package"
    item_title: str
    provider: str = "Nexgile Marketplace"
    destination: str = ""
    travel_date: Optional[date] = None
    return_date: Optional[date] = None
    travelers: int = 1
    amount: float
    currency: str = "USD"
    notes: str = ""


# --- Loyalty ---
class LoyaltyAdjust(BaseModel):
    tx_type: str  # Earn, Redeem, Cashback, Referral Bonus
    points: int
    description: str = ""
    amount_value: float = 0.0


# --- Corporate & Expenses ---
class CorporateAccountCreate(BaseModel):
    company_name: str
    industry: str = "Technology"
    contact_name: str = ""
    contact_email: str = ""
    annual_budget: float = 150000.0
    policy_max_nightly: float = 350.0
    policy_max_flight: float = 1200.0
    approval_required_above: float = 1000.0
    negotiated_discount: float = 12.0


class ExpenseCreate(BaseModel):
    corporate_account_id: Optional[int] = None
    employee_name: str
    category: str = "Lodging"
    vendor: str = ""
    description: str = ""
    amount: float
    vat_amount: float = 0.0
    currency: str = "USD"
    expense_date: Optional[date] = None
    receipt_ref: str = ""
    payment_card: str = "Corp Visa •••• 4821"


class ExpenseUpdate(BaseModel):
    status: Optional[str] = None
    reconciled: Optional[bool] = None
    policy_check: Optional[str] = None


# --- Concierge, Reviews, Service Requests, Messages ---
class ConciergeSend(BaseModel):
    session_id: str = "default"
    guest_id: Optional[int] = None
    channel: str = "Web Chat"
    language: str = "en"
    message: str


class ReviewCreate(BaseModel):
    property_id: int
    guest_id: Optional[int] = None
    guest_name: str = "Verified Guest"
    source: str = "Direct Survey"
    rating: float
    category: str = "Overall"
    comment: str


class ReviewResponse(BaseModel):
    response_text: str


class ServiceRequestCreate(BaseModel):
    property_id: Optional[int] = None
    guest_id: Optional[int] = None
    room_number: str = ""
    request_type: str = "Room Service"
    details: str
    priority: str = "Medium"


class ServiceRequestUpdate(BaseModel):
    status: Optional[str] = None
    assigned_to: Optional[str] = None
    priority: Optional[str] = None


class OfferCreate(BaseModel):
    code: str
    title: str
    offer_type: str = "Discount"
    discount_value: float = 15.0
    points_cost: int = 0
    valid_until: Optional[date] = None
    channel_scope: str = "All Channels"
    description: str = ""


class MessageSend(BaseModel):
    guest_id: Optional[int] = None
    recipient: str
    channel: str = "Email"
    subject: str = ""
    body: str
    template_name: str = "custom"


class ItineraryCreate(BaseModel):
    guest_id: Optional[int] = None
    trip_name: str
    destination: str
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    items_json: str = "[]"


class SavedReportCreate(BaseModel):
    name: str
    report_type: str
    filters_json: str = "{}"
    schedule: str = "On-demand"
    created_by: str = "Administrator"


class InventoryUpdate(BaseModel):
    quantity: Optional[int] = None
    reorder_level: Optional[int] = None
    status: Optional[str] = None


class TaskCreate(BaseModel):
    title: str
    department: str = "Operations"
    assigned_to: str = "Operations Lead"
    priority: str = "Medium"
    due_date: Optional[date] = None
    notes: str = ""
