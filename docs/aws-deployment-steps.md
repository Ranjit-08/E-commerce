
# AWS Deployment Steps: CloudFront → S3 Frontend → ALB → EC2 Backend → RDS MySQL

## Architecture

User Browser
→ CloudFront DNS
→ S3 Static Frontend
→ JavaScript calls Backend ALB URL
→ ALB
→ EC2 Node.js Backend
→ RDS MySQL Private DB

Optional additions:
- ACM for HTTPS
- WAF on CloudFront
- Secrets Manager for DB credentials
- CloudWatch logs/alarms
- SNS for alerts
- SES for email notifications
- SQS/Lambda for async order notification

---

## 1. Networking

Create:

- VPC: `10.0.0.0/16`
- Public Subnet 1: `10.0.1.0/24`
- Public Subnet 2: `10.0.2.0/24`
- Private Subnet 1: `10.0.11.0/24`
- Private Subnet 2: `10.0.12.0/24`
- Internet Gateway attached to VPC
- NAT Gateway in public subnet
- Public route table:
  - `0.0.0.0/0` → Internet Gateway
- Private route table:
  - `0.0.0.0/0` → NAT Gateway

---

## 2. Security Groups

### ALB SG
Inbound:
- HTTP 80 from `0.0.0.0/0`
- HTTPS 443 from `0.0.0.0/0`

Outbound:
- All traffic

### Backend EC2 SG
Inbound:
- Port 5000 from ALB SG
- SSH 22 from your IP only

Outbound:
- All traffic

### RDS SG
Inbound:
- MySQL 3306 from Backend EC2 SG only

Outbound:
- All traffic

---

## 3. RDS MySQL

Create RDS MySQL:

- Engine: MySQL 8
- DB name: `shopsphere`
- Username: `admin`
- Password: strong password
- Subnet group: private subnets
- Public access: No
- Security group: RDS SG

After RDS is created, connect from EC2 and import schema:

```bash
sudo dnf install mysql -y
mysql -h YOUR_RDS_ENDPOINT -u admin -p shopsphere < backend/sql/schema.sql
```

---

## 4. Backend EC2 Setup

Launch Amazon Linux 2023 EC2.

Install Node.js:

```bash
sudo dnf update -y
sudo dnf install git -y
curl -fsSL https://rpm.nodesource.com/setup_20.x | sudo bash -
sudo dnf install nodejs -y
sudo npm install -g pm2
```

Clone project:

```bash
git clone https://github.com/YOUR_USERNAME/three-tier-ecommerce-aws.git
cd three-tier-ecommerce-aws/backend
npm install
```

Create `.env`:

```bash
cat > .env <<EOF
PORT=5000
NODE_ENV=production
DB_HOST=YOUR_RDS_ENDPOINT
DB_PORT=3306
DB_USER=admin
DB_PASSWORD=YOUR_RDS_PASSWORD
DB_NAME=shopsphere
JWT_SECRET=change_this_to_long_random_value
CORS_ORIGIN=https://YOUR_CLOUDFRONT_DOMAIN
EOF
```

Start backend:

```bash
pm2 start src/server.js --name shopsphere-api
pm2 save
pm2 startup
```

Test:

```bash
curl http://localhost:5000/health
```

---

## 5. ALB

Create Application Load Balancer:

- Internet-facing
- Public subnets
- Listener: HTTP 80
- Target group:
  - Target type: Instance
  - Protocol: HTTP
  - Port: 5000
  - Health check path: `/health`
- Register backend EC2

Copy ALB DNS, example:

```text
shopsphere-alb-123456.us-east-1.elb.amazonaws.com
```

---

## 6. Configure Frontend API URL

In:

```text
frontend/assets/js/config.js
```

replace:

```js
const API_BASE_URL = 'http://localhost:5000/api';
```

with:

```js
const API_BASE_URL = 'http://YOUR_ALB_DNS/api';
```

For HTTPS production, use an HTTPS ALB domain with ACM certificate.

---

## 7. S3 Static Hosting

Create S3 bucket:

```text
shopsphere-frontend-yourname
```

Upload all files inside `frontend/`.

Disable public access only if using direct S3 public website.

Recommended: keep bucket private and use CloudFront Origin Access Control.

---

## 8. CloudFront

Create CloudFront distribution:

- Origin: S3 bucket
- Origin Access Control: enabled
- Default root object: `index.html`
- Viewer protocol policy: Redirect HTTP to HTTPS

After distribution is deployed, open CloudFront DNS:

```text
https://dxxxxx.cloudfront.net
```

---

## 9. Update CORS

After CloudFront DNS is ready, update backend `.env`:

```bash
CORS_ORIGIN=https://YOUR_CLOUDFRONT_DOMAIN
pm2 restart shopsphere-api
```

---

## 10. Production Improvements

Add later:

- Cognito instead of custom JWT auth
- Razorpay/Stripe real payments
- S3 image uploads using presigned URLs
- SES order emails
- SNS/CloudWatch alarms
- WAF on CloudFront
- ECS Fargate instead of EC2
- Secrets Manager for DB password
- CI/CD using GitHub Actions
