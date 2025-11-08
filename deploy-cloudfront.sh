#!/bin/bash

echo "Building React app..."
npm run build

echo "Deploying CloudFormation stack..."
aws cloudformation deploy \
  --template-file infrastructure.yml \
  --stack-name lyrics-player \
  --parameter-overrides DomainName=lyrics-player \
  --capabilities CAPABILITY_IAM

echo "Getting bucket name..."
BUCKET_NAME=$(aws cloudformation describe-stacks --stack-name lyrics-player --query "Stacks[0].Outputs[?OutputKey=='WebsiteURL'].OutputValue" --output text | sed 's|http://||' | sed 's|.s3-website.*||')

echo "Uploading files to S3..."
aws s3 sync build/ s3://$BUCKET_NAME --delete

echo "Getting CloudFront URL..."
CLOUDFRONT_URL=$(aws cloudformation describe-stacks --stack-name lyrics-player --query "Stacks[0].Outputs[?OutputKey=='CloudFrontURL'].OutputValue" --output text)

echo ""
echo "Deployment complete!"
echo "S3 Website URL: $(aws cloudformation describe-stacks --stack-name lyrics-player --query "Stacks[0].Outputs[?OutputKey=='WebsiteURL'].OutputValue" --output text)"
echo "CloudFront URL: https://$CLOUDFRONT_URL"
echo ""
echo "Note: CloudFront may take 10-15 minutes to fully deploy and propagate globally."