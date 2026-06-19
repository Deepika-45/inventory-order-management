from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
from typing import List

from .database import engine, Base, get_db
from . import crud, schemas, models
from .seed import seed_data

# Create database tables (useful for development/sqlite testing, for PostgreSQL migrations are ideal but auto-create works perfectly for this assessment)
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Inventory & Order Management API",
    description="Backend API for managing products, customers, orders, and stock levels.",
    version="1.0.0"
)

@app.on_event("startup")
def startup_event():
    try:
        seed_data()
    except Exception as e:
        print(f"Startup seeding skipped or failed: {e}")


# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def root_route():
    return {
        "status": "healthy",
        "message": "Inventory & Order Management API is online",
        "documentation": "/docs"
    }

# --- Exception Handlers ---
@app.exception_handler(crud.EntityNotFoundException)
def handle_entity_not_found(request, exc: crud.EntityNotFoundException):
    return JSONResponse(
        status_code=status.HTTP_404_NOT_FOUND,
        content={"detail": str(exc), "error_type": "NOT_FOUND"}
    )

@app.exception_handler(crud.DuplicateSKUException)
def handle_duplicate_sku(request, exc: crud.DuplicateSKUException):
    return JSONResponse(
        status_code=status.HTTP_400_BAD_REQUEST,
        content={"detail": str(exc), "error_type": "DUPLICATE_SKU"}
    )

@app.exception_handler(crud.DuplicateEmailException)
def handle_duplicate_email(request, exc: crud.DuplicateEmailException):
    return JSONResponse(
        status_code=status.HTTP_400_BAD_REQUEST,
        content={"detail": str(exc), "error_type": "DUPLICATE_EMAIL"}
    )

@app.exception_handler(crud.InsufficientStockException)
def handle_insufficient_stock(request, exc: crud.InsufficientStockException):
    return JSONResponse(
        status_code=status.HTTP_400_BAD_REQUEST,
        content={
            "detail": str(exc),
            "error_type": "INSUFFICIENT_STOCK",
            "product_id": exc.product_id,
            "product_name": exc.product_name,
            "requested": exc.requested,
            "available": exc.available
        }
    )

# --- Dashboard Endpoint ---
@app.get("/dashboard/summary", response_model=dict)
def get_dashboard_summary(db: Session = Depends(get_db)):
    products = db.query(models.Product).all()
    customers_count = db.query(models.Customer).count()
    orders = db.query(models.Order).all()
    orders_count = len(orders)
    
    total_products = len(products)
    
    # Low stock threshold is defined as quantity <= 10
    low_stock = [
        schemas.ProductResponse.model_validate(p)
        for p in products if p.quantity <= 10
    ]
    
    # Advanced metrics calculation
    total_inventory_value = sum(p.price * p.quantity for p in products)
    total_revenue = sum(o.total_amount for o in orders)
    
    return {
        "total_products": total_products,
        "total_customers": customers_count,
        "total_orders": orders_count,
        "low_stock_products": low_stock,
        "total_inventory_value": total_inventory_value,
        "total_revenue": total_revenue
    }

# --- Product Endpoints ---
@app.post("/products", response_model=schemas.ProductResponse, status_code=status.HTTP_201_CREATED)
def create_product(product: schemas.ProductCreate, db: Session = Depends(get_db)):
    return crud.create_product(db, product)

@app.get("/products", response_model=List[schemas.ProductResponse])
def get_products(db: Session = Depends(get_db)):
    return crud.get_products(db)

@app.get("/products/{product_id}", response_model=schemas.ProductResponse)
def get_product(product_id: int, db: Session = Depends(get_db)):
    return crud.get_product(db, product_id)

@app.put("/products/{product_id}", response_model=schemas.ProductResponse)
def update_product(product_id: int, product: schemas.ProductUpdate, db: Session = Depends(get_db)):
    return crud.update_product(db, product_id, product)

@app.delete("/products/{product_id}", response_model=schemas.ProductResponse)
def delete_product(product_id: int, db: Session = Depends(get_db)):
    return crud.delete_product(db, product_id)

# --- Customer Endpoints ---
@app.post("/customers", response_model=schemas.CustomerResponse, status_code=status.HTTP_201_CREATED)
def create_customer(customer: schemas.CustomerCreate, db: Session = Depends(get_db)):
    return crud.create_customer(db, customer)

@app.get("/customers", response_model=List[schemas.CustomerResponse])
def get_customers(db: Session = Depends(get_db)):
    return crud.get_customers(db)

@app.get("/customers/{customer_id}", response_model=schemas.CustomerResponse)
def get_customer(customer_id: int, db: Session = Depends(get_db)):
    return crud.get_customer(db, customer_id)

@app.delete("/customers/{customer_id}", response_model=schemas.CustomerResponse)
def delete_customer(customer_id: int, db: Session = Depends(get_db)):
    return crud.delete_customer(db, customer_id)

# --- Order Endpoints ---
@app.post("/orders", response_model=schemas.OrderResponse, status_code=status.HTTP_201_CREATED)
def create_order(order: schemas.OrderCreate, db: Session = Depends(get_db)):
    return crud.create_order(db, order)

@app.get("/orders", response_model=List[schemas.OrderResponse])
def get_orders(db: Session = Depends(get_db)):
    return crud.get_orders(db)

@app.get("/orders/{order_id}", response_model=schemas.OrderResponse)
def get_order(order_id: int, db: Session = Depends(get_db)):
    return crud.get_order(db, order_id)

@app.delete("/orders/{order_id}", response_model=schemas.OrderResponse)
def delete_order(order_id: int, db: Session = Depends(get_db)):
    return crud.delete_order(db, order_id)
