@echo off

echo Building React app...
call npm run build

echo Deploying CloudFormation stack with custom domain...
aws cloudformation deploy --template-file infrastructure.yml --stack-name lyrics-player --parameter-overrides DomainName=phadidi-lyrics-player-demo.com --capabilities CAPABILITY_IAM

echo Getting name servers...
for /f "tokens=*" %%i in ('aws cloudformation describe-stacks --stack-name lyrics-player --query "Stacks[0].Outputs[?OutputKey=='NameServers'].OutputValue" --output text') do set NAME_SERVERS=%%i

echo Getting bucket name...
for /f "tokens=*" %%i in ('aws cloudformation describe-stacks --stack-name lyrics-player --query "Stacks[0].Resources[?LogicalResourceId=='WebsiteBucket'].PhysicalResourceId" --output text') do set BUCKET_NAME=%%i

echo Uploading files to S3...
aws s3 sync build/ s3://%BUCKET_NAME% --delete

echo Getting URLs...
for /f "tokens=*" %%i in ('aws cloudformation describe-stacks --stack-name lyrics-player --query "Stacks[0].Outputs[?OutputKey=='CustomDomainURL'].OutputValue" --output text') do set CUSTOM_URL=%%i

echo.
echo Deployment complete!
echo Custom Domain URL: %CUSTOM_URL%
echo.
echo IMPORTANT: To use your custom domain, you need to:
echo 1. Register the domain 'phadidi-lyrics-player-demo.com' with a domain registrar
echo 2. Update the domain's name servers to: %NAME_SERVERS%
echo 3. Wait for DNS propagation (24-48 hours)
echo.
echo The SSL certificate will be automatically validated once DNS is configured.
pause