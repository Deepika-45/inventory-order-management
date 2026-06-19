from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel, Field, EmailStr, field_validator

# --- Product Schemas ---
class ProductBase(BaseModel):
    name: str = Field(..., min_length=1, description="Product name")
    sku: str = Field(..., min_length=1, description="Unique SKU code")
    price: float = Field(..., ge=0, description="Product price")
    quantity: int = Field(..., ge=0, description="Stock quantity")

class ProductCreate(ProductBase):
    pass

class ProductUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1)
    sku: Optional[str] = Field(None, min_length=1)
    price: Optional[float] = Field(None, ge=0)
    quantity: Optional[int] = Field(None, ge=0)

class ProductResponse(ProductBase):
    id: int

    class Config:
        from_attributes = True

# --- Customer Schemas ---
class CustomerBase(BaseModel):
    name: str = Field(..., min_length=1, description="Customer full name")
    email: EmailStr = Field(..., description="Customer email address")
    phone: Optional[str] = Field(None, description="Customer phone number")

class CustomerCreate(CustomerBase):
    pass

class CustomerResponse(CustomerBase):
    id: int

    class Config:
        from_attributes = True

# --- Order Item Schemas ---
class OrderItemCreate(BaseModel):
    product_id: int = Field(..., ge=1, description="Product ID")
    quantity: int = Field(..., ge=1, description="Quantity to purchase")

class OrderItemResponse(BaseModel):
    id: int
    product_id: int
    quantity: int
    price: float
    product: ProductResponse

    class Config:
        from_attributes = True

# --- Order Schemas ---
class OrderCreate(BaseModel):
    customer_id: int = Field(..., ge=1, description="Customer ID")
    items: List[OrderItemCreate] = Field(..., min_items=1, description="List of items in the order")

    @field_validator("items")
    def validate_items(cls, v):
        if not v:
            raise ValueError("Order must contain at least one item")
        # Ensure no duplicate product IDs in the order request
        seen_products = set()
        for item in v:
            if item.product_id in seen_products:
                raise ValueError(f"Duplicate product_id {item.product_id} is not allowed in a single order request")
            seen_products.add(item.product_id)
        return v

class OrderResponse(BaseModel):
    id: int
    customer_id: int
    total_amount: float
    created_at: datetime
    customer: CustomerResponse
    items: List[OrderItemResponse]

    class Config:
        from_attributes = True
