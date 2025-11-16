import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as rds from 'aws-cdk-lib/aws-rds';
import * as secrets from 'aws-cdk-lib/aws-secretsmanager';
import * as ecr from 'aws-cdk-lib/aws-ecr';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as apprunner from 'aws-cdk-lib/aws-apprunner';
import * as amplify from 'aws-cdk-lib/aws-amplify';

export class FlexibleBlogStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // Media bucket for uploads (S3). In production you might front this with CloudFront.
    const mediaBucket = new s3.Bucket(this, 'MediaBucket', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
      versioned: true,
    });

    // VPC for backend (RDS + VPC access for App Runner)
    const vpc = new ec2.Vpc(this, 'Vpc', {
      maxAzs: 2,
      subnetConfiguration: [
        { name: 'public', subnetType: ec2.SubnetType.PUBLIC },
        { name: 'private', subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS },
      ],
    });

    // Security group for RDS
    const rdsSg = new ec2.SecurityGroup(this, 'RdsSecurityGroup', {
      vpc,
      allowAllOutbound: true,
      description: 'Security group for RDS Postgres',
    });

    // Database credentials secret
    const dbSecret = new rds.DatabaseSecret(this, 'DbCredentialsSecret', {
      username: 'appuser',
    });

    // RDS PostgreSQL instance (dev-sized; adjust for prod)
    const db = new rds.DatabaseInstance(this, 'Postgres', {
      vpc,
      vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS },
      securityGroups: [rdsSg],
      engine: rds.DatabaseInstanceEngine.postgres({ version: rds.PostgresEngineVersion.V16 }),
      instanceType: ec2.InstanceType.of(ec2.InstanceClass.T3, ec2.InstanceSize.MICRO),
      allocatedStorage: 20,
      multiAz: false,
      credentials: rds.Credentials.fromSecret(dbSecret),
      publiclyAccessible: false,
      deleteAutomatedBackups: true,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      deletionProtection: false,
      databaseName: 'flexibleblog',
    });

    // ECR repository for backend image
    const backendRepo = new ecr.Repository(this, 'BackendRepository', {
      repositoryName: 'flexible-blog-backend',
      lifecycleRules: [{ maxImageCount: 10 }],
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    // IAM role allowing App Runner to pull from ECR
    const apprunnerEcrAccessRole = new iam.Role(this, 'AppRunnerEcrAccessRole', {
      assumedBy: new iam.ServicePrincipal('build.apprunner.amazonaws.com'),
      description: 'Role for App Runner to access ECR image',
    });
    backendRepo.grantPull(apprunnerEcrAccessRole);

    // VPC Connector for App Runner to access RDS
    const connectorSg = new ec2.SecurityGroup(this, 'AppRunnerConnectorSg', {
      vpc,
      allowAllOutbound: true,
      description: 'App Runner VPC connector SG',
    });
    // Allow App Runner connector to reach Postgres
    rdsSg.addIngressRule(connectorSg, ec2.Port.tcp(5432), 'Allow App Runner to Postgres');

    const vpcConnector = new apprunner.CfnVpcConnector(this, 'AppRunnerVpcConnector', {
      subnets: vpc.selectSubnets({ subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS }).subnetIds,
      securityGroups: [connectorSg.securityGroupId],
      vpcConnectorName: `${cdk.Stack.of(this).stackName}-vpc-connector`,
    });

    // IAM role for App Runner service to access AWS resources (S3/SES/Secrets)
    const apprunnerServiceRole = new iam.Role(this, 'AppRunnerServiceRole', {
      assumedBy: new iam.ServicePrincipal('tasks.apprunner.amazonaws.com'),
      description: 'App Runner service role for Flexible Blog',
    });
    mediaBucket.grantReadWrite(apprunnerServiceRole);
    apprunnerServiceRole.addManagedPolicy(
      iam.ManagedPolicy.fromAwsManagedPolicyName('AmazonSESFullAccess'),
    );
    apprunnerServiceRole.addToPolicy(
      new iam.PolicyStatement({
        actions: ['secretsmanager:GetSecretValue'],
        resources: [db.secret!.secretArn],
      }),
    );

    // App Runner service using ECR image (push your image to this repo:latest)
    const service = new apprunner.CfnService(this, 'BackendService', {
      serviceName: 'flexible-blog-backend',
      sourceConfiguration: {
        autoDeploymentsEnabled: true,
        authenticationConfiguration: {
          accessRoleArn: apprunnerEcrAccessRole.roleArn,
        },
        imageRepository: {
          imageRepositoryType: 'ECR',
          imageIdentifier: `${backendRepo.repositoryUri}:latest`,
          imageConfiguration: {
            port: '8000',
            runtimeEnvironmentVariables: [
              { name: 'DJANGO_SETTINGS_MODULE', value: 'app.settings.prod' },
              { name: 'AWS_S3_BUCKET', value: mediaBucket.bucketName },
              { name: 'AWS_REGION', value: cdk.Stack.of(this).region },
              { name: 'POSTGRES_HOST', value: db.instanceEndpoint.hostname },
              { name: 'POSTGRES_PORT', value: db.instanceEndpoint.port.toString() },
              { name: 'POSTGRES_DB', value: 'flexibleblog' },
              // CORS/hosts can be refined later
              { name: 'ALLOWED_HOSTS', value: '*' },
              { name: 'CORS_ALLOWED_ORIGINS', value: 'http://localhost:3000' },
              { name: 'EMAIL_FROM', value: 'no-reply@example.com' },
            ],
            // Pass secrets for DB user/password via Secrets Manager
            runtimeEnvironmentSecrets: [
              {
                name: 'POSTGRES_USER',
                value: `${db.secret!.secretArn}:username::`,
              },
              {
                name: 'POSTGRES_PASSWORD',
                value: `${db.secret!.secretArn}:password::`,
              },
            ],
          },
        },
      },
      instanceConfiguration: {
        instanceRoleArn: apprunnerServiceRole.roleArn,
      },
      networkConfiguration: {
        egressConfiguration: {
          egressType: 'VPC',
          vpcConnectorArn: vpcConnector.attrVpcConnectorArn,
        },
      },
    });

    // Optional: Amplify Hosting for the Next.js frontend repository
    // Note: You must provide a GitHub access token via a Secret or set up connection in the console.
    // This is a stub showing how you'd wire it up; comment out if using the Amplify console manually.
    // const amplifyApp = new amplify.App(this, 'FrontendApp', {
    //   sourceCodeProvider: new amplify.GitHubSourceCodeProvider({
    //     owner: 'your-github-username',
    //     repository: 'flexible-blog-frontend',
    //     oauthToken: cdk.SecretValue.secretsManager('github-token-secret-id'),
    //   }),
    //   environmentVariables: {
    //     NEXT_PUBLIC_API_BASE_URL: 'https://api.example.com',
    //   },
    // });
    // amplifyApp.addBranch('main');

    new cdk.CfnOutput(this, 'MediaBucketName', { value: mediaBucket.bucketName });
    new cdk.CfnOutput(this, 'EcrRepositoryUri', { value: backendRepo.repositoryUri });
    new cdk.CfnOutput(this, 'RdsEndpoint', { value: db.instanceEndpoint.socketAddress });
    new cdk.CfnOutput(this, 'AppRunnerServiceUrl', { value: service.attrServiceUrl });
  }
}
