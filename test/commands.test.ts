import { NetworkMode } from '@aws-sdk/client-bedrock-agentcore-control';
import { describe, expect, test } from 'vitest';
import { buildGetCommand, buildUpdateCommand, toNetworkMode } from '../src/commands';

describe('buildUpdateCommand', () => {
  test('maps input fields to the command', () => {
    const command = buildUpdateCommand({
      runtimeId: 'runtime123467789',
      roleArn: 'arn:aws:iam::12345678910:role/agent-role',
      containerUri: '123456789100.dkr.ecr.us-west-2.amazonaws.com/agentcore-deploy:v1.0.0',
      networkMode: 'PUBLIC',
      securityGroups: [],
      subnets: [],
      waitForCompletion: true,
      waitTimeoutMinutes: 5,
      pollIntervalSeconds: 30,
    });

    expect(command.input).toEqual({
      agentRuntimeId: 'runtime123467789',
      roleArn: 'arn:aws:iam::12345678910:role/agent-role',
      agentRuntimeArtifact: {
        containerConfiguration: {
          containerUri: '123456789100.dkr.ecr.us-west-2.amazonaws.com/agentcore-deploy:v1.0.0',
        },
      },
      networkConfiguration: {
        networkMode: 'PUBLIC',
      },
    });
  });
  test('maps VPC network input fields to the command', () => {
    const command = buildUpdateCommand({
      runtimeId: 'runtime123467789',
      roleArn: 'arn:aws:iam::12345678910:role/agent-role',
      containerUri: '123456789100.dkr.ecr.us-west-2.amazonaws.com/agentcore-deploy:v1.0.0',
      networkMode: 'VPC',
      securityGroups: ['sg-123'],
      subnets: ['subnet-a'],
      waitForCompletion: false,
      waitTimeoutMinutes: 0,
      pollIntervalSeconds: 0,
    });

    expect(command.input).toEqual({
      agentRuntimeId: 'runtime123467789',
      roleArn: 'arn:aws:iam::12345678910:role/agent-role',
      agentRuntimeArtifact: {
        containerConfiguration: {
          containerUri: '123456789100.dkr.ecr.us-west-2.amazonaws.com/agentcore-deploy:v1.0.0',
        },
      },
      networkConfiguration: {
        networkMode: 'VPC',
        networkModeConfig: {
          subnets: ['subnet-a'],
          securityGroups: ['sg-123'],
        },
      },
    });
  });
});

describe('toNetworkMode', () => {
  test('check invalid networkMode', () => {
    expect(() => toNetworkMode('INVALID_NETWORK')).toThrow(/Invalid networkMode/);
  });
  test('check VPC networkMode', () => {
    expect(toNetworkMode('VPC')).toBe(NetworkMode.VPC);
  });
});

describe('buildGetCommand', () => {
  test('builds GetAgentRuntimeCommand with version', () => {
    const input = {
      runtimeId: 'runtime123467789',
      roleArn: 'arn:aws:iam::12345678910:role/agent-role',
      containerUri: '123456789100.dkr.ecr.us-west-2.amazonaws.com/agentcore-deploy:v1.0.0',
      networkMode: 'PUBLIC',
      securityGroups: [],
      subnets: [],
      waitForCompletion: true,
      waitTimeoutMinutes: 5,
      pollIntervalSeconds: 30,
    };
    const agentRuntimeVersion = 'v1.0.0';

    const command = buildGetCommand(input, agentRuntimeVersion);

    expect(command.input).toEqual({
      agentRuntimeId: 'runtime123467789',
      agentRuntimeVersion: 'v1.0.0',
    });
  });

  test('builds GetAgentRuntimeCommand without version', () => {
    const input = {
      runtimeId: 'runtime123467789',
      roleArn: 'arn:aws:iam::12345678910:role/agent-role',
      containerUri: '123456789100.dkr.ecr.us-west-2.amazonaws.com/agentcore-deploy:v1.0.0',
      networkMode: 'PUBLIC',
      securityGroups: [],
      subnets: [],
      waitForCompletion: true,
      waitTimeoutMinutes: 5,
      pollIntervalSeconds: 30,
    };
    const agentRuntimeVersion = undefined;

    const command = buildGetCommand(input, agentRuntimeVersion);

    expect(command.input).toEqual({
      agentRuntimeId: 'runtime123467789',
    });
  });
});
