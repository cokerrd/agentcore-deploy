import * as core from '@actions/core';
import { BedrockAgentCoreControlClient } from '@aws-sdk/client-bedrock-agentcore-control';
import { buildUpdateCommand } from './commands';
import { isStatusFailed, waitForRuntime } from './deployment';
import { type actionInputs, errorMessage, validateInput } from './helpers';

export async function run(): Promise<void> {
  try {
    const input: actionInputs = {
      runtimeId: core.getInput('runtime-id', { required: true }),
      roleArn: core.getInput('role-arn', { required: true }),
      containerUri: core.getInput('container-uri', { required: true }),
      networkMode: core.getInput('network-mode'),
      securityGroups: core
        .getInput('security-groups')
        .split(',')
        .filter((x) => x !== ''),
      subnets: core
        .getInput('subnets')
        .split(',')
        .filter((x) => x !== ''),
      waitForCompletion: core.getBooleanInput('wait-for-completion'),
      waitTimeoutMinutes: Number(core.getInput('wait-timeout-minutes')),
      pollIntervalSeconds: Number(core.getInput('poll-interval-seconds')),
    };

    validateInput(input);

    core.setSecret(input.roleArn);
    core.setSecret(input.containerUri);

    const client = new BedrockAgentCoreControlClient();

    core.info(`Updating AgentCore Runtime: ${input.runtimeId}`);
    const response = await client.send(buildUpdateCommand(input));

    core.setOutput('runtime-version', response.agentRuntimeVersion);

    if (!input.waitForCompletion) {
      core.setOutput('status', response.status);
      if (isStatusFailed(response.status)) {
        core.setFailed(`AgentCore Runtime ${input.runtimeId} is in a failed state: ${response.status}`);
        return;
      }
      core.info('Agent Updating; not waiting for completion...');
      return;
    }
    const finalStatus = await waitForRuntime(client, input, response.agentRuntimeVersion);

    core.info(`Runtime version: ${response.agentRuntimeVersion}, status: ${finalStatus}`);

    core.info('Agent successfully deployed');
  } catch (error) {
    core.setFailed(errorMessage(error));
  }
}

if (require.main === module) {
  run();
}
