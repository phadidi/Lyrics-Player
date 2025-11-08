#!/bin/bash

# Build the React app
npm run build

# Deploy to S3 (replace with your bucket name)
BUCKET_NAME="lyrics-player-$(aws sts get-caller-identity --query Account --output text)"

# Create S3 bucket if it doesn't exist
aws s3 mb s3://$BUCKET_NAME --region us-east-1 2>/dev/null || true

# Enable static website hosting
aws s3 website s3://$BUCKET_NAME --index-document index.html --error-document index.html

# Upload files
aws s3 sync build/ s3://$BUCKET_NAME --delete

# Make bucket public
aws s3api put-bucket-policy --bucket $BUCKET_NAME --policy '{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::'$BUCKET_NAME'/*"
    }
  ]
}'

echo "Deployed to: http://$BUCKET_NAME.s3-website-us-east-1.amazonaws.com"