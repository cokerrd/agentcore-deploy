import { AgentRuntimeStatus, type BedrockAgentCoreControlClient } from '@aws-sdk/client-bedrock-agentcore-control';
import { describe, expect, test, vi } from 'vitest';
import { isStatusFailed, waitForRuntime } from '../src/deployment';
import type { actionInputs } from '../src/helpers';

describe('isStatusFailed', () => {
  test.each([
    [AgentRuntimeStatus.UPDATING, false],
    [AgentRuntimeStatus.UPDATE_FAILED, true],
    [AgentRuntimeStatus.DELETING, true],
    [undefined, true],
  ])('check agentcore runtime status(%s) === (s%)', (status, expected) => {
    expect(isStatusFailed(status as AgentRuntimeStatus)).toBe(expected);
  });
});

const validInput: actionInputs = {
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

const makeInput = (overrides: Partial<actionInputs> = {}): actionInputs => ({
  ...validInput,
  ...overrides,
});

describe('waitForRuntime', () => {
  test('should throw an error if the runtime fails', async () => {
    const mockClient = {
      send: vi.fn().mockResolvedValue({
        status: AgentRuntimeStatus.UPDATE_FAILED,
        failureReason: 'failure',
      }),
    };

    const input = makeInput({
      waitTimeoutMinutes: 1,
      pollIntervalSeconds: 1,
    });

    await expect(
      waitForRuntime(mockClient as unknown as BedrockAgentCoreControlClient, input, 'v1.0.0'),
    ).rejects.toThrow('Deployment ended in UPDATE_FAILED: failure');
  });

  test('should throw an error if the runtime times out', async () => {
    const mockClient = {
      send: vi.fn().mockResolvedValue({
        status: AgentRuntimeStatus.UPDATING,
      }),
    };

    const input = makeInput({
      waitTimeoutMinutes: 0.01,
      pollIntervalSeconds: 1,
    });

    await expect(
      waitForRuntime(mockClient as unknown as BedrockAgentCoreControlClient, input, 'v1.0.0'),
    ).rejects.toThrow(/Timed out waiting for the runtime/);
  });

  test('should return the status if the runtime becomes ready', async () => {
    const mockClient = {
      send: vi
        .fn()
        .mockResolvedValueOnce({ status: AgentRuntimeStatus.UPDATING })
        .mockResolvedValueOnce({ status: AgentRuntimeStatus.READY }),
    };

    const input = makeInput({
      waitTimeoutMinutes: 1,
      pollIntervalSeconds: 1,
    });

    const status = await waitForRuntime(mockClient as unknown as BedrockAgentCoreControlClient, input, 'v1.0.0');
    expect(status).toBe(AgentRuntimeStatus.READY);
    expect(mockClient.send).toHaveBeenCalledTimes(2);
  });
});
