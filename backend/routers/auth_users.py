import json
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Header
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
from security import verify_password, hash_password, create_access_token, decode_access_token
from crud import log_audit

router = APIRouter(prefix="/api", tags=["Auth & Users"])


def serialize_user(u: models.User) -> dict:
    return {
        "id": u.id,
        "email": u.email,
        "full_name": u.full_name,
        "role_id": u.role_id,
        "role_name": u.role.name if u.role else "",
        "role_slug": u.role.slug if u.role else "",
        "permissions": json.loads(u.role.permissions) if u.role and u.role.permissions else [],
        "property_id": u.property_id,
        "department": u.department,
        "phone": u.phone,
        "language": u.language,
        "currency": u.currency,
        "timezone": u.timezone,
        "is_active": u.is_active,
        "avatar_initials": u.avatar_initials,
    }


def get_current_user_optional(authorization: Optional[str] = Header(None), db: Session = Depends(get_db)):
    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization.split(" ", 1)[1]
    payload = decode_access_token(token)
    if not payload:
        return None
    return db.query(models.User).filter(models.User.id == payload.get("sub")).first()


@router.get("/roles", response_model=List[schemas.RoleOut])
def list_roles(db: Session = Depends(get_db)):
    return db.query(models.Role).order_by(models.Role.id).all()


@router.get("/auth/demo-accounts")
def demo_accounts(db: Session = Depends(get_db)):
    users = db.query(models.User).order_by(models.User.role_id).all()
    return [
        {
            "email": u.email,
            "full_name": u.full_name,
            "role_name": u.role.name if u.role else "",
            "role_slug": u.role.slug if u.role else "",
            "department": u.department,
            "demo_password": "demo123",
            "avatar_initials": u.avatar_initials,
        }
        for u in users
    ]


@router.post("/auth/login")
def login(payload: schemas.LoginRequest, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == payload.email.strip().lower()).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password. Demo password is 'demo123'.")
    token = create_access_token({"sub": user.id, "role": user.role.slug, "email": user.email})
    log_audit(db, user.full_name, user.role.slug, "LOGIN", "User", user.id, f"Signed in as {user.role.name}")
    db.commit()
    return {"access_token": token, "token_type": "bearer", "user": serialize_user(user)}


@router.post("/auth/role-login")
def role_login(payload: schemas.RoleLoginRequest, db: Session = Depends(get_db)):
    role = db.query(models.Role).filter(models.Role.slug == payload.role_slug).first()
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")
    user = db.query(models.User).filter(models.User.role_id == role.id).first()
    if not user:
        raise HTTPException(status_code=404, detail="No demo user configured for this role")
    token = create_access_token({"sub": user.id, "role": role.slug, "email": user.email})
    log_audit(db, user.full_name, role.slug, "DEMO_LOGIN", "User", user.id, f"Quick demo sign-in as {role.name}")
    db.commit()
    return {"access_token": token, "token_type": "bearer", "user": serialize_user(user)}


@router.post("/auth/register")
def register(payload: schemas.RegisterRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    if db.query(models.User).filter(models.User.email == email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    role = db.query(models.Role).filter(models.Role.slug == payload.role_slug).first()
    if not role:
        role = db.query(models.Role).filter(models.Role.slug == "guest").first()
    initials = "".join(p[0].upper() for p in payload.full_name.split()[:2]) or "NT"
    user = models.User(
        email=email, full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password), role_id=role.id,
        avatar_initials=initials,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token({"sub": user.id, "role": role.slug, "email": user.email})
    return {"access_token": token, "token_type": "bearer", "user": serialize_user(user)}


@router.get("/auth/me")
def me(current_user: Optional[models.User] = Depends(get_current_user_optional)):
    if not current_user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return serialize_user(current_user)


@router.get("/users")
def list_users(db: Session = Depends(get_db)):
    users = db.query(models.User).order_by(models.User.id).all()
    return [serialize_user(u) for u in users]


@router.post("/users")
def create_user(payload: schemas.UserCreate, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    if db.query(models.User).filter(models.User.email == email).first():
        raise HTTPException(status_code=400, detail="Email already exists")
    initials = "".join(p[0].upper() for p in payload.full_name.split()[:2]) or "NT"
    u = models.User(
        email=email, full_name=payload.full_name, password_hash=hash_password(payload.password),
        role_id=payload.role_id, property_id=payload.property_id, department=payload.department,
        phone=payload.phone, avatar_initials=initials,
    )
    db.add(u)
    db.commit()
    db.refresh(u)
    return serialize_user(u)


@router.put("/users/{user_id}")
def update_user(user_id: int, payload: schemas.UserUpdate, db: Session = Depends(get_db)):
    u = db.query(models.User).filter(models.User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(u, k, v)
    db.commit()
    db.refresh(u)
    return serialize_user(u)


@router.delete("/users/{user_id}")
def delete_user(user_id: int, db: Session = Depends(get_db)):
    u = db.query(models.User).filter(models.User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    db.delete(u)
    db.commit()
    return {"status": "deleted", "id": user_id}
