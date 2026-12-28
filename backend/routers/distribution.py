from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
from crud import log_audit, add_notification

router = APIRouter(prefix="/api", tags=["Distribution & Operations"])


@router.get("/channels")
def list_channels(db: Session = Depends(get_db)):
    return db.query(models.Channel).order_by(models.Channel.gross_revenue.desc()).all()


@router.post("/channels")
def create_channel(payload: schemas.ChannelCreate, db: Session = Depends(get_db)):
    ch = models.Channel(**payload.model_dump())
    db.add(ch)
    db.commit()
    db.refresh(ch)
    return ch


@router.put("/channels/{channel_id}")
def update_channel(channel_id: int, payload: schemas.ChannelUpdate, db: Session = Depends(get_db)):
    ch = db.query(models.Channel).filter(models.Channel.id == channel_id).first()
    if not ch:
        raise HTTPException(status_code=404, detail="Channel not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(ch, k, v)
    log_audit(db, "Channel Manager", "reservations", "UPDATE_CHANNEL", "Channel", ch.name, f"StopSell={ch.stop_sell}, Allotment={ch.active_allotment}")
    db.commit()
    db.refresh(ch)
    return ch


@router.post("/channels/{channel_id}/sync")
def sync_channel(channel_id: int, db: Session = Depends(get_db)):
    ch = db.query(models.Channel).filter(models.Channel.id == channel_id).first()
    if not ch:
        raise HTTPException(status_code=404, detail="Channel not found")
    ch.last_synced_at = datetime.utcnow()
    ch.status = "Connected"
    ch.rate_parity_status = "In Parity"
    ch.error_queue_count = 0
    add_notification(db, "Channel Synced", f"{ch.name} inventory & rates synced with zero errors.", "Operations", "In-App", "Success")
    log_audit(db, "Channel Sync", "system", "CHANNEL_SYNC", "Channel", ch.name, "Cleared retry queue & restored parity")
    db.commit()
    db.refresh(ch)
    return ch


@router.post("/channels/sync-all")
def sync_all_channels(db: Session = Depends(get_db)):
    channels = db.query(models.Channel).all()
    for ch in channels:
        ch.last_synced_at = datetime.utcnow()
        ch.status = "Connected"
        ch.rate_parity_status = "In Parity"
        ch.error_queue_count = 0
    log_audit(db, "Channel Manager", "reservations", "SYNC_ALL_CHANNELS", "Channel", "ALL", f"Synced {len(channels)} channels")
    db.commit()
    return {"synced": len(channels), "status": "ok"}


@router.get("/availability")
def list_availability(db: Session = Depends(get_db)):
    return db.query(models.Availability).order_by(models.Availability.date, models.Availability.room_type).all()


@router.get("/inventory")
def list_inventory(db: Session = Depends(get_db)):
    return db.query(models.Inventory).order_by(models.Inventory.id).all()


@router.put("/inventory/{item_id}")
def update_inventory(item_id: int, payload: schemas.InventoryUpdate, db: Session = Depends(get_db)):
    item = db.query(models.Inventory).filter(models.Inventory.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Inventory item not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(item, k, v)
    item.status = "Out of Stock" if item.quantity <= 0 else ("Low Stock" if item.quantity <= item.reorder_level else "In Stock")
    db.commit()
    db.refresh(item)
    return item


@router.get("/suppliers")
def list_suppliers(db: Session = Depends(get_db)):
    return db.query(models.Supplier).all()


@router.get("/products")
def list_products(db: Session = Depends(get_db)):
    return db.query(models.Product).all()


@router.get("/commissions")
def list_commissions(db: Session = Depends(get_db)):
    return db.query(models.Commission).all()


@router.get("/contracts")
def list_contracts(db: Session = Depends(get_db)):
    return db.query(models.Contract).all()


@router.get("/tasks")
def list_tasks(db: Session = Depends(get_db)):
    return db.query(models.Task).order_by(models.Task.id.desc()).all()


@router.post("/tasks")
def create_task(payload: schemas.TaskCreate, db: Session = Depends(get_db)):
    t = models.Task(**payload.model_dump())
    db.add(t)
    db.commit()
    db.refresh(t)
    return t
