@echo off

echo Building React app...
call npm run build

echo Deploying CloudFormation stack...
aws cloudformation deploy --template-file infrastructure.yml --stack-name lyrics-player --parameter-overrides DomainName=lyrics-player --capabilities CAPABILITY_IAM

echo Getting bucket name...
for /f "tokens=*" %%i in ('aws cloudformation describe-stacks --stack-name lyrics-player --query "Stacks[0].Resources[?LogicalResourceId=='WebsiteBucket'].PhysicalResourceId" --output text') do set BUCKET_NAME=%%i

echo Uploading files to S3...
aws s3 sync build/ s3://%BUCKET_NAME% --delete

echo Getting URLs...
for /f "tokens=*" %%i in ('aws cloudformation describe-stacks --stack-name lyrics-player --query "Stacks[0].Outputs[?OutputKey=='WebsiteURL'].OutputValue" --output text') do set S3_URL=%%i
for /f "tokens=*" %%i in ('aws cloudformation describe-stacks --stack-name lyrics-player --query "Stacks[0].Outputs[?OutputKey=='CloudFrontURL'].OutputValue" --output text') do set CLOUDFRONT_URL=%%i

echo.
echo Deployment complete!
echo S3 Website URL: %S3_URL%
echo CloudFront URL: https://%CLOUDFRONT_URL%
echo.
echo Note: CloudFront may take 10-15 minutes to fully deploy and propagate globally.
pause