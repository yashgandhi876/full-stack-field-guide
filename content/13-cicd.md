@module cicd | AWS CI/CD | Tests and releases your code by itself after each push. | 3 days
@goal Draw the path from a push to production, and explain how you would roll back.
@plan
- CI vs CD; CodePipeline, CodeBuild, CodeDeploy, ECR
- `buildspec.yml`, `appspec.yml`, IAM roles, secrets {lab:cicd}
- In-place, rolling, blue/green, canary; rollback; GitHub Actions with AWS
@topic Who does what
= CI/CD is a robot colleague. After every push it does what a careful person would do: install, test, build, put it online, and stop if anything looks wrong.
**Continuous integration:** every push is built and tested. **Continuous delivery:** it is always ready to release, with a person's approval. **Continuous deployment:** it goes live without one.
| Service | Job |
|---|---|
| CodePipeline | runs the steps in order: source, build, approve, deploy |
| CodeBuild | a clean machine that installs, tests and builds |
| CodeDeploy | puts the new version on EC2, Lambda or ECS |
| ECR | stores Docker images |
| CloudWatch | logs and alarms, which can trigger a rollback |
| IAM | gives each step only the rights it needs |
@topic CodeBuild: buildspec.yml
= This file is the robot's to-do list. It runs from top to bottom: install the packages, test, log in to the image store (ECR), build the image, push it, and write a small file that tells the next step which image to use.
```yaml buildspec.yml
version: 0.2
env:
  parameter-store:
    NPM_TOKEN: /shop/npm-token
phases:
  install:
    runtime-versions:
      nodejs: 24
    commands:
      - npm ci
  pre_build:
    commands:
      - npm run lint
      - npm test
      - aws ecr get-login-password | docker login --username AWS --password-stdin "$REPO_HOST"
  build:
    commands:
      - docker build -t "$REPO_URI:$CODEBUILD_RESOLVED_SOURCE_VERSION" .
  post_build:
    commands:
      - test "$CODEBUILD_BUILD_SUCCEEDING" = "1"
      - docker push "$REPO_URI:$CODEBUILD_RESOLVED_SOURCE_VERSION"
      - printf '[{"name":"api","imageUri":"%s"}]' "$REPO_URI:$CODEBUILD_RESOLVED_SOURCE_VERSION" > imagedefinitions.json
artifacts:
  files:
    - imagedefinitions.json
cache:
  paths:
    - /root/.npm/**/*
```
> `post_build` runs even when `build` fails. That is why it checks `CODEBUILD_BUILD_SUCCEEDING` before pushing. Tag images with the commit id, not only `latest`, so you always know what is running. Building images also needs “privileged mode” switched on in the CodeBuild project.
@topic CodeDeploy: appspec.yml
= The parcel has arrived at the server. This file says where to put things and which script to run before and after. `ValidateService` matters most: it asks the new version “are you alive?”.
For EC2, `appspec.yml` says where files go and which scripts run at each step.
```yaml appspec.yml
version: 0.0
os: linux
files:
  - source: /
    destination: /var/www/shop
hooks:
  ApplicationStop:
    - location: scripts/stop.sh
      timeout: 60
  AfterInstall:
    - location: scripts/install.sh
      timeout: 300
  ApplicationStart:
    - location: scripts/start.sh
      timeout: 60
  ValidateService:
    - location: scripts/health-check.sh
      timeout: 60
```
Order on the server: ApplicationStop, DownloadBundle, BeforeInstall, Install, AfterInstall, ApplicationStart, ValidateService. If a script fails, the deployment fails and can roll back.
@topic Ways to release
= **Rolling:** repaint the shop one room at a time. **Blue/green:** build a new shop next door, then move the sign. **Canary:** let a few customers into the new shop first.
| Way | How | Rollback |
|---|---|---|
| In-place / rolling | replace servers a few at a time | deploy the old version again: slower |
| Blue/green | start a full new set, then switch traffic | switch back: fast |
| Canary | send 10% first, watch, then the rest | stop and send traffic back |
**Database changes** are the hard part, because old and new code run together for a while. So change the database in small steps. To rename `name` to `full_name`:
1. Add the new column `full_name`.
2. Release code that writes to both columns, and copy the old values over.
3. Release code that uses only `full_name`.
4. Remove `name` in a later release.
At every step you can still go back one version.
@topic GitHub Actions with AWS
Many teams use GitHub Actions to build and AWS to run. Use OpenID Connect, so no long-lived AWS key is stored in GitHub. GitHub shows AWS a short signed note that says “I am the deploy job of this repository”. AWS checks it and hands out keys that soon stop working.
```yaml .github/workflows/deploy.yml
name: deploy
on:
  push:
    branches: [main]
permissions:
  id-token: write
  contents: read
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: production
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 24, cache: npm }
      - run: npm ci
      - run: npm test
      - run: npm run build
      - uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: ${{ vars.AWS_DEPLOY_ROLE }}
          aws-region: ap-south-1
      - run: aws s3 sync dist "s3://${{ vars.SITE_BUCKET }}" --delete
      - run: aws cloudfront create-invalidation --distribution-id "${{ vars.CDN_ID }}" --paths "/*"
```
@lab cicd
@qa
?* CI vs CD?
CI merges small changes often and tests each one. Continuous delivery keeps every tested build ready to release with a click. Continuous deployment releases it without the click.
?* CodePipeline vs CodeBuild vs CodeDeploy?
CodePipeline organises the steps. CodeBuild runs the tests and makes the package or image. CodeDeploy puts it on EC2, Lambda or ECS and handles rollback.
?* What is in buildspec.yml?
The version (0.2), environment variables, the phases `install`, `pre_build`, `build` and `post_build`, the artifacts to keep, and what to cache.
?* What is in appspec.yml?
For EC2: which files go where, their permissions, and scripts for each hook such as `AfterInstall` and `ValidateService`. For ECS and Lambda: which version to move traffic to, and test functions.
?* What is blue/green deployment?
Two equal environments. Blue serves users while green gets the new version and is tested. Then traffic moves to green, and blue stays for a while so you can switch back. You pay for both during that time.
?* What is a canary release?
A small share of users gets the new version first. If errors and speed look fine, the share grows. If not, it goes back to zero.
?* How do you roll back?
Deploy the last good version: the previous image tag or revision. Let CodeDeploy do it by itself when a CloudWatch alarm goes off. Keep database changes compatible with the old code.
?* How do you handle secrets in a pipeline?
Keep them in Secrets Manager or Parameter Store and read them at build time through an IAM role. Never in Git or in logs. Use OIDC from GitHub instead of saved AWS keys.
? The build passes locally but fails in CodeBuild. What do you check?
The first error in the log, Node version, `npm ci` with the lock file, missing environment variables, IAM permissions, network access, and files that Git ignores.
? How do you make a pipeline faster?
Cache packages and Docker layers, run tests in parallel, build once and use the same artifact in every environment, and run only what changed.
? Why build once and deploy many times?
So production runs exactly what was tested. If you rebuild for each environment, a package could change in between. Only the settings should differ.
? How do you deploy with no downtime?
Several servers behind a load balancer, health checks, finish open requests before stopping, and rolling or blue/green release.
