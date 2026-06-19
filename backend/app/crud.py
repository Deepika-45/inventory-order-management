from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from typing import List, Optional
from . import models, schemas

# --- Custom Business Exceptions ---
class EntityNotFoundException(Exception):
    def __init__(self, entity_name: str, entity_id: int):
        self.entity_name = entity_name
        self.entity_id = entity_id
        super().__init__(f"{entity_name} with ID {entity_id} not found")

class DuplicateSKUException(Exception):
    def __init__(self, sku: str):
        self.sku = sku
        super().__init__(f"Product SKU '{sku}' already exists")

class DuplicateEmailException(Exception):
    def __init__(self, email: str):
        self.email = email
        super().__init__(f"Customer email '{email}' already exists")

class InsufficientStockException(Exception):
    def __init__(self, product_id: int, product_name: str, requested: int, available: int):
        self.product_id = product_id
        self.product_name = product_name
        self.requested = requested
        self.available = available
        super().__init__(
            f"Insufficient stock for product '{product_name}' (ID: {product_id}). "
            f"Requested: {requested}, Available: {available}"
        )

# --- Product CRUD ---
def get_products(db: Session) -> List[models.Product]:
    return db.query(models.Product).all()

def get_product(db: Session, product_id: int) -> Optional[models.Product]:
    product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not product:
        raise EntityNotFoundException("Product", product_id)
    return product

def create_product(db: Session, product_in: schemas.ProductCreate) -> models.Product:
    # Check duplicate SKU
    existing = db.query(models.Product).filter(models.Product.sku == product_in.sku).first()
    if existing:
        raise DuplicateSKUException(product_in.sku)
    
    db_product = models.Product(
        name=product_in.name,
        sku=product_in.sku,
        price=product_in.price,
        quantity=product_in.quantity
    )
    db.add(db_product)
    db.commit()
    db.refresh(db_product)
    return db_product

def update_product(db: Session, product_id: int, product_in: schemas.ProductUpdate) -> models.Product:
    db_product = get_product(db, product_id)
    
    update_data = product_in.model_dump(exclude_unset=True)
    if "sku" in update_data and update_data["sku"] != db_product.sku:
        existing = db.query(models.Product).filter(models.Product.sku == update_data["sku"]).first()
        if existing:
            raise DuplicateSKUException(update_data["sku"])
            
    for key, value in update_data.items():
        setattr(db_product, key, value)
        
    db.commit()
    db.refresh(db_product)
    return db_product

def delete_product(db: Session, product_id: int) -> models.Product:
    db_product = get_product(db, product_id)
    db.delete(db_product)
    db.commit()
    return db_product

# --- Customer CRUD ---
def get_customers(db: Session) -> List[models.Customer]:
    return db.query(models.Customer).all()

def get_customer(db: Session, customer_id: int) -> Optional[models.Customer]:
    customer = db.query(models.Customer).filter(models.Customer.id == customer_id).first()
    if not customer:
        raise EntityNotFoundException("Customer", customer_id)
    return customer

def create_customer(db: Session, customer_in: schemas.CustomerCreate) -> models.Customer:
    # Check duplicate email
    existing = db.query(models.Customer).filter(models.Customer.email == customer_in.email).first()
    if existing:
        raise DuplicateEmailException(customer_in.email)
        
    db_customer = models.Customer(
        name=customer_in.name,
        email=customer_in.email,
        phone=customer_in.phone
    )
    db.add(db_customer)
    db.commit()
    db.refresh(db_customer)
    return db_customer

def delete_customer(db: Session, customer_id: int) -> models.Customer:
    db_customer = get_customer(db, customer_id)
    db.delete(db_customer)
    db.commit()
    return db_customer

# --- Order CRUD ---
def get_orders(db: Session) -> List[models.Order]:
    return db.query(models.Order).all()

def get_order(db: Session, order_id: int) -> Optional[models.Order]:
    order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if not order:
        raise EntityNotFoundException("Order", order_id)
    return order

def create_order(db: Session, order_in: schemas.OrderCreate) -> models.Order:
    # Ensure customer exists
    get_customer(db, order_in.customer_id)
    
    # We will use a nested transaction (savepoint) or database locks to be thread-safe.
    # For simplicity and cross-db compatibility, we will fetch products, validate stock, update, and create.
    # Let's perform these actions within the transaction.
    
    total_amount = 0.0
    order_items_to_create = []
    products_to_update = []
    
    for item in order_in.items:
        # Fetch product (using with_for_update to lock rows and prevent race conditions on stock check)
        # Note: SQLite doesn't support with_for_update fully in the same way, but it works,
        # and SQLAlchemy fallback is safe.
        product = db.query(models.Product).filter(models.Product.id == item.product_id).with_for_update().first()
        if not product:
            raise EntityNotFoundException("Product", item.product_id)
            
        if product.quantity < item.quantity:
            raise InsufficientStockException(
                product_id=product.id,
                product_name=product.name,
                requested=item.quantity,
                available=product.quantity
            )
            
        # Deduct stock
        product.quantity -= item.quantity
        products_to_update.append(product)
        
        # Calculate total price
        item_total_price = product.price * item.quantity
        total_amount += item_total_price
        
        # Create OrderItem object
        db_item = models.OrderItem(
            product_id=product.id,
            quantity=item.quantity,
            price=product.price
        )
        order_items_to_create.append(db_item)

    # Create Order
    db_order = models.Order(
        customer_id=order_in.customer_id,
        total_amount=total_amount,
        items=order_items_to_create
    )
    
    db.add(db_order)
    try:
        db.commit()
        db.refresh(db_order)
        return db_order
    except Exception as e:
        db.rollback()
        raise e

def delete_order(db: Session, order_id: int) -> models.Order:
    # Fetch order
    db_order = get_order(db, order_id)
    
    # When canceling/deleting an order, restore stock for all products
    for item in db_order.items:
        product = db.query(models.Product).filter(models.Product.id == item.product_id).with_for_update().first()
        if product:
            product.quantity += item.quantity
            
    db.delete(db_order)
    try:
        db.commit()
        return db_order
    except Exception as e:
        db.rollback()
        raise e
