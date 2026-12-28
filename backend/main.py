from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import Base, engine, SessionLocal
import models  # noqa: F401 - ensures all tables register on Base
from seed import seed_database
from routers import auth_users, pms, analytics, distribution, marketplace_loyalty, enterprise_concierge


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="Nexgile-TravAI API",
    description="AI-Powered Travel & Hospitality Management Portal REST API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "*",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_users.router)
app.include_router(pms.router)
app.include_router(analytics.router)
app.include_router(distribution.router)
app.include_router(marketplace_loyalty.router)
app.include_router(enterprise_concierge.router)


@app.get("/")
def root():
    return {
        "name": "Nexgile-TravAI API",
        "status": "running",
        "docs": "/docs",
        "tables": len(Base.metadata.tables),
    }


@app.get("/api/health")
def health():
    return {"status": "healthy", "database": "sqlite", "tables": sorted(Base.metadata.tables.keys())}
