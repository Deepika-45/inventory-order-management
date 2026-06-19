import sys
from sqlalchemy.orm import Session
from app.database import SessionLocal, engine, Base
from app import crud, schemas, models

def test_backend():
    print("Initializing test database...")
    # Re-create tables
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    
    db: Session = SessionLocal()
    try:
        # 1. Test Product Creation and Unique SKU
        print("\n--- Testing Product Creation & Unique SKU ---")
        p1_data = schemas.ProductCreate(name="Laptop", sku="SKU-LAP-001", price=999.99, quantity=10)
        p1 = crud.create_product(db, p1_data)
        print(f"Created Product: ID={p1.id}, Name={p1.name}, SKU={p1.sku}, Stock={p1.quantity}")
        assert p1.id is not None
        assert p1.sku == "SKU-LAP-001"
        assert p1.quantity == 10

        # Try duplicate SKU
        try:
            p2_data = schemas.ProductCreate(name="Laptop Pro", sku="SKU-LAP-001", price=1499.99, quantity=5)
            crud.create_product(db, p2_data)
            print("FAILED: Unique SKU restriction bypassed!")
            sys.exit(1)
        except crud.DuplicateSKUException as e:
            print(f"SUCCESS: Caught expected duplicate SKU error: {e}")

        # Create another product
        p2_data = schemas.ProductCreate(name="Mouse", sku="SKU-MOU-002", price=25.50, quantity=50)
        p2 = crud.create_product(db, p2_data)
        print(f"Created Product: ID={p2.id}, Name={p2.name}, SKU={p2.sku}, Stock={p2.quantity}")

        # 2. Test Customer Creation and Unique Email
        print("\n--- Testing Customer Creation & Unique Email ---")
        c1_data = schemas.CustomerCreate(name="Alice Smith", email="alice@example.com", phone="1234567890")
        c1 = crud.create_customer(db, c1_data)
        print(f"Created Customer: ID={c1.id}, Name={c1.name}, Email={c1.email}")
        assert c1.id is not None

        # Try duplicate Email
        try:
            c2_data = schemas.CustomerCreate(name="Alice Jones", email="alice@example.com", phone="0987654321")
            crud.create_customer(db, c2_data)
            print("FAILED: Unique Email restriction bypassed!")
            sys.exit(1)
        except crud.DuplicateEmailException as e:
            print(f"SUCCESS: Caught expected duplicate email error: {e}")

        # 3. Test Order Creation, Price Calculation and Stock Deduction
        print("\n--- Testing Order Creation & Stock Deduction ---")
        # Place order for 2 Laptops (available: 10) and 5 Mice (available: 50)
        order_in = schemas.OrderCreate(
            customer_id=c1.id,
            items=[
                schemas.OrderItemCreate(product_id=p1.id, quantity=2),
                schemas.OrderItemCreate(product_id=p2.id, quantity=5)
            ]
        )
        order = crud.create_order(db, order_in)
        expected_total = (999.99 * 2) + (25.50 * 5)
        print(f"Created Order: ID={order.id}, CustomerID={order.customer_id}, Total Amount={order.total_amount}")
        print(f"Expected Total: {expected_total}")
        assert abs(order.total_amount - expected_total) < 0.01

        # Check stock deduction
        db.refresh(p1)
        db.refresh(p2)
        print(f"New Stock: Laptop={p1.quantity} (Expected: 8), Mouse={p2.quantity} (Expected: 45)")
        assert p1.quantity == 8
        assert p2.quantity == 45

        # 4. Test Insufficient Stock Validation
        print("\n--- Testing Insufficient Stock Validation ---")
        try:
            # Request 10 laptops when only 8 are available
            invalid_order = schemas.OrderCreate(
                customer_id=c1.id,
                items=[
                    schemas.OrderItemCreate(product_id=p1.id, quantity=10)
                ]
            )
            crud.create_order(db, invalid_order)
            print("FAILED: Allowed order with insufficient stock!")
            sys.exit(1)
        except crud.InsufficientStockException as e:
            print(f"SUCCESS: Caught expected insufficient stock error: {e}")
            
        # Ensure stock remained unchanged after failed transaction
        db.refresh(p1)
        assert p1.quantity == 8
        print("Stock remains unchanged as expected.")

        # 5. Test Order Deletion & Stock Restoration
        print("\n--- Testing Order Deletion & Stock Restoration ---")
        crud.delete_order(db, order.id)
        db.refresh(p1)
        db.refresh(p2)
        print(f"Restored Stock: Laptop={p1.quantity} (Expected: 10), Mouse={p2.quantity} (Expected: 50)")
        assert p1.quantity == 10
        assert p2.quantity == 50
        print("Stock successfully restored upon order cancellation!")

        print("\nALL BACKEND BUSINESS LOGIC TESTS PASSED SUCCESSFULLY!")

    finally:
        db.close()

if __name__ == "__main__":
    test_backend()
