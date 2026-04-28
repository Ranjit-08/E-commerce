
# Starter Terraform skeleton.
# For learning, first deploy manually from docs/aws-deployment-steps.md.
# Then convert resources here one by one.

terraform {
  required_version = ">= 1.6.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = var.aws_region
}

variable "aws_region" {
  default = "us-east-1"
}

# Suggested services to add:
# aws_vpc
# aws_subnet public/private
# aws_internet_gateway
# aws_nat_gateway
# aws_route_table
# aws_security_group
# aws_db_subnet_group
# aws_db_instance
# aws_s3_bucket
# aws_cloudfront_distribution
# aws_lb
# aws_lb_target_group
# aws_instance
