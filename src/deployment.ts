import * as core from '@actions/core';
import { AgentRuntimeStatus, type BedrockAgentCoreControlClient } from '@aws-sdk/client-bedrock-agentcore-control';
import { buildGetCommand } from './commands';
import type { actionInputs } from './helpers';

//AgentRuntimeStatus can also return undefined
export function isStatusFailed(status: AgentRuntimeStatus | undefined): boolean {
  if (status === undefined) return true;
  return status === AgentRuntimeStatus.UPDATE_FAILED || status === AgentRuntimeStatus.DELETING;
}

/**
 * Polls the given runtime version until it is READY, fails or times out.
 */
export async function waitForRuntime(
  client: BedrockAgentCoreControlClient,
  input: actionInputs,
  agentRuntimeVersion: string | undefined,
): Promise<AgentRuntimeStatus> {
  const timeoutMs = input.waitTimeoutMinutes * 60000;
  const intervalMs = input.pollIntervalSeconds * 1000;
  const deadline = Date.now() + timeoutMs;
  const signal = AbortSignal.timeout(timeoutMs);
  let lastStatus: AgentRuntimeStatus | undefined;
  while (Date.now() < deadline) {
    try {
      const runtime = await client.send(buildGetCommand(input, agentRuntimeVersion), {
        abortSignal: signal,
      });
      lastStatus = runtime.status;
      core.info(`Runtime version ${agentRuntimeVersion}: ${lastStatus}`);

      if (lastStatus === AgentRuntimeStatus.READY) return lastStatus;
      if (isStatusFailed(lastStatus)) {
        core.setOutput('status', lastStatus);
        throw new Error(`Deployment ended in ${lastStatus}: ${runtime.failureReason ?? 'no reason given'}`);
      }
    } catch (error) {
      if (signal.aborted) break;
      throw new Error(`Failed to get runtime status: ${error}`);
    }

    const remaining = Math.max(0, deadline - Date.now());
    await new Promise((resolve) => setTimeout(resolve, Math.min(intervalMs, remaining)));
  }

  core.setOutput('status', lastStatus);
  throw new Error(`Timed out waiting for the runtime. Last status: ${lastStatus ?? 'UNKNOWN'}`);
}
