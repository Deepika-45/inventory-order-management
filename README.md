# Inventory & Order Management System

A production-ready, fully containerized Inventory & Order Management System. It consists of a FastAPI backend, a React frontend styled with custom glassmorphism design, and a PostgreSQL database.

## System Architecture

- **Backend**: Python 3.11 with FastAPI. Recreates database tables and seeds mock data automatically on start.
- **Frontend**: React + Vite 3 with a responsive dark glassmorphic design system.
- **Database**: PostgreSQL 15 persistent service.

---

## Getting Started

### Prerequisites
- Docker & Docker Compose

### Quick Start (Docker Compose)

1. Clone this repository and navigate to the project directory.
2. Initialize environment configurations:
   ```bash
   cp .env.example .env
   ```
3. Build and launch all services:
   ```bash
   docker-compose up --build
   ```
4. Access the services:
   - **Frontend Interface**: [http://localhost/](http://localhost/)
   - **Backend API & Swagger Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)

---

## Local Development (Without Docker)

If you wish to run the services directly on your host machine:

### 1. Run Backend Service
1. Navigate to the `backend/` folder.
2. Create and activate a Python virtual environment:
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Start the server (will automatically default to local SQLite database `inventory.db`):
   ```bash
   uvicorn app.main:app --host 127.0.0.1 --port 8000
   ```

### 2. Run Frontend Service
1. Navigate to the `frontend/` folder.
2. Install npm packages:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev -- --port 3000 --host 127.0.0.1
   ```
4. Open your browser and navigate to [http://127.0.0.1:3000/](http://127.0.0.1:3000/).

---

## Running Verification Tests
To run backend unit tests validating constraints (negative numbers, unique SKUs, stock validation, and cancellation restoration):

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python3 test_api.py
```

---

## Public Cloud Deployment Guide

This repository is pre-configured with automation files to make public deployment to **Render** and **Vercel** extremely straightforward.

### 🌐 1. Backend Deployment (Render)

We have provided a Render Blueprint configuration file (`render.yaml`). This automatically spins up a PostgreSQL database and a FastAPI backend service linked together.

1. Create a free account on [Render](https://render.com).
2. Create a new service and select **Blueprint**.
3. Connect your GitHub repository.
4. Render will parse the `render.yaml` file. Click **Apply**.
5. Once deployment completes, copy your backend's public service URL (e.g. `https://inventory-backend-xxxx.onrender.com`).

### 🎨 2. Frontend Deployment (Vercel)

We have provided a Vercel configuration (`frontend/vercel.json`) to handle single-page routing:

1. Create a free account on [Vercel](https://vercel.com).
2. Connect your GitHub repository.
3. Import the `frontend` folder as the root of the project.
4. Add an **Environment Variable**:
   - **Key**: `VITE_API_URL`
   - **Value**: The public URL of your Render backend (e.g. `https://inventory-backend-xxxx.onrender.com`)
5. Click **Deploy**. Vercel will build the frontend assets, inject your environment variable, and host it on a public domain.

---

## API Endpoints

### Product Management
- `POST /products` - Create new product (Unique SKU check)
- `GET /products` - Get all products
- `GET /products/{id}` - Get product details
- `PUT /products/{id}` - Update product
- `DELETE /products/{id}` - Delete product

### Customer Management
- `POST /customers` - Register a customer (Unique email check)
- `GET /customers` - Get all customers
- `GET /customers/{id}` - Get customer details
- `DELETE /customers/{id}` - Delete customer

### Order Management
- `POST /orders` - Create new order (Checks stock availability, deducts stock, sums up totals)
- `GET /orders` - Get all orders
- `GET /orders/{id}` - Get order invoice details
- `DELETE /orders/{id}` - Cancel/Delete order (Restores stock levels)

### Analytics
- `GET /dashboard/summary` - Fetch general overview statistics and low-stock alert products.
