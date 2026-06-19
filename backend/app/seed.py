import sys
from sqlalchemy.orm import Session
from .database import SessionLocal, engine, Base
from . import models

def seed_data():
    print("Seeding database with sample inventory data...")
    db = SessionLocal()
    try:
        # Check if products already exist
        if db.query(models.Product).count() > 0:
            print("Database already contains data. Skipping seeding.")
            return

        print("Creating sample products...")
        products = [
            models.Product(name="Enterprise Laptop Pro", sku="SKU-LAP-001", price=1299.99, quantity=15),
            models.Product(name="Ultra-Wide Curved Monitor", sku="SKU-MON-002", price=450.00, quantity=8),  # Low Stock
            models.Product(name="Ergonomic Wireless Keyboard", sku="SKU-KEY-003", price=89.95, quantity=25),
            models.Product(name="USB-C Charging Hub 8-in-1", sku="SKU-HUB-004", price=49.99, quantity=3),    # Critical Low Stock
            models.Product(name="Bluetooth Noise-Cancelling Headphones", sku="SKU-HP-005", price=199.99, quantity=40)
        ]
        db.add_all(products)
        db.commit()

        print("Creating sample customers...")
        customers = [
            models.Customer(name="John Doe", email="john.doe@example.com", phone="+1 (555) 019-2834"),
            models.Customer(name="Jane Smith", email="jane.smith@example.com", phone="+1 (555) 012-3456"),
            models.Customer(name="Acme Corp (Bill)", email="billing@acme.com", phone="+1 (555) 099-9999")
        ]
        db.add_all(customers)
        db.commit()

        # Refresh products and customers to get IDs
        db_products = db.query(models.Product).all()
        db_customers = db.query(models.Customer).all()

        print("Creating sample orders...")
        # Order 1: John Doe buys 1 Laptop and 2 Keyboards
        laptop = next(p for p in db_products if p.sku == "SKU-LAP-001")
        keyboard = next(p for p in db_products if p.sku == "SKU-KEY-003")
        monitor = next(p for p in db_products if p.sku == "SKU-MON-002")
        customer_john = next(c for c in db_customers if c.email == "john.doe@example.com")
        customer_jane = next(c for c in db_customers if c.email == "jane.smith@example.com")

        # Deduct quantities
        laptop.quantity -= 1
        keyboard.quantity -= 2

        order1_items = [
            models.OrderItem(product_id=laptop.id, quantity=1, price=laptop.price),
            models.OrderItem(product_id=keyboard.id, quantity=2, price=keyboard.price)
        ]
        order1 = models.Order(
            customer_id=customer_john.id,
            total_amount=(laptop.price * 1) + (keyboard.price * 2),
            items=order1_items
        )

        # Order 2: Jane Smith buys 1 Monitor
        monitor.quantity -= 1
        order2_items = [
            models.OrderItem(product_id=monitor.id, quantity=1, price=monitor.price)
        ]
        order2 = models.Order(
            customer_id=customer_jane.id,
            total_amount=(monitor.price * 1),
            items=order2_items
        )

        db.add(order1)
        db.add(order2)
        db.commit()

        print("Database successfully seeded with sample products, customers, and orders!")

    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")
        sys.exit(1)
    finally:
        db.close()

if __name__ == "__main__":
    seed_data()
