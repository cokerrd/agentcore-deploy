import {
  GetAgentRuntimeCommand,
  NetworkMode,
  UpdateAgentRuntimeCommand,
} from '@aws-sdk/client-bedrock-agentcore-control';
import type { actionInputs } from './helpers';

/**
 * Converts a raw string input into a validated NetworkMode enum.
 * Throws a descriptive error if the value is missing or invalid.
 */
export function toNetworkMode(value: string): NetworkMode {
  const normalized = value.trim().toUpperCase();

  switch (normalized) {
    case 'PUBLIC':
      return NetworkMode.PUBLIC;
    case 'VPC':
      return NetworkMode.VPC;
    default:
      throw new Error(`Invalid networkMode "${value}". ` + `Expected one of: ${Object.values(NetworkMode).join(', ')}`);
  }
}

export function buildUpdateCommand(input: actionInputs): UpdateAgentRuntimeCommand {
  const networkMode = toNetworkMode(input.networkMode);

  const networkConfiguration =
    networkMode === NetworkMode.VPC
      ? {
          networkMode: networkMode,
          networkModeConfig: {
            securityGroups: input.securityGroups,
            subnets: input.subnets,
          },
        }
      : {
          networkMode: networkMode,
        };

  return new UpdateAgentRuntimeCommand({
    agentRuntimeId: input.runtimeId,
    roleArn: input.roleArn,
    agentRuntimeArtifact: {
      containerConfiguration: {
        containerUri: input.containerUri,
      },
    },
    networkConfiguration: networkConfiguration,
  });
}

export function buildGetCommand(input: actionInputs, agentRuntimeVersion: string | undefined): GetAgentRuntimeCommand {
  if (agentRuntimeVersion === undefined) {
    return new GetAgentRuntimeCommand({ agentRuntimeId: input.runtimeId });
  }
  return new GetAgentRuntimeCommand({
    agentRuntimeId: input.runtimeId,
    agentRuntimeVersion: agentRuntimeVersion,
  });
}
