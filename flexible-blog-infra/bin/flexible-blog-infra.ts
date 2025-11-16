#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { FlexibleBlogStack } from '../lib/flexible-blog-stack';

const app = new cdk.App();

new FlexibleBlogStack(app, 'FlexibleBlogStack', {
  env: { account: process.env.CDK_DEFAULT_ACCOUNT, region: 'us-east-1' },
});
