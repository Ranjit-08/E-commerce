# ShopSphere AWS Three-Tier E-Commerce

A production-style three-tier e-commerce starter project:

- **Frontend:** HTML, CSS, JavaScript hosted on **S3 + CloudFront**
- **Backend:** Node.js + Express hosted on **EC2 behind ALB** or ECS later
- **Database:** **Amazon RDS MySQL**
- **AWS Services Used:** VPC, Public/Private Subnets, Internet Gateway, NAT Gateway, Route Tables, Security Groups, S3, CloudFront, ACM, ALB, EC2, RDS MySQL, Secrets Manager, IAM, CloudWatch, SNS/SES-ready placeholders, WAF-ready, ECR/GitHub Actions-ready

## Features

### Vendor
- Vendor signup/login
- Vendor dashboard
- Add/list products
- View received orders
- Payment records credited to vendor after user checkout

### User
- User signup/login
- Browse products
- Product details
- Add to wishlist
- Add to cart
- Checkout with address
- Mock payment page
- Order history

> Payment is implemented as a safe mock payment flow. For real vendor payouts, integrate Razorpay Route, Stripe Connect, or Cashfree Split Payments.

## Local Run

### 1. Create MySQL DB

```bash
mysql -u root -p
CREATE DATABASE shopsphere;
```

Run schema:

```bash
mysql -u root -p shopsphere < backend/sql/schema.sql
```

### 2. Backend

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

Backend runs on:

```text
http://localhost:5000
```

### 3. Frontend

Open:

```text
frontend/index.html
```

or run a simple server:

```bash
cd frontend
python -m http.server 8080
```

Open:

```text
http://localhost:8080
```

## AWS Deployment Summary

1. Create VPC, public/private subnets, IGW, NAT, route tables.
2. Create RDS MySQL in private subnets.
3. Create EC2 backend in public subnet or private subnet behind ALB.
4. Upload frontend to S3.
5. Create CloudFront distribution pointing to S3.
6. Configure frontend `API_BASE_URL` to ALB/API URL.
7. Access app using CloudFront DNS.

Full manual steps are in `docs/aws-deployment-steps.md`.

## Demo Accounts

Create from UI:
- Signup as User
- Signup as Vendor

